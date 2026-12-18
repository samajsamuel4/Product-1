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
  /** Directory of frame-00000.png from Three.js robot capture */
  robotFramesDir: string;
  robotFps?: number;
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
 * Composite 3D robot plate + viral kinetic captions + music bed.
 */
export async function renderMp4(opts: RenderOptions): Promise<string> {
  await mkdir(path.dirname(opts.outPath), { recursive: true });
  const duration = Math.max(3, opts.durationSeconds + 0.2);
  const fps = opts.robotFps ?? 30;
  const font = await resolveFont();
  const title = escapeDrawtext(opts.title);
  const badge = escapeDrawtext(opts.theme.badge.slice(0, 6));
  const ass = escapePath(opts.assPath);
  const fontsDir = escapePath(path.join(ROOT, "assets/fonts"));
  const music = path.join(ROOT, "assets/audio/kids-bed.wav");
  await access(music);

  const framePattern = path.join(opts.robotFramesDir, "frame-%05d.png");
  await access(path.join(opts.robotFramesDir, "frame-00000.png"));

  // Beat flash pops on story cuts (skip first)
  const flashes = opts.scenes
    .filter((_, i) => i > 0)
    .map(
      (b) =>
        `drawbox=x=0:y=0:w=1080:h=1920:color=white@0.4:t=fill:enable='between(t\\,${b.start.toFixed(2)}\\,${(b.start + 0.1).toFixed(2)})'`,
    );

  const conflictLabel = opts.scenes.find((s) => s.beat === "conflict");
  const resolveLabel = opts.scenes.find(
    (s) => s.beat === "resolve" || s.beat === "repeat",
  );

  const dramaPops: string[] = [];
  if (conflictLabel) {
    dramaPops.push(
      `drawtext=fontfile=${font}:text='OH NO!':fontsize=100:fontcolor=0xFF3D6E:borderw=14:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=240:enable='between(t\\,${conflictLabel.start.toFixed(2)}\\,${Math.min(conflictLabel.start + 1.1, conflictLabel.end).toFixed(2)})'`,
    );
  }
  if (resolveLabel) {
    dramaPops.push(
      `drawtext=fontfile=${font}:text='WIN!':fontsize=110:fontcolor=0xFFE566:borderw=14:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=240:enable='between(t\\,${resolveLabel.start.toFixed(2)}\\,${Math.min(resolveLabel.start + 1.1, resolveLabel.end).toFixed(2)})'`,
    );
  }

  const afterFlash =
    flashes.length > 0
      ? `[base]${flashes.join(",")}[flashed]`
      : `[base]copy[flashed]`;
  const afterPops =
    dramaPops.length > 0
      ? `[titled]${dramaPops.join(",")}[popped]`
      : `[titled]copy[popped]`;

  const boomPath = path.join(ROOT, "assets/audio/smash-boom.wav");
  const popPath = path.join(ROOT, "assets/audio/hook-pop.wav");
  await access(boomPath);
  await access(popPath);

  const conflictAt = conflictLabel?.start ?? 2.2;
  const resolveAt = resolveLabel?.start ?? Math.max(conflictAt + 2.5, 6);
  const boomMs = Math.max(0, Math.round(conflictAt * 1000));
  const winMs = Math.max(0, Math.round(resolveAt * 1000));

  const filterGraph = [
    // 3D plate already carries drama lighting; light punch + captions
    `[0:v]format=yuv420p,eq=saturation=1.12:brightness=0.02[base]`,
    afterFlash,
    // Badge + title only first 1.5s so hook owns frame one
    `[flashed]drawbox=x=390:y=120:w=300:h=70:color=0xFFE566@0.95:t=fill:enable='lt(t\\,1.5)',drawtext=fontfile=${font}:text='${badge}':fontsize=48:fontcolor=0x1a1a1a:x=(w-text_w)/2:y=132:enable='lt(t\\,1.5)',drawtext=fontfile=${font}:text='${title}':fontsize=52:fontcolor=0xFFE566:borderw=10:bordercolor=0x1a1a1a:x=(w-text_w)/2:y=210:enable='lt(t\\,1.7)'[titled]`,
    afterPops,
    `[popped]ass='${ass}':fontsdir='${fontsDir}'[vout]`,
    `[1:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=1.08,asplit=2[voice][voiceSC]`,
    `[2:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,volume=0.34,aloop=loop=-1:size=2e+09[bedraw]`,
    // Duck music under dialogue so kids hear the story beats
    `[bedraw][voiceSC]sidechaincompress=threshold=0.06:ratio=7:attack=40:release=280:makeup=1.05[bed]`,
    `[3:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,asplit=2[b0][b1]`,
    `[b0]adelay=${boomMs}|${boomMs},volume=1.85[boom]`,
    `[b1]adelay=${winMs}|${winMs},volume=1.55[win]`,
    `[4:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,adelay=60|60,volume=1.25[pop]`,
    `[voice][bed][boom][win][pop]amix=inputs=5:duration=first:dropout_transition=0:normalize=0[aout]`,
  ].join(";");

  await runFfmpeg([
    "-framerate",
    String(fps),
    "-i",
    framePattern,
    "-i",
    opts.audioPath,
    "-stream_loop",
    "-1",
    "-i",
    music,
    "-i",
    boomPath,
    "-i",
    popPath,
    "-filter_complex",
    filterGraph,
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
