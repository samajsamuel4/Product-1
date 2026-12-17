#!/usr/bin/env python3
"""Synthesize speech with Microsoft Edge neural TTS (no API key).

Writes:
  - <out_audio>  (mp3)
  - <out_json>   sentence/word timing cues for karaoke captions

WordBoundary is not always emitted by Edge; we fall back to proportional
word timing inside each SentenceBoundary.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import sys


def split_words(text: str) -> list[str]:
    return [w for w in text.replace("\n", " ").split(" ") if w.strip()]


def expand_sentence(text: str, offset_hns: int, duration_hns: int) -> list[dict]:
    """offset/duration are in 100-nanosecond units (Edge convention)."""
    words = split_words(text)
    if not words:
        return []
    start_s = offset_hns / 10_000_000
    dur_s = max(duration_hns / 10_000_000, 0.05)
    # weight by character length for slightly better pacing
    weights = [max(len(w.strip(".,!?;:")), 1) for w in words]
    total = sum(weights) or 1
    t = start_s
    out: list[dict] = []
    for w, wt in zip(words, weights):
        piece = dur_s * (wt / total)
        out.append(
            {
                "text": w,
                "start": round(t, 3),
                "end": round(t + max(piece, 0.08), 3),
            }
        )
        t += piece
    return out


async def synthesize(text: str, voice: str, out_audio: str, out_json: str) -> None:
    import edge_tts

    # Punchier Shorts delivery — faster + brighter for toddlers
    communicate = edge_tts.Communicate(text, voice, rate="+18%", pitch="+12Hz")
    sentences: list[dict] = []
    words: list[dict] = []

    with open(out_audio, "wb") as audio:
        async for chunk in communicate.stream():
            kind = chunk["type"]
            if kind == "audio":
                audio.write(chunk["data"])
            elif kind == "WordBoundary":
                start = chunk["offset"] / 10_000_000
                end = start + chunk["duration"] / 10_000_000
                words.append(
                    {
                        "text": chunk["text"],
                        "start": round(start, 3),
                        "end": round(end, 3),
                    }
                )
            elif kind == "SentenceBoundary":
                sentences.append(
                    {
                        "text": chunk["text"],
                        "start": round(chunk["offset"] / 10_000_000, 3),
                        "end": round(
                            (chunk["offset"] + chunk["duration"]) / 10_000_000, 3
                        ),
                    }
                )
                if not words:
                    words.extend(
                        expand_sentence(
                            chunk["text"], chunk["offset"], chunk["duration"]
                        )
                    )

    if not words and sentences:
        for s in sentences:
            # reconstruct hns roughly
            words.extend(
                expand_sentence(
                    s["text"],
                    int(s["start"] * 10_000_000),
                    int((s["end"] - s["start"]) * 10_000_000),
                )
            )

    payload = {
        "voice": voice,
        "sentences": sentences,
        "words": words,
    }
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)


def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--text", required=True)
    p.add_argument("--voice", required=True)
    p.add_argument("--out-audio", required=True)
    p.add_argument("--out-json", required=True)
    args = p.parse_args()
    try:
        asyncio.run(synthesize(args.text, args.voice, args.out_audio, args.out_json))
    except Exception as e:
        print(f"edge_tts_synth failed: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
