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

/** Scale script line durations to match actual audio length. */
export function buildCues(
  script: VideoScript,
  audioDuration: number,
): CaptionCue[] {
  const natural = script.lines.reduce((a, l) => a + l.seconds, 0);
  const scale = natural > 0 ? audioDuration / natural : 1;
  let t = 0.15;
  const cues: CaptionCue[] = [];
  for (const line of script.lines) {
    const dur = Math.max(1.2, line.seconds * scale);
    const start = t;
    const end = Math.min(audioDuration - 0.05, t + dur);
    cues.push({ start, end: Math.max(start + 0.8, end), text: line.text });
    t = end + 0.08;
  }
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
Style: Default,DejaVu Sans,72,&H00FFFFFF,&H000000FF,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,6,0,2,60,60,220,1
Style: Title,DejaVu Sans,92,&H0000E5FF,&H000000FF,&H00202020,&H80000000,-1,0,0,0,100,100,0,0,1,8,0,8,60,60,140,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events = cues
    .map(
      (c) =>
        `Dialogue: 0,${formatAssTime(c.start)},${formatAssTime(c.end)},Default,,0,0,0,,${escapeAss(c.text)}`,
    )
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
        `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.text}\n`,
    )
    .join("\n");
  await writeFile(outPath, body, "utf8");
  return outPath;
}
