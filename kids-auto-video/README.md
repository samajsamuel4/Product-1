# kids-auto-video

Kids short-form auto-video for Slovak / DE–SK friendly topics: **rozprávky, abeceda, čísla, zvieratá**.

Pipeline: **topic → safe script → TTS → captions → vertical MP4** → optional upload hook.

Safe kids content only. No scary/violent themes. No Rockstar / GTA IP.

## Requirements

| Tool | Why |
|------|-----|
| **Node.js 20+** | CLI |
| **FFmpeg** (+ ffprobe) | Render 1080×1920 MP4 |
| **espeak-ng** | Offline TTS (default, **no API key**) |

```bash
# Debian/Ubuntu
sudo apt-get install -y ffmpeg espeak-ng fonts-dejavu-core
```

### Optional env

Copy `.env.example` → `.env`:

| Variable | Default | Notes |
|----------|---------|--------|
| `TTS_PROVIDER` | `espeak` | `espeak` (offline) or `openai` |
| `OPENAI_API_KEY` | — | Only if `TTS_PROVIDER=openai` |
| `OPENAI_TTS_VOICE` | `nova` | OpenAI voice |
| `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts` | OpenAI model |
| `DEFAULT_LANG` | `sk` | `sk` \| `de` |
| `UPLOAD_HOOK_URL` | — | POST JSON + base64 MP4 after each render |
| `UPLOAD_HOOK_TOKEN` | — | Optional `Authorization: Bearer …` |

## Quick start — one video

```bash
npm install
npm run generate -- "Mačička mňau"
```

Output:

- `out/<timestamp>-macicka-mnau.mp4` — vertical short
- `out/<timestamp>-macicka-mnau.srt` — captions

German:

```bash
npm run generate -- --lang de "Die Katze miaut"
```

## Batch

```bash
# Built-in preset (abeceda | cisla | zvierata | rozpravka | all)
npm run batch -- --preset zvierata --lang sk

# From a file (one topic per line, # comments ok)
npm run batch -- --file topics.example.txt --continue-on-error

# Comma list
npm run batch -- --topics "Počítame od 1 do 5,Písmeno A ako auto"
```

List presets:

```bash
npx tsx src/cli.ts presets
```

## Upload hook

Set `UPLOAD_HOOK_URL` to any HTTPS endpoint (n8n, Zapier, your API). After each successful MP4 the CLI POSTs JSON:

```json
{
  "topic": "...",
  "title": "...",
  "lang": "sk",
  "fileName": "...mp4",
  "bytes": 12345,
  "fileBase64": "...",
  "generatedAt": "..."
}
```

YouTube Data API upload is a natural next step on top of this hook.

## Daily cron

```bash
chmod +x scripts/daily.sh
# crontab example — all presets, Slovak:
# 0 7 * * * KIDS_VIDEO_PRESET=all /path/to/kids-auto-video/scripts/daily.sh
```

## YouTube

Use `UPLOAD_HOOK_URL` (n8n/Zapier → YouTube) today. Native OAuth upload is stubbed in `src/youtube.ts` (`YOUTUBE_CLIENT_ID` + `YOUTUBE_REFRESH_TOKEN`) for a follow-up.

## Safety

Topics matching violence / horror / adult / GTA–Rockstar patterns are rejected before render.

## License

ISC — original kids educational content; you own generated outputs.
