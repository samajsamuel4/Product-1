import { spawn } from "node:child_process";
import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SceneBeat, VisualTheme } from "./visuals.js";

export interface RenderOptions {
  audioPath: string;
  assPath: string;
  title: string;
  durationSeconds: number;
  outPath: string;
  theme: VisualTheme;
  scenes: SceneBeat[];
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-y", ...args], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg failed (${code}): ${stderr.slice(-4000)}`));
        return;
      }
      resolve();
    });
  });
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%")
    .slice(0, 64);
}

function escapePath(p: string): string {
  return p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

async function resolveFont(): Promise<string> {
  const candidates = [
    path.join(ROOT, "assets/fonts/Fredoka-SemiBold.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  ];
  for (const f of candidates) {
    try {
      await access(f);
      return f;
    } catch {
      /* next */
    }
  }
  return candidates[1]!;
}

function circleOrb(
  label: string,
  color: string,
  size: number,
  duration: number,
): string {
  // Soft circular sticker blob as lavfi source
  return `color=c=0x${color}:s=${size}x${size}:d=${duration.toFixed(3)}:r=30,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(gt(hypot(X-${size / 2},Y-${size / 2}),${size / 2 - 2}),0,90)'[${label}]`;
}

/**
 * CapCut-like vertical short: neural-ready canvas with bouncing illustration,
 * floating orbs, caption plate, scene labels, karaoke ASS.
 */
export async function renderMp4(opts: RenderOptions): Promise<string> {
  await mkdir(path.dirname(opts.outPath), { recursive: true });
  const duration = Math.max(3, opts.durationSeconds + 0.25);
  const font = await resolveFont();
  const title = escapeDrawtext(opts.title);
  const badge = escapeDrawtext(opts.theme.badge.slice(0, 6));
  const ass = escapePath(opts.assPath);
  const fontsDir = escapePath(path.join(ROOT, "assets/fonts"));
  const sticker = path.join(
    ROOT,
    "assets/illustrations",
    `${opts.theme.illustration}.png`,
  );
  await access(sticker);

  const bg = opts.theme.bgColor;
  const accent = opts.theme.accentColor;

  const sceneLabels = opts.scenes.slice(0, 5).map((s) => {
    const label = escapeDrawtext(s.label);
    return `drawtext=fontfile=${font}:text='${label}':fontsize=38:fontcolor=white@0.9:borderw=4:bordercolor=0x1a1a1a@0.55:x=(w-text_w)/2:y=1420:enable='between(t\\,${s.start.toFixed(2)}\\,${s.end.toFixed(2)})'`;
  });

  const filters: string[] = [
    // 0: background color; 1: sticker; 2: audio; generated orbs in filter_complex
    `[0:v]hue=h='10*sin(2*PI*t/7)':s=1.06,format=rgba[base]`,
    circleOrb("orbA", accent, 320, duration),
    circleOrb("orbB", "FFFFFF", 260, duration),
    circleOrb("orbC", accent, 200, duration),
    `[base][orbA]overlay=x='80+40*sin(2*PI*t/5)':y='300+30*cos(2*PI*t/4)':format=auto[b1]`,
    `[b1][orbB]overlay=x='720+35*cos(2*PI*t/6)':y='420+40*sin(2*PI*t/5)':format=auto[b2]`,
    `[b2][orbC]overlay=x='160+25*cos(2*PI*t/7)':y='1560+20*sin(2*PI*t/3)':format=auto[washed]`,
    // Caption plate for Shorts readability
    `[washed]drawbox=x=50:y=1460:w=980:h=300:color=black@0.38:t=fill[plated]`,
    // Badge + title
    `[plated]drawbox=x=(w-260)/2:y=84:w=260:h=82:color=white@0.45:t=fill,drawtext=fontfile=${font}:text='${badge}':fontsize=52:fontcolor=white:borderw=5:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=98,drawtext=fontfile=${font}:text='${title}':fontsize=72:fontcolor=white:borderw=8:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=200[titled]`,
    // Bouncing sticker illustration
    `[1:v]format=rgba,scale=620:620:force_original_aspect_ratio=decrease[stk]`,
    `[titled][stk]overlay=x=(W-w)/2:y='500+10*sin(2*PI*t/2)':format=auto[hero]`,
  ];

  if (sceneLabels.length) {
    filters.push(`[hero]${sceneLabels.join(",")}[labeled]`);
    filters.push(`[labeled]ass='${ass}':fontsdir='${fontsDir}'[vout]`);
  } else {
    filters.push(`[hero]ass='${ass}':fontsdir='${fontsDir}'[vout]`);
  }

  await runFfmpeg([
    "-f",
    "lavfi",
    "-i",
    `color=c=0x${bg}:s=1080x1920:d=${duration.toFixed(3)}:r=30`,
    "-loop",
    "1",
    "-i",
    sticker,
    "-i",
    opts.audioPath,
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[vout]",
    "-map",
    "2:a",
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "medium",
    "-crf",
    "18",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-t",
    duration.toFixed(3),
    "-movflags",
    "+faststart",
    opts.outPath,
  ]);

  return opts.outPath;
}
