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
  hookText: string;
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
        reject(new Error(`ffmpeg failed (${code}): ${stderr.slice(-4500)}`));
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
    .slice(0, 48);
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

/**
 * Viral kids Shorts renderer:
 * - candy hard-cuts every beat (~2s)
 * - giant first-second hook (ASS + drawtext backup)
 * - bouncing cute sticker mid-action from frame 0
 * - music bed mixed under voice
 */
export async function renderMp4(opts: RenderOptions): Promise<string> {
  await mkdir(path.dirname(opts.outPath), { recursive: true });
  const duration = Math.max(3, opts.durationSeconds + 0.2);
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
  const music = path.join(ROOT, "assets/audio/kids-bed.wav");
  await access(sticker);
  await access(music);

  // Build hard-cut color timeline via enable expressions on stacked colors
  // Input 0 = first beat color continuous; we overlay color blocks per beat
  const beats = opts.scenes.length
    ? opts.scenes
    : [
        {
          start: 0,
          end: duration,
          color: opts.theme.bgColor,
          label: opts.title,
        },
      ];

  const colorOverlays: string[] = [];
  // After base [0], generate per-beat solid overlays
  beats.forEach((b, i) => {
    if (i === 0) return; // base is beat 0 color
    const lab = `c${i}`;
    colorOverlays.push(
      `color=c=0x${b.color}:s=1080x1920:d=${duration.toFixed(3)}:r=30[${lab}]`,
    );
  });

  let last = "base";
  const overlayChain: string[] = [];
  beats.forEach((b, i) => {
    if (i === 0) return;
    const lab = `c${i}`;
    const next = `bg${i}`;
    overlayChain.push(
      `[${last}][${lab}]overlay=0:0:enable='between(t\\,${b.start.toFixed(2)}\\,${b.end.toFixed(2)})':format=auto[${next}]`,
    );
    last = next;
  });

  const filters: string[] = [
    `[0:v]format=rgba,eq=saturation=1.25:brightness=0.03[base]`,
    ...colorOverlays,
    ...overlayChain,
    // Sparkle orbs (white + accent) — playful not creepy
    `color=c=0xFFFFFF:s=220x220:d=${duration.toFixed(3)}:r=30,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(gt(hypot(X-110,Y-110),100),0,100)'[oa]`,
    `color=c=0x${opts.theme.accentColor}:s=260x260:d=${duration.toFixed(3)}:r=30,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(gt(hypot(X-130,Y-130),120),0,90)'[ob]`,
    `[${last}][oa]overlay=x='70+60*sin(2*PI*t/1.8)':y='240+40*cos(2*PI*t/1.5)':format=auto[o1]`,
    `[o1][ob]overlay=x='760+50*cos(2*PI*t/2)':y='360+50*sin(2*PI*t/1.7)':format=auto[washed]`,
    // Caption plate
    `[washed]drawbox=x=40:y=1480:w=1000:h=300:color=black@0.45:t=fill[plated]`,
    // Fun candy badge + yellow title (viral Shorts pop). drawbox needs numeric x/w.
    `[plated]drawbox=x=400:y=200:w=280:h=76:color=0xFFE566@0.98:t=fill,drawtext=fontfile=${font}:text='${badge}':fontsize=52:fontcolor=0x1a1a1a:x=(w-text_w)/2:y=214,drawtext=fontfile=${font}:text='${title}':fontsize=62:fontcolor=0xFFE566:borderw=10:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=295[titled]`,
    // Big bouncing sticker mid-action from frame 0 (face = hook visual)
    `[1:v]format=rgba,scale=720:720:force_original_aspect_ratio=decrease,scale=w='720+70*sin(2*PI*t/1.1)':h='720+70*sin(2*PI*t/1.1)':eval=frame[stk]`,
    `[titled][stk]overlay=x=(W-w)/2:y='480+26*sin(2*PI*t/1.35)':format=auto[hero]`,
    `[hero]ass='${ass}':fontsdir='${fontsDir}'[vout]`,
    // Mix voice loud + music bed soft
    `[2:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=1.0[voice]`,
    `[3:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=0.22,aloop=loop=-1:size=2e+09[bed]`,
    `[voice][bed]amix=inputs=2:duration=first:dropout_transition=0[aout]`,
  ];

  const baseColor = beats[0]?.color ?? opts.theme.bgColor;

  await runFfmpeg([
    "-f",
    "lavfi",
    "-i",
    `color=c=0x${baseColor}:s=1080x1920:d=${duration.toFixed(3)}:r=30`,
    "-loop",
    "1",
    "-i",
    sticker,
    "-i",
    opts.audioPath,
    "-stream_loop",
    "-1",
    "-i",
    music,
    "-filter_complex",
    filters.join(";"),
    "-map",
    "[vout]",
    "-map",
    "[aout]",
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
