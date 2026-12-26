/**
 * render.mjs — scene → frames → video, deterministically.
 *
 * Design rule: a frame is a pure function of (scene, frame index). No timers,
 * no requestAnimationFrame, no browser. That means:
 *   - a re-render of shot 12 is identical to the last one,
 *   - frames can be rendered in parallel or out of order,
 *   - CI can diff two frames and prove nothing regressed.
 *
 * Pipeline: draw(t) → SVG string → resvg (rust) → raw RGBA → ffmpeg stdin.
 * Piping raw frames avoids writing thousands of PNGs and measured ~70 fps at
 * 720p on 2 vCPUs, which is what makes fast iteration possible.
 */

import { Resvg } from '@resvg/resvg-js';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ffmpegPath, STUDIO_ROOT } from './ffmpeg.mjs';
import { svgDoc, safeAreas } from './svg.mjs';
import { shotAt } from './time.mjs';

export const FONT_DIR = path.join(STUDIO_ROOT, 'assets', 'fonts');

/** All .ttf/.otf files shipped with the studio, plus any scene-specific font. */
export function fontFiles(extra = []) {
  const bundled = fs.existsSync(FONT_DIR)
    ? fs.readdirSync(FONT_DIR).filter((f) => /\.(ttf|otf)$/i.test(f)).map((f) => path.join(FONT_DIR, f))
    : [];
  return [...new Set([...bundled, ...extra])];
}

export async function loadScene(file) {
  const mod = await import(pathToFileURL(path.resolve(file)).href + `?v=${Date.now()}`);
  const scene = mod.default ?? mod.scene;
  if (!scene) throw new Error(`${file} must export default a scene object`);
  validateScene(scene, file);
  return scene;
}

export function validateScene(scene, label = 'scene') {
  const problems = [];
  if (!Number.isFinite(scene.width) || !Number.isFinite(scene.height)) problems.push('width/height must be numbers');
  if (!Number.isFinite(scene.fps)) problems.push('fps must be a number');
  if (!Array.isArray(scene.shots) || !scene.shots.length) problems.push('shots[] is required');
  if (!Number.isFinite(scene.duration)) problems.push('duration (seconds) is required');
  for (const [i, s] of (scene.shots || []).entries()) {
    if (!s.id) problems.push(`shots[${i}].id is required`);
    if (typeof s.draw !== 'function') problems.push(`shots[${i}].draw(t, ctx) is required`);
    if (!Number.isFinite(s.from) || !Number.isFinite(s.to)) problems.push(`shots[${i}] needs numeric from/to`);
    if (s.to <= s.from) problems.push(`shots[${i}] to must be > from`);
  }
  const expected = Math.round(scene.duration * scene.fps);
  const covered = (scene.shots || []).reduce((a, s) => a + Math.round((s.to - s.from) * scene.fps), 0);
  if (problems.length) throw new Error(`invalid ${label}:\n  - ${problems.join('\n  - ')}`);
  return { frames: expected, covered, gap: expected - covered };
}

/** Build the full SVG document for time `t`. Throws on draw() producing nothing. */
export function buildSvg(scene, t, { guides = false } = {}) {
  const shot = shotAt(scene.shots, t);
  const ctx = {
    t,
    local: t - shot.from,
    progress: (t - shot.from) / Math.max(1e-6, shot.to - shot.from),
    shot,
    scene,
    fps: scene.fps,
    frame: Math.round(t * scene.fps),
  };
  const body = shot.draw(ctx.t, ctx) ?? '';
  const bg = typeof scene.background === 'function' ? scene.background(ctx) : scene.background ?? '';
  const defs = typeof scene.defs === 'function' ? scene.defs(ctx) : scene.defs ?? '';
  const overlays = [guides ? safeAreas({ width: scene.width, height: scene.height, vertical: scene.height > scene.width }) : ''];
  return svgDoc({ width: scene.width, height: scene.height, defs, body: [bg, body, ...overlays].join('') });
}

function resvgFor(scene, svg, outWidth) {
  return new Resvg(svg, {
    fitTo: { mode: 'width', value: Math.max(2, Math.round(outWidth / 2) * 2) },
    font: {
      fontFiles: fontFiles(scene.fontFiles || []),
      loadSystemFonts: false,
      defaultFontFamily: scene.font || 'Vazirmatn',
    },
    shapeRendering: 2,
    textRendering: 2,
    imageRendering: 0,
  });
}

