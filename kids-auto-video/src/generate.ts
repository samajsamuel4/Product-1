import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import {
  buildCues,
  buildKaraokeGroups,
  writeKaraokeAss,
  writeSrt,
} from "./captions.js";
import type { Lang } from "./presets.js";
import { renderMp4 } from "./render.js";
import { renderRobot3dFrames } from "./robot3d.js";
import { assertSafeTopic } from "./safety.js";
import { buildScript } from "./script.js";
import { synthesizeSpeech } from "./tts.js";
import { maybeUploadHook } from "./upload.js";
import { buildSceneBeats, themeForTopic } from "./visuals.js";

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
  return (
    input
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "video"
  );
}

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

  const theme = themeForTopic(opts.topic);
  const script = buildScript(opts.topic, lang);
  const tts = await synthesizeSpeech(script, workDir);

  // 2-word chunks = snappier kinetic Shorts captions
  const groups = buildKaraokeGroups(tts.words, 2);
  const fallbackGroups = buildKaraokeGroups(
    buildCues(script, tts.durationSeconds).flatMap((c) => {
      const parts = c.text.split(/\s+/).filter(Boolean);
      const span = (c.end - c.start) / Math.max(parts.length, 1);
      return parts.map((text, i) => ({
        text,
        start: c.start + i * span,
        end: c.start + (i + 1) * span,
      }));
    }),
    2,
  );

  const assPath = await writeKaraokeAss(
    groups.length ? groups : fallbackGroups,
    workDir,
    script.title,
    script.hookText,
  );

  const finalSrt = path.join(outDir, `${slug}.srt`);
  await writeSrt(
    groups.length ? groups : buildCues(script, tts.durationSeconds),
    finalSrt,
  );

  const scenes = buildSceneBeats(
    script.lines,
    tts.durationSeconds,
    theme.beatColors,
  );

  // 3D robot plate (Three.js + headless Chrome) — story phases from beats
  const skin = /zip/i.test(script.heroName) ? "zip" : "beep";
  const robot = await renderRobot3dFrames({
    workDir,
    durationSeconds: tts.durationSeconds + 0.2,
    scenes,
    fps: 30,
    skin,
    letter: script.letter,
  });

  await renderMp4({
    audioPath: tts.audioPath,
    assPath,
    title: script.title,
    durationSeconds: tts.durationSeconds,
    outPath: mp4Path,
    theme,
    scenes,
    hookText: script.hookText,
    robotFramesDir: robot.framesDir,
    robotFps: robot.fps,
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
