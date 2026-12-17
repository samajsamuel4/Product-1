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

function softOrb(
  label: string,
  color: string,
  size: number,
  duration: number,
  alpha: number,
): string {
  return `color=c=0x${color}:s=${size}x${size}:d=${duration.toFixed(3)}:r=30,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(gt(hypot(X-${size / 2},Y-${size / 2}),${size / 2 - 4}),0,${alpha})'[${label}]`;
}

/**
 * CapCut-like vertical short with smoother motion:
 * hue wash, drifting orbs, breathing sticker scale, caption plate, karaoke.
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

  // Crossfade-ish scene labels: short fade windows via enable + alpha via border
  const sceneLabels = opts.scenes.slice(0, 5).map((s, i) => {
    const label = escapeDrawtext(s.label);
    const start = s.start.toFixed(2);
    const end = s.end.toFixed(2);
    const y = 1410 + (i % 2) * 6; // tiny vertical variety
    return `drawtext=fontfile=${font}:text='${label}':fontsize=40:fontcolor=white@0.92:borderw=5:bordercolor=0x1a1a1a@0.5:x=(w-text_w)/2:y=${y}:enable='between(t\\,${start}\\,${end})'`;
  });

  const filters: string[] = [
    // Slow color breath
    `[0:v]hue=h='8*sin(2*PI*t/8)':s=1.05,eq=brightness=0.02:saturation=1.08,format=rgba[base]`,
    softOrb("orbA", accent, 360, duration, 70),
    softOrb("orbB", "FFFFFF", 280, duration, 55),
    softOrb("orbC", accent, 220, duration, 60),
    softOrb("orbD", "FFFFFF", 180, duration, 45),
    // Drift paths — slower, smoother CapCut energy
    `[base][orbA]overlay=x='60+50*sin(2*PI*t/7)':y='260+40*cos(2*PI*t/6)':format=auto[b1]`,
    `[b1][orbB]overlay=x='700+45*cos(2*PI*t/8)':y='380+35*sin(2*PI*t/5)':format=auto[b2]`,
    `[b2][orbC]overlay=x='140+30*cos(2*PI*t/9)':y='1500+25*sin(2*PI*t/4)':format=auto[b3]`,
    `[b3][orbD]overlay=x='820+20*sin(2*PI*t/5)':y='1280+30*cos(2*PI*t/7)':format=auto[washed]`,
    // Soft vignette bars + caption plate
    `[washed]drawbox=x=0:y=0:w=1080:h=90:color=black@0.10:t=fill,drawbox=x=40:y=1450:w=1000:h=320:color=black@0.40:t=fill[plated]`,
    // Badge + title
    `[plated]drawbox=x=(w-280)/2:y=78:w=280:h=86:color=white@0.48:t=fill,drawtext=fontfile=${font}:text='${badge}':fontsize=54:fontcolor=white:borderw=5:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=94,drawtext=fontfile=${font}:text='${title}':fontsize=74:fontcolor=white:borderw=8:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=196[titled]`,
    // Breathing sticker (scale pulse + float) — CapCut-like presence
    `[1:v]format=rgba,scale=640:640:force_original_aspect_ratio=decrease,scale=w='640+28*sin(2*PI*t/2.4)':h='640+28*sin(2*PI*t/2.4)':eval=frame[stk]`,
    `[titled][stk]overlay=x=(W-w)/2:y='470+14*sin(2*PI*t/2.8)':format=auto[hero]`,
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
