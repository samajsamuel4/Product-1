import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";

export interface RenderOptions {
  audioPath: string;
  assPath: string;
  title: string;
  durationSeconds: number;
  outPath: string;
  /** Hex without # */
  bgColor?: string;
  /** Short badge drawn near top (e.g. ABC / 123 / ZOO) */
  badge?: string;
}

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
        reject(new Error(`ffmpeg failed (${code}): ${stderr.slice(-2500)}`));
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
    .slice(0, 72);
}

function escapeAssPath(p: string): string {
  // ffmpeg subtitles/ass filter on Linux prefers forward slashes; escape : and '
  return p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

/**
 * Vertical 1080x1920 kids short: solid cheerful bg + title + ASS captions + TTS.
 */
export async function renderMp4(opts: RenderOptions): Promise<string> {
  await mkdir(path.dirname(opts.outPath), { recursive: true });
  const duration = Math.max(3, opts.durationSeconds + 0.35);
  const bg = opts.bgColor ?? "FF8C42";
  const title = escapeDrawtext(opts.title);
  const badge = escapeDrawtext((opts.badge ?? "★").slice(0, 6));
  const ass = escapeAssPath(opts.assPath);
  const font = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";

  const vf = [
    `drawbox=x=90:y=720:w=900:h=420:color=white@0.18:t=fill`,
    `drawtext=fontfile=${font}:text='${badge}':fontsize=120:fontcolor=white:borderw=6:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=820`,
    `drawtext=fontfile=${font}:text='${title}':fontsize=58:fontcolor=white:borderw=5:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=150`,
    `ass='${ass}'`,
  ].join(",");

  await runFfmpeg([
    "-f",
    "lavfi",
    "-i",
    `color=c=0x${bg}:s=1080x1920:d=${duration.toFixed(3)}:r=30`,
    "-i",
    opts.audioPath,
    "-vf",
    vf,
    "-c:v",
    "libx264",
    "-pix_fmt",
    "yuv420p",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    "-shortest",
    "-movflags",
    "+faststart",
    opts.outPath,
  ]);

  return opts.outPath;
}
