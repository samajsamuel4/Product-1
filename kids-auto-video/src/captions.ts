import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { VideoScript } from "./script.js";

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

function escapeAss(text: string): string {
  return text.replace(/[{}\\]/g, (c) => `\\${c}`);
}

function formatAssTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
}

function formatSrtTime(seconds: number): string {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const ms = Math.floor((s % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

/** Soft-wrap long lines for vertical shorts (~28 chars). Returns 1–2 lines. */
export function wrapLines(text: string, maxChars = 28): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [text];
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxChars && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length <= 2) return lines;
  const mid = Math.ceil(lines.length / 2);
  return [lines.slice(0, mid).join(" "), lines.slice(mid).join(" ")];
}

function toAssText(text: string): string {
  return wrapLines(text).map(escapeAss).join("\\N");
}

function toSrtText(text: string): string {
  return wrapLines(text).join("\n");
}

/**
 * Scale script line durations to match audio; split overweight lines into
 * shorter on-screen cues so captions stay readable on 9:16.
 */
export function buildCues(
  script: VideoScript,
  audioDuration: number,
): CaptionCue[] {
  const pieces: { text: string; weight: number }[] = [];
  for (const line of script.lines) {
    const words = line.text.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 8) {
      pieces.push({ text: line.text, weight: line.seconds });
      continue;
    }
    // Chunk long narration into ~6–8 word beats
    const chunkSize = 7;
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      chunks.push(words.slice(i, i + chunkSize).join(" "));
    }
    const w = line.seconds / chunks.length;
    for (const c of chunks) pieces.push({ text: c, weight: w });
  }

  const natural = pieces.reduce((a, p) => a + p.weight, 0);
  const scale = natural > 0 ? audioDuration / natural : 1;
  let t = 0.12;
  const cues: CaptionCue[] = [];
  for (const piece of pieces) {
    const dur = Math.max(1.1, piece.weight * scale);
    const start = t;
    let end = Math.min(audioDuration - 0.04, t + dur);
    if (end <= start) end = Math.min(audioDuration, start + 1.0);
    cues.push({
      start,
      end: Math.max(start + 0.7, end),
      text: piece.text,
    });
    t = end + 0.06;
  }
  // Clamp last cue to audio end
  const last = cues[cues.length - 1];
  if (last && last.end > audioDuration) last.end = audioDuration;
  return cues;
}

export async function writeAss(
  cues: CaptionCue[],
  workDir: string,
  title: string,
): Promise<string> {
  const header = `[Script Info]
Title: ${title.replace(/\n/g, " ")}
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,DejaVu Sans,68,&H00FFFFFF,&H000000FF,&H00101010,&H96000000,-1,0,0,0,100,100,0,0,1,7,1,2,70,70,280,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = cues
    .map((c) => {
      // Mild fade-in for presence; \\N is ASS linebreak (not escaped)
      return `Dialogue: 0,${formatAssTime(c.start)},${formatAssTime(c.end)},Default,,0,0,0,,{\\fad(120,80)}${toAssText(c.text)}`;
    })
    .join("\n");

  const body = `${header}${events}\n`;
  const out = path.join(workDir, "captions.ass");
  await writeFile(out, body, "utf8");
  return out;
}

export async function writeSrt(
  cues: CaptionCue[],
  outPath: string,
): Promise<string> {
  const body = cues
    .map(
      (c, i) =>
        `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${toSrtText(c.text)}\n`,
    )
    .join("\n");
  await writeFile(outPath, body, "utf8");
  return outPath;
}
