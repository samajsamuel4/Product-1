# kids-auto-video

Kids short-form auto-video for Slovak / DE–SK topics: **rozprávky, abeceda, čísla, zvieratá**.

Pipeline: **topic → safe script → neural TTS → karaoke captions → CapCut-style vertical MP4** → optional upload hook.

Safe kids content only. No scary/violent themes. No Rockstar / GTA IP.

## Quality bar (viral kids Shorts)

Copy patterns from top kids YouTube Shorts / TikTok learning content:

- **Hook in first 1s:** giant sound/letter on screen + character already bouncing (no logo intro)
- **Candy-bright hard cuts** every beat (~2s), saturated pink/lemon/sky/lime
- **Cute stickers** (big eyes, big smile) — never creepy/muddy
- **Kinetic karaoke captions** + punchy synth music bed under neural TTS
- **Scripts:** question → reveal → play sound → repeat → loop-friendly outro

## Requirements

| Tool | Why |
|------|-----|
| **Node.js 20+** | CLI |
| **FFmpeg** (+ ffprobe) | Render 1080×1920 MP4 |
| **Python 3 + `edge-tts`** | Default neural TTS |
| **espeak-ng** | Offline TTS fallback |

```bash
# Debian/Ubuntu
sudo apt-get install -y ffmpeg espeak-ng fonts-dejavu-core python3-pip
pip3 install --user edge-tts
```

### TTS providers

| Provider | Cost | Env | Notes |
|----------|------|-----|--------|
| **edge** (default) | Free | `TTS_PROVIDER=edge` | Neural SK/DE voices, no key |
| **espeak** | Free / offline | `TTS_PROVIDER=espeak` | Robotic; emergency fallback |
| **openai** | Paid | `TTS_PROVIDER=openai` + `OPENAI_API_KEY` | Highest polish if you have a key |
| **ElevenLabs** | Paid | — | Not wired; use webhook or add later |

Optional voice override: `EDGE_TTS_VOICE=sk-SK-ViktoriaNeural` (or `de-DE-TanjaNeural`).

## Quick start — one video

```bash
npm install
npm run generate -- "Mačička mňau"
```

Output:

- `out/<slug>.mp4` — vertical CapCut-style short
- `out/<slug>.srt` — captions

```bash
npm run generate -- --slug after-edge --lang sk "Mačička mňau"
npm run generate -- --lang de "Die Katze miaut"
```

## Batch / daily

```bash
npm run batch -- --preset zvierata --lang sk
chmod +x scripts/daily.sh
# 0 7 * * * KIDS_VIDEO_PRESET=all /path/to/kids-auto-video/scripts/daily.sh
```

## Upload / YouTube

Set `UPLOAD_HOOK_URL` for a webhook (n8n → YouTube). Native OAuth stub: `src/youtube.ts`.

## Safety

Topics matching violence / horror / adult / GTA–Rockstar patterns are rejected before render.

## License

ISC — original kids educational content; you own generated outputs.
Fredoka font: SIL Open Font License (bundled under `assets/fonts/`).
