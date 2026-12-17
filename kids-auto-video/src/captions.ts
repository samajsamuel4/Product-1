import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { VideoScript } from "./script.js";
import type { WordTiming } from "./tts.js";

export interface CaptionCue {
  start: number;
  end: number;
  text: string;
}

export interface KaraokeGroup {
  start: number;
  end: number;
  words: WordTiming[];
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

export function wrapLines(text: string, maxChars = 18): string[] {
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

/** 2–3 word chunks — viral Shorts kinetic captions */
export function buildKaraokeGroups(
  words: WordTiming[],
  maxWords = 3,
): KaraokeGroup[] {
  if (!words.length) return [];
  const groups: KaraokeGroup[] = [];
  for (let i = 0; i < words.length; ) {
    const slice = words.slice(i, i + maxWords);
    const start = slice[0]!.start;
    const end = slice[slice.length - 1]!.end;
    groups.push({ start, end: Math.max(end, start + 0.3), words: slice });
    i += maxWords;
  }
  return groups;
}

export function buildCues(
  script: VideoScript,
  audioDuration: number,
): CaptionCue[] {
  const pieces: { text: string; weight: number }[] = [];
  for (const line of script.lines) {
    const words = line.text.trim().split(/\s+/).filter(Boolean);
    if (words.length <= 4) {
      pieces.push({ text: line.text, weight: line.seconds });
      continue;
    }
    const chunkSize = 3;
    const chunks: string[] = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      chunks.push(words.slice(i, i + chunkSize).join(" "));
    }
    const w = line.seconds / chunks.length;
    for (const c of chunks) pieces.push({ text: c, weight: w });
  }
  const natural = pieces.reduce((a, l) => a + l.weight, 0);
  const scale = natural > 0 ? audioDuration / natural : 1;
  let t = 0.08;
  const cues: CaptionCue[] = [];
  for (const piece of pieces) {
    const dur = Math.max(0.9, piece.weight * scale);
    const start = t;
    let end = Math.min(audioDuration - 0.04, t + dur);
    if (end <= start) end = Math.min(audioDuration, start + 0.8);
    cues.push({ start, end: Math.max(start + 0.5, end), text: piece.text });
    t = end + 0.04;
  }
  const last = cues[cues.length - 1];
  if (last && last.end > audioDuration) last.end = audioDuration;
  return cues;
}

/**
 * Kinetic viral Shorts ASS: huge pop captions, yellow active word, bounce.
 */
export async function writeKaraokeAss(
  groups: KaraokeGroup[],
  workDir: string,
  title: string,
  hookText: string,
  fontName = "Fredoka",
): Promise<string> {
  const header = `[Script Info]
Title: ${title.replace(/\n/g, " ")}
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Hook,${fontName},200,&H0000FFFF,&H0000FFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,22,0,8,24,24,40,1
Style: Karaoke,${fontName},124,&H00FFFFFF,&H0000FFFF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,18,0,2,36,36,160,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  const events: string[] = [];
  // First-second hook — giant squash/stretch pop over 3D robot
  const hook = escapeAss(hookText.slice(0, 12));
  events.push(
    `Dialogue: 1,0:00:00.00,0:00:00.95,Hook,,0,0,0,,{\\fad(20,70)\\t(0,110,\\fscx145\\fscy145)\\t(110,260,\\fscx92\\fscy108)\\t(260,420,\\fscx118\\fscy118)}${hook}`,
  );

  for (const g of groups) {
    for (let i = 0; i < g.words.length; i++) {
      const active = g.words[i]!;
      const start = Math.max(g.start, active.start);
      const end =
        i + 1 < g.words.length
          ? Math.min(g.end, g.words[i + 1]!.start)
          : g.end;
      if (end <= start) continue;

      const parts = g.words.map((w, j) => {
        const clean =
          escapeAss(w.text.replace(/[^\p{L}\p{N}\-!?.,]/gu, "") || w.text);
        if (j === i) {
          return `{\\c&H0088FFFF&\\fscx130\\fscy130\\b1\\bord16}${clean}{\\r}`;
        }
        return `{\\c&H00FFFFFF&\\fscx100\\fscy100\\bord12}${clean}`;
      });
      events.push(
        `Dialogue: 0,${formatAssTime(start)},${formatAssTime(end)},Karaoke,,0,0,0,,{\\fad(30,30)\\t(0,100,\\fscx112\\fscy112)\\t(100,220,\\fscx100\\fscy100)}${parts.join(" ")}`,
      );
    }
  }

  const body = `${header}${events.join("\n")}\n`;
  const out = path.join(workDir, "captions.ass");
  await writeFile(out, body, "utf8");
  return out;
}

export async function writeAss(
  cues: CaptionCue[],
  workDir: string,
  title: string,
): Promise<string> {
  const groups: KaraokeGroup[] = cues.map((c) => ({
    start: c.start,
    end: c.end,
    words: c.text
      .split(/\s+/)
      .filter(Boolean)
      .map((text, i, arr) => {
        const span = (c.end - c.start) / arr.length;
        return {
          text,
          start: c.start + i * span,
          end: c.start + (i + 1) * span,
        };
      }),
  }));
  return writeKaraokeAss(groups, workDir, title, "WOW!");
}

export async function writeSrt(
  cues: CaptionCue[] | KaraokeGroup[],
  outPath: string,
): Promise<string> {
  const normalized: CaptionCue[] = cues.map((c) => {
    if ("words" in c) {
      return {
        start: c.start,
        end: c.end,
        text: c.words.map((w) => w.text).join(" "),
      };
    }
    return c;
  });
  const body = normalized
    .map(
      (c, i) =>
        `${i + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${wrapLines(c.text).join("\n")}\n`,
    )
    .join("\n");
  await writeFile(outPath, body, "utf8");
  return outPath;
}
