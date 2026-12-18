#!/usr/bin/env node
import "dotenv/config";
import { Command } from "commander";
import { runBatch } from "./batch.js";
import { generateVideo } from "./generate.js";
import { PRESETS, type Lang, type PresetId } from "./presets.js";

const program = new Command();

program
  .name("kids-video")
  .description(
    "Kids auto-video (SK/DE): topic → script → TTS → captions → vertical MP4",
  )
  .version("0.4.2");

program
  .command("generate")
  .description("Generate one vertical kids MP4 from a topic string")
  .argument("<topic>", "Topic, e.g. \"Mačička mňau\" or \"Počítame od 1 do 5\"")
  .option("-l, --lang <lang>", "sk | de", "sk")
  .option("-o, --out <dir>", "Output directory", "out")
  .option("--slug <slug>", "Output filename slug (optional)")
  .option("--keep-work", "Keep intermediate WAV/ASS files", false)
  .option("--no-upload", "Skip UPLOAD_HOOK_URL even if set")
  .action(async (topic: string, opts) => {
    const lang = (opts.lang as Lang) === "de" ? "de" : "sk";
    const result = await generateVideo({
      topic,
      lang,
      outDir: opts.out,
      slug: opts.slug,
      keepWork: Boolean(opts.keepWork),
      upload: opts.upload !== false,
    });
    console.log(
      JSON.stringify(
        {
          mp4: result.mp4Path,
          srt: result.srtPath,
          durationSeconds: Number(result.durationSeconds.toFixed(2)),
          tts: result.ttsProvider,
          lang: result.lang,
          upload: result.upload,
        },
        null,
        2,
      ),
    );
  });

program
  .command("batch")
  .description("Generate many videos from a file, preset, or comma list")
  .option("-f, --file <path>", "Text file with one topic per line")
  .option(
    "-p, --preset <id>",
    `Preset: ${Object.keys(PRESETS).join("|")}|all`,
  )
  .option("-t, --topics <list>", "Comma-separated topics")
  .option("-l, --lang <lang>", "sk | de", "sk")
  .option("-o, --out <dir>", "Output directory", "out")
  .option("--keep-work", "Keep intermediate files", false)
  .option("--no-upload", "Skip upload hook")
  .option("--continue-on-error", "Do not stop on first failure", false)
  .option("--limit <n>", "Only render first N topics", (v) => Number(v))
  .action(async (opts) => {
    const lang = (opts.lang as Lang) === "de" ? "de" : "sk";
    const topics = opts.topics
      ? String(opts.topics)
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean)
      : undefined;
    const preset = opts.preset as PresetId | "all" | undefined;
    const result = await runBatch({
      topics,
      file: opts.file,
      preset,
      lang,
      outDir: opts.out,
      keepWork: Boolean(opts.keepWork),
      upload: opts.upload !== false,
      continueOnError: Boolean(opts.continueOnError),
      limit: opts.limit ? Number(opts.limit) : undefined,
    });
    console.log(
      JSON.stringify(
        {
          generated: result.ok.length,
          failed: result.failed.length,
          files: result.ok.map((r) => r.mp4Path),
          manifest: result.manifestPath,
          errors: result.failed,
        },
        null,
        2,
      ),
    );
    if (result.failed.length && !result.ok.length) process.exitCode = 1;
  });

program
  .command("presets")
  .description("List built-in safe kids presets")
  .option("-l, --lang <lang>", "sk | de", "sk")
  .action((opts) => {
    const lang = (opts.lang as Lang) === "de" ? "de" : "sk";
    for (const p of Object.values(PRESETS)) {
      console.log(`\n[${p.id}] ${lang === "de" ? p.labelDe : p.labelSk}`);
      for (const t of p.topics[lang]) console.log(`  - ${t}`);
    }
  });

program.parseAsync(process.argv).catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
