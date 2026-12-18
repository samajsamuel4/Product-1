import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { SceneBeat } from "./visuals.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(
  cmd: string,
  args: string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => {
      stdout += d.toString();
    });
    child.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
    });
    child.on("error", reject);
    child.on("close", (code) =>
      resolve({ code: code ?? 1, stdout, stderr }),
    );
  });
}

export interface Robot3dResult {
  framesDir: string;
  fps: number;
  frames: number;
}

/**
 * Render Three.js robot story frames with Puppeteer (no API secrets).
 */
export async function renderRobot3dFrames(opts: {
  workDir: string;
  durationSeconds: number;
  scenes: SceneBeat[];
  fps?: number;
  /** Visual skin: beep (cyan) or zip (lime) */
  skin?: "beep" | "zip";
  /** Optional alphabet letter tile in the 3D scene */
  letter?: string;
}): Promise<Robot3dResult> {
  const fps = opts.fps ?? 30;
  const skin = opts.skin === "zip" ? "zip" : "beep";
  const letter = (opts.letter || "").trim().slice(0, 1).toUpperCase();
  const framesDir = path.join(opts.workDir, "robot-frames");
  await mkdir(framesDir, { recursive: true });

  const beatsPath = path.join(opts.workDir, "robot-beats.json");
  await writeFile(
    beatsPath,
    JSON.stringify(
      opts.scenes.map((s) => ({
        start: s.start,
        end: s.end,
        beat: s.beat,
        label: s.label,
      })),
      null,
      2,
    ),
    "utf8",
  );

  const scriptPath = path.join(ROOT, "scripts/render_robot3d.mjs");
  const args = [
    scriptPath,
    "--out",
    framesDir,
    "--duration",
    opts.durationSeconds.toFixed(3),
    "--fps",
    String(fps),
    "--beats",
    beatsPath,
    "--skin",
    skin,
  ];
  if (letter) args.push("--letter", letter);
  const { code, stdout, stderr } = await run("node", args);

  if (code !== 0) {
    throw new Error(
      `robot3d render failed (${code}): ${stderr.slice(-4000) || stdout.slice(-2000)}`,
    );
  }

  let parsed: { frames?: number; fps?: number } = {};
  try {
    parsed = JSON.parse(stdout.trim().split("\n").pop() || "{}");
  } catch {
    /* use defaults */
  }

  return {
    framesDir,
    fps: parsed.fps ?? fps,
    frames: parsed.frames ?? Math.round(opts.durationSeconds * fps),
  };
}
