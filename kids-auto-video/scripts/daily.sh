#!/usr/bin/env bash
# Daily kids-video batch. Example crontab:
#   0 7 * * * /path/to/kids-auto-video/scripts/daily.sh >> /var/log/kids-video.log 2>&1
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
export DEFAULT_LANG="${DEFAULT_LANG:-sk}"
PRESET="${KIDS_VIDEO_PRESET:-all}"
OUT="${KIDS_VIDEO_OUT:-$ROOT/out/daily-$(date +%F)}"
mkdir -p "$OUT"
npm run batch -- --preset "$PRESET" --lang "$DEFAULT_LANG" --out "$OUT" --continue-on-error
