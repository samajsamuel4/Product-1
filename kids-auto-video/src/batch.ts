import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  allPresetTopics,
  type Lang,
  type PresetId,
  listPresetTopics,
} from "./presets.js";
import { generateVideo, type GenerateResult } from "./generate.js";
import { isSafeTopic } from "./safety.js";

export interface BatchOptions {
  topics?: string[];
  file?: string;
  preset?: PresetId | "all";
  lang?: Lang;
  outDir?: string;
  keepWork?: boolean;
  upload?: boolean;
  continueOnError?: boolean;
  /** Cap how many topics to render (useful for smoke / DE samples) */
  limit?: number;
}

export interface BatchResult {
  ok: GenerateResult[];
  failed: { topic: string; error: string }[];
  manifestPath?: string;
}

export async function loadTopicsFromFile(file: string): Promise<string[]> {
  const raw = await readFile(file, "utf8");
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
}

export async function runBatch(opts: BatchOptions): Promise<BatchResult> {
  const lang: Lang = opts.lang ?? "sk";
  let topics: string[] = [];

  if (opts.topics?.length) {
    topics = opts.topics;
  } else if (opts.file) {
    topics = await loadTopicsFromFile(opts.file);
  } else if (opts.preset === "all") {
    topics = allPresetTopics(lang);
  } else if (opts.preset) {
    topics = listPresetTopics(opts.preset, lang);
  } else {
    throw new Error("Batch needs --topics, --file, or --preset");
  }

  if (opts.limit && opts.limit > 0) {
    topics = topics.slice(0, opts.limit);
  }

  const ok: GenerateResult[] = [];
  const failed: { topic: string; error: string }[] = [];
  const outDir = path.resolve(opts.outDir ?? "out");
  await mkdir(outDir, { recursive: true });

  for (const topic of topics) {
    if (!isSafeTopic(topic)) {
      failed.push({ topic, error: "blocked by kids safety filter" });
      if (!opts.continueOnError) break;
      continue;
    }
    try {
      const result = await generateVideo({
        topic,
        lang,
        outDir,
        keepWork: opts.keepWork,
        upload: opts.upload,
      });
      ok.push(result);
      console.log(`✓ ${result.mp4Path}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      failed.push({ topic, error: message });
      console.error(`✗ ${topic}: ${message}`);
      if (!opts.continueOnError) break;
    }
  }

  const manifestPath = path.join(outDir, "batch-manifest.json");
  await writeFile(
    manifestPath,
    JSON.stringify(
      {
        lang,
        preset: opts.preset ?? null,
        generatedAt: new Date().toISOString(),
        ok: ok.map((r) => ({
          topic: r.topic,
          title: r.title,
          mp4: r.mp4Path,
          srt: r.srtPath,
          durationSeconds: Number(r.durationSeconds.toFixed(2)),
          tts: r.ttsProvider,
        })),
        failed,
      },
      null,
      2,
    ),
    "utf8",
  );

  return { ok, failed, manifestPath };
}
