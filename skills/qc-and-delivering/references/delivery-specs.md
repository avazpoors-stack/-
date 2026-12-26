# Delivery specs — numbers to encode and verify

## Universal master (archive + re-edit source)

| Item | Value |
|---|---|
| Container | MP4 (H.264 High) + a ProRes 422 or PNG sequence if the client may re-edit |
| Resolution | 1920×1080 (or the project's master) |
| Frame rate | the project's fps — never conformed after the fact |
| Pixel format | `yuv420p`, BT.709 |
| CRF / preset | 16 / `slower` |
| Audio | 48 kHz stereo, 256 kb/s AAC; WAV in the archive |
| Loudness | −14 LUFS integrated, −1 dBTP true peak |
| Faststart | required |

## Platform profiles (as implemented in `cli verify`)

| Profile | Resolution | fps | Loudness | Notes |
|---|---|---|---|---|
| `youtube` | 1920×1080 | 24/25/30 | −14 LUFS, −1 dBTP | 16:9, 8 Mbps+ upload, AAC 48 kHz |
| `reels` | 1080×1920 | 24/30 | −14 LUFS | keep bottom 35% clear of UI; captions high |
| `square` | 1080×1080 | 24/30 | −14 LUFS | feed post; re-frame, do not crop a title |
| `master` | 1920×1080 | any | −14 LUFS | archive quality, no platform assumptions |
| `review` | any | any | none | proxies for internal review only |

## Safe areas

| Zone | Margin | Why |
|---|---|---|
| Action safe | 95% of frame | keep moving subjects inside |
| Title safe | 90% of frame | keep all type inside |
| Reels UI | bottom 35% | platform chrome covers it |
| TikTok caption zone | bottom 25% + right 15% | buttons and profile chips |

Render a guide overlay while checking:

```bash
node studio/cli.mjs still studio/scenes/demo.mjs --time 6 --out renders/safe.png --guides
```

## Encoding one-liners (if you are hand-rolling ffmpeg)

```bash
# 1080p master
ffmpeg -i in.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -profile:v high -level 4.1 -g 48 -movflags +faststart \
  -c:a aac -b:a 256k -ar 48000 -ac 2 out.mp4

# 9:16 from a 16:9 master, cropping the subject (last resort — prefer re-staging)
ffmpeg -i master.mp4 -vf "crop=ih*9/16:ih,scale=1080:1920" -c:a copy reels.mp4

# loudness to spec, two passes
ffmpeg -i mix.wav -af loudnorm=I=-14:TP=-1:LRA=11:print_format=json -f null -
ffmpeg -i mix.wav -af "loudnorm=I=-14:TP=-1:LRA=11:measured_I=<i>:measured_TP=<tp>:measured_LRA=<lra>:measured_thresh=<th>:offset=<off>:linear=true,aresample=48000" \
  -c:a pcm_s24le mix_14lu.wav
```

## Captions

- SRT, UTF-8 without BOM, one cue per line, ≤ 42 characters per cue.
- Persian: never split a word across cues; keep ZWNJ.
- Burned-in: project font (Vazirmatn), 2 px dark outline or a 70% plate,
  baseline at least 8% above the bottom edge (35% on reels).
- Always ship a sidecar `.srt` even if captions are burned in.

## Naming and versioning

```
<project>_<deliverable>_v<NN>_<YYYY-MM-DD>.<ext>
badane_master_v03_2026-12-26.mp4
badane_reels_v03_2026-12-26.mp4
badane_fa_v03_2026-12-26.srt
```

Rules: versions only increase; no `final`, `final2`, `FINAL_ok`; the date is the
delivery date, not the render date; the delivery note lists what changed.
