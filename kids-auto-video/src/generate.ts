import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { buildCues, writeAss, writeSrt } from "./captions.js";
import type { Lang } from "./presets.js";
import { renderMp4 } from "./render.js";
import { assertSafeTopic } from "./safety.js";
import { buildScript } from "./script.js";
import { synthesizeSpeech } from "./tts.js";
import { maybeUploadHook } from "./upload.js";

export interface GenerateOptions {
  topic: string;
  lang?: Lang;
  outDir?: string;
  keepWork?: boolean;
  upload?: boolean;
  slug?: string;
}

export interface GenerateResult {
  topic: string;
  title: string;
  lang: Lang;
  mp4Path: string;
  srtPath: string;
  assPath: string;
  audioPath: string;
  durationSeconds: number;
  ttsProvider: string;
  upload: { skipped: boolean; status?: number };
}

function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "video";
}

const BG_PALETTE = ["FF8C42", "4ECDC4", "FF6B9D", "7BDFF2", "F7B801", "9B5DE5"];

export async function generateVideo(
  opts: GenerateOptions,
): Promise<GenerateResult> {
  assertSafeTopic(opts.topic);
  const lang: Lang = opts.lang ?? ((process.env.DEFAULT_LANG as Lang) || "sk");
  const outDir = path.resolve(opts.outDir ?? "out");
  const slug = opts.slug ?? `${Date.now()}-${slugify(opts.topic)}`;
  const workDir = path.join(outDir, ".work", slug);
  const mp4Path = path.join(outDir, `${slug}.mp4`);

  await mkdir(workDir, { recursive: true });
  await mkdir(outDir, { recursive: true });

  const script = buildScript(opts.topic, lang);
  const tts = await synthesizeSpeech(script, workDir);
  const cues = buildCues(script, tts.durationSeconds);
  const assPath = await writeAss(cues, workDir, script.title);
  const finalSrt = path.join(outDir, `${slug}.srt`);
  await writeSrt(cues, finalSrt);

  const bgColor = BG_PALETTE[Math.abs(hash(opts.topic)) % BG_PALETTE.length]!;
  await renderMp4({
    audioPath: tts.audioPath,
    assPath,
    title: script.title,
    durationSeconds: tts.durationSeconds,
    outPath: mp4Path,
    bgColor,
  });

  let upload: GenerateResult["upload"] = { skipped: true };
  if (opts.upload !== false) {
    upload = await maybeUploadHook(mp4Path, {
      topic: opts.topic,
      title: script.title,
      lang,
    });
  }

  if (!opts.keepWork) {
    await rm(workDir, { recursive: true, force: true });
  }

  return {
    topic: opts.topic,
    title: script.title,
    lang,
    mp4Path,
    srtPath: finalSrt,
    assPath,
    audioPath: tts.audioPath,
    durationSeconds: tts.durationSeconds,
    ttsProvider: tts.provider,
    upload,
  };
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}
