/**
 * ffmpeg.mjs — one place that knows how to find ffmpeg and how to measure,
 * mix and verify media.
 *
 * The binary is resolved in this order:
 *   1. $FFMPEG                      (explicit override, used in CI)
 *   2. `ffmpeg` on PATH             (system install)
 *   3. local .venv + imageio-ffmpeg (pip-installed, works with no root)
 *   4. python3 + imageio-ffmpeg     (same, using the system interpreter)
 *
 * ffprobe is *not* required: every measurement here is parsed out of ffmpeg's
 * own stderr, so a single binary is enough. That keeps the pipeline portable.
 */

import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const STUDIO_ROOT = path.resolve(HERE, '..');
export const REPO_ROOT = path.resolve(STUDIO_ROOT, '..');

let cached = null;

function pythonHasImageio(python) {
  try {
    const out = execFileSync(python, ['-c', 'import imageio_ffmpeg,sys;sys.stdout.write(imageio_ffmpeg.get_ffmpeg_exe())'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 20000,
    }).trim();
    return out && fs.existsSync(out) ? out : null;
  } catch {
    return null;
  }
}

/** Absolute path to a working ffmpeg binary. */
export function ffmpegPath() {
  if (cached) return cached;
  if (process.env.FFMPEG && fs.existsSync(process.env.FFMPEG)) return (cached = process.env.FFMPEG);
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return (cached = 'ffmpeg');
  } catch {
    /* not on PATH */
  }
  const pyCandidates = [
    path.join(REPO_ROOT, '.venv', 'bin', 'python'),
    path.join(STUDIO_ROOT, '.venv', 'bin', 'python'),
    'python3',
  ];
  for (const py of pyCandidates) {
    const bin = pythonHasImageio(py);
    if (bin) return (cached = bin);
  }
  throw new Error(
    'ffmpeg not found. Run `bash tools/bootstrap.sh` (installs imageio-ffmpeg into .venv) or set $FFMPEG.',
  );
}

