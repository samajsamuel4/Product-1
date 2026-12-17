import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";
import type { Lang } from "./presets.js";
import type { VideoScript } from "./script.js";

export type TtsProvider = "edge" | "espeak" | "openai";

export interface WordTiming {
  text: string;
  start: number;
  end: number;
}

export interface TtsResult {
  audioPath: string;
  provider: TtsProvider;
  durationSeconds: number;
  words: WordTiming[];
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function resolveProvider(): TtsProvider {
  const raw = (process.env.TTS_PROVIDER ?? "edge").toLowerCase();
  if (raw === "openai") return "openai";
  if (raw === "espeak") return "espeak";
  return "edge";
}

function edgeVoice(lang: Lang): string {
  if (process.env.EDGE_TTS_VOICE?.trim()) return process.env.EDGE_TTS_VOICE.trim();
  return lang === "de" ? "de-DE-TanjaNeural" : "sk-SK-ViktoriaNeural";
}

function espeakVoice(lang: Lang): string {
  return lang === "de" ? "de" : "sk";
}

async function run(
  cmd: string,
  args: string[],
): Promise<{ code: number; stderr: string; stdout: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stderr = "";
    let stdout = "";
    child.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
    });
    child.stdout.on("data", (d: Buffer) => {
      stdout += d.toString();
    });
    child.on("error", reject);
    child.on("close", (code) =>
      resolve({ code: code ?? 1, stderr, stdout }),
    );
  });
}

export async function probeDuration(file: string): Promise<number> {
  const { code, stdout, stderr } = await run("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    file,
  ]);
  if (code !== 0) throw new Error(`ffprobe failed: ${stderr}`);
  const n = Number.parseFloat(stdout.trim());
  return Number.isFinite(n) ? n : 8;
}

function estimateWords(script: VideoScript, duration: number): WordTiming[] {
  const words = script.fullText.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const weights = words.map((w) => Math.max(w.replace(/[^\p{L}\p{N}]/gu, "").length, 1));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let t = 0.05;
  const out: WordTiming[] = [];
  for (let i = 0; i < words.length; i++) {
    const piece = (duration * (weights[i]! / total)) || 0.12;
    out.push({
      text: words[i]!,
      start: Number(t.toFixed(3)),
      end: Number((t + Math.max(piece, 0.08)).toFixed(3)),
    });
    t += piece;
  }
  return out;
}

async function synthesizeEspeak(
  script: VideoScript,
  outWav: string,
): Promise<void> {
  const voice = espeakVoice(script.lang);
  const { code, stderr } = await run("espeak-ng", [
    "-v",
    voice,
    "-s",
    "145",
    "-w",
    outWav,
    script.fullText,
  ]);
  if (code !== 0) throw new Error(`espeak-ng failed (${code}): ${stderr}`);
}

async function synthesizeOpenAI(
  script: VideoScript,
  outMp3: string,
): Promise<void> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error(
      "TTS_PROVIDER=openai requires OPENAI_API_KEY. Prefer TTS_PROVIDER=edge (free neural) or espeak.",
    );
  }
  const model = process.env.OPENAI_TTS_MODEL ?? "gpt-4o-mini-tts";
  const voice = process.env.OPENAI_TTS_VOICE ?? "nova";
  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      voice,
      input: script.fullText,
      response_format: "mp3",
    }),
  });
  if (!res.ok) {
    throw new Error(`OpenAI TTS failed (${res.status}): ${await res.text()}`);
  }
  if (!res.body) throw new Error("OpenAI TTS returned empty body");
  await pipeline(
    res.body as unknown as NodeJS.ReadableStream,
    createWriteStream(outMp3),
  );
}

async function edgeAvailable(): Promise<boolean> {
  try {
    await access(path.join(ROOT, "scripts/edge_tts_synth.py"));
    const { code } = await run("python3", ["-c", "import edge_tts"]);
    return code === 0;
  } catch {
    return false;
  }
}

async function synthesizeEdge(
  script: VideoScript,
  workDir: string,
): Promise<{ audioPath: string; words: WordTiming[] }> {
  const audioPath = path.join(workDir, "voice.mp3");
  const jsonPath = path.join(workDir, "timings.json");
  const scriptPath = path.join(ROOT, "scripts/edge_tts_synth.py");
  const { code, stderr } = await run("python3", [
    scriptPath,
    "--text",
    script.fullText,
    "--voice",
    edgeVoice(script.lang),
    "--out-audio",
    audioPath,
    "--out-json",
    jsonPath,
  ]);
  if (code !== 0) {
    throw new Error(`edge-tts failed (${code}): ${stderr}`);
  }
  const raw = JSON.parse(await readFile(jsonPath, "utf8")) as {
    words?: WordTiming[];
  };
  return { audioPath, words: raw.words ?? [] };
}

/**
 * Default: Edge neural TTS (free, no API key) → OpenAI if requested → espeak offline.
 */
export async function synthesizeSpeech(
  script: VideoScript,
  workDir: string,
): Promise<TtsResult> {
  await mkdir(workDir, { recursive: true });
  await writeFile(
    path.join(workDir, "script.txt"),
    script.lines.map((l) => l.text).join("\n"),
    "utf8",
  );

  const wanted = resolveProvider();

  if (wanted === "openai") {
    const audioPath = path.join(workDir, "voice.mp3");
    await synthesizeOpenAI(script, audioPath);
    const durationSeconds = await probeDuration(audioPath);
    return {
      audioPath,
      provider: "openai",
      durationSeconds,
      words: estimateWords(script, durationSeconds),
    };
  }

  if (wanted === "edge" || wanted === "espeak") {
    if (wanted === "edge" && (await edgeAvailable())) {
      try {
        const { audioPath, words } = await synthesizeEdge(script, workDir);
        const durationSeconds = await probeDuration(audioPath);
        return {
          audioPath,
          provider: "edge",
          durationSeconds,
          words: words.length ? words : estimateWords(script, durationSeconds),
        };
      } catch (err) {
        console.warn(
          `[tts] edge-tts failed, falling back to espeak: ${
            err instanceof Error ? err.message : err
          }`,
        );
      }
    } else if (wanted === "edge") {
      console.warn(
        "[tts] edge-tts / python package missing — falling back to espeak. Install: pip install edge-tts",
      );
    }
  }

  const audioPath = path.join(workDir, "voice.wav");
  await synthesizeEspeak(script, audioPath);
  const durationSeconds = await probeDuration(audioPath);
  return {
    audioPath,
    provider: "espeak",
    durationSeconds,
    words: estimateWords(script, durationSeconds),
  };
}
