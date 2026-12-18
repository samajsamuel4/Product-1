# kids-auto-video

Kids short-form auto-video for Slovak / DE–SK topics: **robot adventures, abeceda, čísla, rozprávky**.

Pipeline: **topic → drama script → neural TTS → karaoke captions → 3D robot Shorts MP4** → optional upload hook.

Safe kids content only. No scary/violent themes. No Rockstar / GTA IP.

## Quality bar (viral kids Shorts + story)

- **3D robot hero** (Three.js mesh robot — boxes/cylinders/spheres, metal materials, lights/shadows) — not flat sticker circles
- **Story drama:** setup → conflict → resolve (friendly robot adventure)
- **Hook in first 1s:** giant `POZOR!` / `ACHTUNG!` over the 3D plate
- **Kinetic karaoke captions** + punchy synth music bed under neural TTS
- **Loop-friendly outro** so Shorts rewatch

## Requirements

| Tool | Why |
|------|-----|
| **Node.js 20+** | CLI + Puppeteer |
| **Chrome / Chromium** | Headless WebGL for Three.js frames |
| **FFmpeg** (+ ffprobe) | Composite 1080×1920 MP4 |
| **Python 3 + `edge-tts`** | Default neural TTS |
| **espeak-ng** | Offline TTS fallback |

```bash
# Debian/Ubuntu
sudo apt-get install -y ffmpeg espeak-ng fonts-dejavu-core python3-pip
pip3 install --user edge-tts
npm install
```

### TTS providers

| Provider | Cost | Env | Notes |
|----------|------|-----|--------|
| **edge** (default) | Free | `TTS_PROVIDER=edge` | Neural SK/DE voices, no key |
| **espeak** | Free / offline | `TTS_PROVIDER=espeak` | Emergency fallback |
| **openai** | Paid | `TTS_PROVIDER=openai` + `OPENAI_API_KEY` | Optional polish |

Optional: `EDGE_TTS_VOICE=sk-SK-ViktoriaNeural` (or `de-DE-TanjaNeural`).
Optional: `PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable`.

## Quick start — one video

```bash
npm install
npm run generate -- "Robot Beep zachraňuje deň"
```

Output:

- `out/<slug>.mp4` — vertical Short with 3D robot story
- `out/<slug>.srt` — captions

```bash
npm run generate -- --slug robot-story --lang sk "Robot Beep zachraňuje deň"
npm run generate -- --lang de "Robot Beep rettet den Tag"
npm run generate -- --slug robot-story-ep2 "Robot Beep a stratená hviezda"
```

Batch robot episodes (writes `out/batch-manifest.json`):

```bash
npm run batch -- --preset robot --lang sk
npm run batch -- --preset robot --lang de --limit 2 --no-upload
npm run generate -- --lang de --slug robot-story-ep4-zip "Robot Zip und der dunkle Stein"
npm run generate -- --lang sk --slug robot-story-ep5-race "Robot Zip na svetelnej dráhe"
npm run generate -- --lang de --slug robot-story-ep6-letter "Robot Beep sucht Buchstabe A"
```

Skins: **Beep** (cyan) vs **Zip** (lime) — picked from hero name in the topic.

Alphabet episodes spawn a floating **3D letter tile** (vanishes in conflict, pops back on resolve).

Audio drama: hook pop + conflict/resolve smash booms, music sidechain-ducked under voice.


## How 3D render works

1. `scripts/render_robot3d.mjs` serves `assets/robot3d/scene.html`
2. Headless Chrome captures 1080×1920 PNG frames (story phases drive pose/lighting)
3. FFmpeg composites frames + Edge TTS + ASS karaoke + music bed

No paid 3D API keys required.

## Batch / daily

```bash
npm run batch -- --preset abeceda --lang sk
chmod +x scripts/daily.sh
```

## Upload / YouTube

Set `UPLOAD_HOOK_URL` for a webhook (n8n → YouTube). Native OAuth stub: `src/youtube.ts`.

## Safety

Topics matching violence / horror / adult / GTA–Rockstar patterns are rejected before render.

## License

ISC — original kids educational content; you own generated outputs.
Fredoka font: SIL Open Font License (bundled under `assets/fonts/`).
Three.js: MIT.