/** Spawn ffmpeg and resolve with {code, stdout, stderr}. */
export function run(args, { input = null, quiet = true } = {}) {
  const bin = ffmpegPath();
  return new Promise((resolve, reject) => {
    const p = spawn(bin, ['-hide_banner', ...(quiet ? ['-loglevel', 'error', '-nostats'] : []), ...args], {
      stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (d) => (stdout += d));
    p.stderr.on('data', (d) => (stderr += d));
    if (input) input(p.stdin);
    p.on('error', reject);
    p.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

/** Run and throw a readable error when ffmpeg fails. */
export async function must(args, opts) {
  const r = await run(args, opts);
  if (r.code !== 0) throw new Error(`ffmpeg failed (${r.code}):\n${r.stderr.trim().split('\n').slice(-6).join('\n')}`);
  return r;
}

/* ------------------------------------------------------------------ probing */

/**
 * Parse `ffmpeg -i` output into a small metadata object (no ffprobe needed).
 * Streams are matched line by line, and every field after the codec name is
 * optional, because ffmpeg omits bitrate/fps text depending on the container.
 */
export async function probe(file) {
  const r = await run(['-i', file, '-f', 'null', '-'], { quiet: false });
  const log = r.stderr;
  const dur = /Duration:\s*(\d+):(\d+):(\d+\.\d+)/.exec(log);
  const vLine = log.split('\n').find((l) => /Stream #\d+:\d+.*: Video:/.test(l));
  const aLine = log.split('\n').find((l) => /Stream #\d+:\d+.*: Audio:/.test(l));

  let video = null;
  if (vLine) {
    const codec = /Video: (\w+)/.exec(vLine)?.[1] ?? null;
    // NB: do not strip "0x…" hashes by regex — "1920x1080" contains one.
    const size = /(?<![\w])(\d{2,5})x(\d{2,5})(?![\w])/.exec(vLine);
    const fps = /([\d.]+) fps/.exec(vLine);
    const pix = /,\s*(yuv\w+|yuva\w+|rgb\w+|gray\w*)/.exec(vLine);
    video = {
      codec,
      width: size ? Number(size[1]) : null,
      height: size ? Number(size[2]) : null,
      fps: fps ? Number(fps[1]) : null,
      pixFmt: pix ? pix[1] : null,
    };
  }
  let audio = null;
  if (aLine) {
    audio = {
      codec: /Audio: (\w+)/.exec(aLine)?.[1] ?? null,
      sampleRate: Number(/(\d+) Hz/.exec(aLine)?.[1] ?? 0) || null,
      channels: /(mono|stereo)/.exec(aLine)?.[1] ?? /(\d+\.\d+|\d+) channels/.exec(aLine)?.[1] ?? null,
    };
  }
  return {
    file,
    duration: dur ? Number(dur[1]) * 3600 + Number(dur[2]) * 60 + Number(dur[3]) : null,
    video,
    audio,
    hasFaststart: await hasFaststart(file),
    sizeBytes: fs.existsSync(file) ? fs.statSync(file).size : 0,
  };
}

/** moov atom before mdat ⇒ the file starts playing before it finishes downloading. */
export async function hasFaststart(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.alloc(Math.min(2 * 1024 * 1024, fs.statSync(file).size));
    fs.readSync(fd, buf, 0, buf.length, 0);
    const moov = buf.indexOf('moov');
    const mdat = buf.indexOf('mdat');
    if (moov === -1) return false;
    return mdat === -1 || moov < mdat;
  } finally {
    fs.closeSync(fd);
  }
}

/* ----------------------------------------------------------------- loudness */

/**
 * Measured integrated loudness + true peak (EBU R128 / BS.1770).
 * Returns { input_i, input_tp, input_lra, input_thresh, target_offset }.
 */
export async function measureLoudness(file) {
  const r = await run(['-i', file, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'], { quiet: false });
  const m = /\{[\s\S]*?"input_i"[\s\S]*?\}/.exec(r.stderr);
  if (!m) throw new Error('could not parse loudnorm output — is the file audio-only or silent?');
  const j = JSON.parse(m[0]);
  return {
    integrated: Number(j.input_i),
    truePeak: Number(j.input_tp),
    lra: Number(j.input_lra),
    threshold: Number(j.input_thresh),
    offset: Number(j.target_offset),
    raw: j,
  };
}

/* -------------------------------------------------------------------- audio */

/**
 * Two-pass loudness normalisation to a delivery target.
 * Pass 1 measures; pass 2 applies measured_* so a single render lands within
 * ~0.1 LU instead of the ~1 LU drift of one-pass loudnorm.
 *
 * @param {string} input
 * @param {string} output  .wav keeps it lossless for the mix; .m4a for delivery
 * @param {{target?:number, truePeak?:number, lra?:number}} opts
 */
export async function normalizeAudio(input, output, { target = -14, truePeak = -1, lra = 11 } = {}) {
  const m = await measureLoudness(input);
  const measured = `measured_I=${m.integrated}:measured_TP=${m.truePeak}:measured_LRA=${m.lra}:measured_thresh=${m.threshold}:offset=${m.offset}`;
  await must([
    '-y',
    '-i',
    input,
    '-af',
    `loudnorm=I=${target}:TP=${truePeak}:LRA=${lra}:${measured}:linear=true,aresample=48000`,
    '-ar',
    '48000',
    '-ac',
    '2',
    output.endsWith('.wav') ? '-c:a' : '-c:a',
    output.endsWith('.wav') ? 'pcm_s24le' : 'aac',
    ...(output.endsWith('.wav') ? [] : ['-b:a', '256k']),
    output,
  ]);
  const after = await measureLoudness(output);
  return { before: m, after };
}

/**
 * Mix a voice track over a music bed with side-chain ducking.
 * The music drops by `duckDb` whenever the voice is present, then recovers —
 * this is what keeps Persian dialogue intelligible at -14 LUFS.
 */
export async function mixVoiceAndMusic({ voice, music, output, duckDb = 12, musicGainDb = -6, fps = 30 }) {
  const filter = [
    `[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,volume=${musicGainDb}dB[bed]`,
    `[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,asplit=2[vo][key]`,
    `[bed][key]sidechaincompress=threshold=0.05:ratio=8:attack=8:release=320:makeup=1[ducked]`,
    `[vo][ducked]amix=inputs=2:duration=longest:dropout_transition=0:normalize=0[mix]`,
    `[mix]alimiter=limit=0.95,aresample=48000[out]`,
  ].join(';');
  await must(['-y', '-i', voice, '-i', music, '-filter_complex', filter, '-map', '[out]', '-ac', '2', '-ar', '48000', output]);
  return output;
}

/** Mux a silent video with an audio file, normalising audio to the target. */
export async function mux({ video, audio, output, target = -14, truePeak = -1, crf = 18, preset = 'slow' }) {
  const m = await measureLoudness(audio);
  const measured = `measured_I=${m.integrated}:measured_TP=${m.truePeak}:measured_LRA=${m.lra}:measured_thresh=${m.threshold}:offset=${m.offset}`;
  await must([
    '-y',
    '-i',
    video,
    '-i',
    audio,
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'copy',
    '-af',
    `loudnorm=I=${target}:TP=${truePeak}:LRA=11:${measured}:linear=true,aresample=48000`,
    '-c:a',
    'aac',
    '-b:a',
    '256k',
    '-ar',
    '48000',
    '-ac',
    '2',
    '-shortest',
    '-movflags',
    '+faststart',
    output,
  ]);
  return output;
}

/**
 * Synthesise a royalty-free temp music bed (no asset licensing, no download).
 * Two detuned triads + slow filter sweep + reverb tail. Good enough to cut an
 * animatic against; never ship it as final music.
 */
export async function tempMusicBed({ output, duration = 12, key = 110, bpm = 72, gainDb = -20 }) {
  const d = duration;
  const f = (n) => (key * Math.pow(2, n / 12)).toFixed(2);
  const expr = [
    // three detuned voices per chord, slowly cross-fading between two chords
    `0.30*sin(2*PI*${f(0)}*t)+0.22*sin(2*PI*${f(0) * 1.003}*t)`,
    `0.26*sin(2*PI*${f(7)}*t)+0.18*sin(2*PI*${f(7) * 0.997}*t)`,
    `0.20*sin(2*PI*${f(12)}*t)+0.14*sin(2*PI*${f(19)}*t)`,
  ].join('+');
  const swell = `min(1,(t*0.6))*min(1,(${d}-t)*0.9)`;
  await must([
    '-y',
    '-f',
    'lavfi',
    '-i',
    `aevalsrc=${expr}:s=48000:d=${d}`,
    '-af',
    `tremolo=f=${(bpm / 60).toFixed(3)}:d=0.25,lowpass=f=2200,highpass=f=55,aecho=0.8:0.7:180|340:0.35|0.22,volume=${gainDb}dB,volume='${swell}':eval=frame,aresample=48000`,
    '-ac',
    '2',
    output,
  ]);
  return output;
}

/* ------------------------------------------------------------------- video */

/**
 * Contact sheet: one image with N frames from a video (or image sequence).
 * Used for shot review, QC and "does the motion read at a glance" checks.
 */
export async function contactSheet({ input, output, cols = 4, rows = 2, every = 2, width = 480, start = 0 }) {
  const n = cols * rows;
  await must([
    '-y',
    '-ss',
    String(start),
    '-i',
    input,
    '-vf',
    `fps=1/${every},scale=${width}:-2,tile=${cols}x${rows}:padding=8:margin=8:color=0x111111`,
    '-frames:v',
    '1',
    '-q:v',
    '3',
    output,
  ]);
  return { output, panels: n };
}

/** Extract a strip of frames as PNGs (for scrubbing a shot by eye). */
export async function framesToPng({ input, outDir, fps = 2, width = 960, pattern = 'f_%03d.png' }) {
  fs.mkdirSync(outDir, { recursive: true });
  await must(['-y', '-i', input, '-vf', `fps=${fps},scale=${width}:-2`, path.join(outDir, pattern)]);
  return outDir;
}

/* -------------------------------------------------------------------- verify */

export const PROFILES = {
  /** Archive master: high bitrate, full quality, no platform assumptions. */
  master: { width: 1920, height: 1080, fps: [24, 25, 30], crfMax: 20, pixFmt: 'yuv420p', audioCodec: 'aac', sampleRate: 48000, channels: 'stereo', lufs: [-15, -13], truePeakMax: -1 },
  /** YouTube / general web 16:9. */
  youtube: { width: 1920, height: 1080, fps: [24, 25, 30], crfMax: 22, pixFmt: 'yuv420p', audioCodec: 'aac', sampleRate: 48000, channels: 'stereo', lufs: [-15, -13], truePeakMax: -1 },
  /** Instagram Reels / TikTok / Shorts 9:16. */
  reels: { width: 1080, height: 1920, fps: [24, 30], crfMax: 23, pixFmt: 'yuv420p', audioCodec: 'aac', sampleRate: 48000, channels: 'stereo', lufs: [-15, -13], truePeakMax: -1 },
  /** Square feed post. */
  square: { width: 1080, height: 1080, fps: [24, 30], crfMax: 23, pixFmt: 'yuv420p', audioCodec: 'aac', sampleRate: 48000, channels: 'stereo', lufs: [-15, -13], truePeakMax: -1 },
  /** Offline review cut — small, fast, no delivery rules. */
  review: { width: null, height: null, fps: null, crfMax: null, pixFmt: 'yuv420p', audioCodec: null, sampleRate: null, channels: null, lufs: null, truePeakMax: null },
};

/**
 * Check a finished file against a delivery profile.
 * Returns { ok, checks: [{name, ok, detail}] } — never throws on a failed check.
 */
export async function verify(file, { profile = 'youtube', expectedDuration = null, durationTolerance = 0.15 } = {}) {
  const spec = PROFILES[profile];
  if (!spec) throw new Error(`unknown profile "${profile}" (have: ${Object.keys(PROFILES).join(', ')})`);
  const info = await probe(file);
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok, detail });

  add('file exists', fs.existsSync(file), file);
  if (spec.width) add('resolution', info.video && info.video.width === spec.width && info.video.height === spec.height, info.video ? `${info.video.width}x${info.video.height} (want ${spec.width}x${spec.height})` : 'no video stream');
  if (spec.fps) add('frame rate', !!info.video && spec.fps.includes(info.video.fps), info.video ? `${info.video.fps} fps (want ${spec.fps.join('/')})` : 'no video stream');
  add('pixel format', info.video ? info.video.pixFmt === spec.pixFmt : false, info.video ? String(info.video.pixFmt) : '-');
  add('faststart (moov first)', info.hasFaststart, info.hasFaststart ? 'streamable' : 'moov after mdat — add -movflags +faststart');
  if (spec.sampleRate) add('audio stream', !!info.audio, info.audio ? `${info.audio.codec} ${info.audio.sampleRate}Hz ${info.audio.channels}` : 'missing audio');
  if (spec.sampleRate) add('audio sample rate', info.audio ? info.audio.sampleRate === spec.sampleRate : false, info.audio ? `${info.audio.sampleRate} Hz` : '-');
  if (spec.channels) add('channel layout', info.audio ? info.audio.channels === spec.channels : false, info.audio ? info.audio.channels : '-');
  if (expectedDuration) add('duration', info.duration !== null && Math.abs(info.duration - expectedDuration) <= durationTolerance, `${info.duration}s (want ${expectedDuration}s ±${durationTolerance})`);
  if (spec.lufs && info.audio) {
    try {
      const l = await measureLoudness(file);
      add('integrated loudness', l.integrated >= spec.lufs[0] && l.integrated <= spec.lufs[1], `${l.integrated} LUFS (want ${spec.lufs[0]}…${spec.lufs[1]})`);
      add('true peak', l.truePeak <= spec.truePeakMax, `${l.truePeak} dBTP (max ${spec.truePeakMax})`);
    } catch (e) {
      add('loudness measurable', false, e.message);
    }
  }
  return { ok: checks.every((c) => c.ok), profile, info, checks };
}

export async function version() {
  const r = await run(['-version'], { quiet: false });
  return (r.stdout + r.stderr).split('\n')[0];
}
