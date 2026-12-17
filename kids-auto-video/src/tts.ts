import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import type { Lang } from "./presets.js";
import type { VideoScript } from "./script.js";

export type TtsProvider = "espeak" | "openai";

export interface TtsResult {
  audioPath: string;
  provider: TtsProvider;
  durationSeconds: number;
}

function resolveProvider(): TtsProvider {
  const raw = (process.env.TTS_PROVIDER ?? "espeak").toLowerCase();
  if (raw === "openai") return "openai";
  return "espeak";
}

function espeakVoice(lang: Lang): string {
  return lang === "de" ? "de" : "sk";
}

async function run(
  cmd: string,
  args: string[],
): Promise<{ code: number; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d: Buffer) => {
      stderr += d.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code: code ?? 1, stderr }));
  });
}

async function probeDuration(file: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        file,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let out = "";
    let err = "";
    child.stdout.on("data", (d: Buffer) => {
      out += d.toString();
    });
    child.stderr.on("data", (d: Buffer) => {
      err += d.toString();
    });
    child.on("error", reject);
    child.on("close", (c) => {
      if (c !== 0) {
        reject(new Error(`ffprobe failed: ${err}`));
        return;
      }
      const n = Number.parseFloat(out.trim());
      resolve(Number.isFinite(n) ? n : 8);
    });
  });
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
  if (code !== 0) {
    throw new Error(`espeak-ng failed (${code}): ${stderr}`);
  }
}

async function synthesizeOpenAI(
  script: VideoScript,
  outMp3: string,
): Promise<void> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error(
      "TTS_PROVIDER=openai requires OPENAI_API_KEY. Use TTS_PROVIDER=espeak for offline TTS.",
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
    const body = await res.text();
    throw new Error(`OpenAI TTS failed (${res.status}): ${body}`);
  }
  if (!res.body) {
    throw new Error("OpenAI TTS returned empty body");
  }
  await pipeline(res.body as unknown as NodeJS.ReadableStream, createWriteStream(outMp3));
}

export async function synthesizeSpeech(
  script: VideoScript,
  workDir: string,
): Promise<TtsResult> {
  await mkdir(workDir, { recursive: true });
  const provider = resolveProvider();

  if (provider === "openai") {
    const audioPath = path.join(workDir, "voice.mp3");
    await synthesizeOpenAI(script, audioPath);
    const durationSeconds = await probeDuration(audioPath);
    return { audioPath, provider, durationSeconds };
  }

  const audioPath = path.join(workDir, "voice.wav");
  await synthesizeEspeak(script, audioPath);
  const durationSeconds = await probeDuration(audioPath);
  // Keep a tiny text dump for debugging captions sync
  await writeFile(
    path.join(workDir, "script.txt"),
    script.lines.map((l) => l.text).join("\n"),
    "utf8",
  );
  return { audioPath, provider, durationSeconds };
}