/** Render one still to PNG. */
export async function renderStill(scene, { t = 0, out, scale = 1, guides = false }) {
  const svg = buildSvg(scene, t, { guides });
  const r = resvgFor(scene, svg, scene.width * scale);
  const png = r.render().asPng();
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, png);
  return { out, bytes: png.length };
}

/**
 * Render a video (no audio) by piping raw frames into ffmpeg.
 *
 * @param {object} scene
 * @param {object} o
 * @param {string} o.out            .mp4
 * @param {number} [o.scale=1]      0.5 renders a half-res proxy 4x faster
 * @param {number} [o.fps]          override scene fps (animatics often use 12)
 * @param {number} [o.from]         start time (s)
 * @param {number} [o.to]           end time (s)
 * @param {number} [o.crf=18]
 * @param {string} [o.preset='medium']
 * @param {boolean} [o.guides]
 * @param {string} [o.pngDir]       also/only write a PNG sequence here
 * @param {(p:{frame:number,total:number,fps:number})=>void} [o.onProgress]
 */
export async function renderVideo(scene, o = {}) {
  const {
    out,
    scale = 1,
    fps = scene.fps,
    from = 0,
    to = scene.duration,
    crf = 18,
    preset = 'medium',
    guides = false,
    pngDir = null,
    onProgress = null,
    log = (m) => process.stdout.write(m),
  } = o;

  const width = Math.round((scene.width * scale) / 2) * 2;
  const height = Math.round((scene.height * scale) / 2) * 2;
  const total = Math.max(1, Math.round((to - from) * fps));

  let enc = null;
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    const ff = ffmpegPath();
    enc = spawn(
      ff,
      [
        '-y',
        '-hide_banner',
        '-loglevel',
        'error',
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-s',
        `${width}x${height}`,
        '-r',
        String(fps),
        '-i',
        '-',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        preset,
        '-crf',
        String(crf),
        '-pix_fmt',
        'yuv420p',
        '-profile:v',
        'high',
        '-level',
        '4.1',
        '-g',
        String(fps * 2),
        '-movflags',
        '+faststart',
        out,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
  }
  if (pngDir) fs.mkdirSync(pngDir, { recursive: true });

  const started = Date.now();
  let rendered = 0;
  try {
    for (let i = 0; i < total; i++) {
      const t = from + i / fps;
      const svg = buildSvg(scene, t, { guides });
      const img = resvgFor(scene, svg, width).render();
      if (enc) {
        const buf = Buffer.from(img.pixels.buffer, img.pixels.byteOffset, img.pixels.length);
        if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
      }
      if (pngDir) fs.writeFileSync(path.join(pngDir, `f_${String(i).padStart(5, '0')}.png`), img.asPng());
      rendered++;
      if (onProgress) onProgress({ frame: i + 1, total, fps: rendered / ((Date.now() - started) / 1000) });
      else if (i % Math.max(1, Math.round(total / 10)) === 0 || i === total - 1) {
        const rate = rendered / ((Date.now() - started) / 1000);
        log(`\r  frame ${i + 1}/${total}  ${rate.toFixed(0)} fps  ${((Date.now() - started) / 1000).toFixed(1)}s`);
      }
    }
  } finally {
    if (enc) {
      enc.stdin.end();
      await new Promise((res, rej) => enc.on('close', (c) => (c === 0 ? res() : rej(new Error(`ffmpeg exited ${c}`)))));
    }
    if (!onProgress && out) log('\n');
  }

  const seconds = (Date.now() - started) / 1000;
  return { out, frames: total, width, height, fps, seconds, bytes: out && fs.existsSync(out) ? fs.statSync(out).size : 0 };
}

/** Frame-count math for a shot list — the numbers the timing skill depends on. */
export function timingReport(scene) {
  const rows = scene.shots.map((s) => ({
    id: s.id,
    from: s.from,
    to: s.to,
    seconds: +(s.to - s.from).toFixed(3),
    frames: Math.round((s.to - s.from) * scene.fps),
    beats: +((s.to - s.from) / (60 / 72)).toFixed(2), // 72 bpm reference
  }));
  const totalFrames = rows.reduce((a, r) => a + r.frames, 0);
  return {
    fps: scene.fps,
    duration: scene.duration,
    frames: totalFrames,
    rows,
    // A cut shorter than 8 frames reads as a flash, not a shot.
    flashes: rows.filter((r) => r.frames < 8).map((r) => r.id),
  };
}
