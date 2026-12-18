#!/usr/bin/env node
/**
 * Capture vertical 1080×1920 frames of the Three.js robot scene via headless Chrome.
 * Usage:
 *   node scripts/render_robot3d.mjs --out /tmp/frames --duration 10 --beats beats.json
 *
 * beats.json: [{ "start":0, "end":2, "beat":"hook" }, ...]
 */
import http from "node:http";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".css": "text/css",
};

function parseArgs(argv) {
  const out = {
    out: path.join(ROOT, "out/.work/robot-frames"),
    duration: 10,
    fps: 30,
    beats: null,
    skin: "beep",
    letter: "",
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out") out.out = path.resolve(argv[++i]);
    else if (a === "--duration") out.duration = Number(argv[++i]);
    else if (a === "--fps") out.fps = Number(argv[++i]);
    else if (a === "--beats") out.beats = path.resolve(argv[++i]);
    else if (a === "--skin") out.skin = String(argv[++i] || "beep").toLowerCase();
    else if (a === "--letter")
      out.letter = String(argv[++i] || "")
        .trim()
        .slice(0, 1)
        .toUpperCase();
  }
  return out;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let rel = urlPath === "/" ? "/assets/robot3d/scene.html" : urlPath;
      const filePath = path.join(ROOT, rel.replace(/^\//, ""));
      if (!filePath.startsWith(ROOT) || !existsSync(filePath)) {
        res.writeHead(404);
        res.end("not found");
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

function phaseAt(beats, t) {
  if (!beats?.length) {
    if (t < 1) return "hook";
    if (t < 3) return "setup";
    if (t < 6) return "conflict";
    if (t < 8.5) return "resolve";
    return "outro";
  }
  for (const b of beats) {
    if (t >= b.start && t < b.end) {
      const beat = b.beat || "setup";
      if (beat === "hook") return "hook";
      if (beat === "reveal" || beat === "setup") return "setup";
      if (beat === "play" || beat === "conflict") return "conflict";
      if (beat === "repeat" || beat === "resolve") return "resolve";
      return "outro";
    }
  }
  return beats[beats.length - 1]?.beat === "outro" ? "outro" : "resolve";
}

async function main() {
  const args = parseArgs(process.argv);
  await mkdir(args.out, { recursive: true });

  let beats = null;
  if (args.beats) {
    beats = JSON.parse(await readFile(args.beats, "utf8"));
  }

  const { server, port } = await startStaticServer();
  const browser = await puppeteer.launch({
    headless: true,
    executablePath:
      process.env.PUPPETEER_EXECUTABLE_PATH ||
      (existsSync("/usr/bin/google-chrome-stable")
        ? "/usr/bin/google-chrome-stable"
        : undefined),
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--use-gl=angle",
      "--enable-webgl",
      "--ignore-gpu-blocklist",
      `--window-size=1080,1920`,
    ],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    const skin = args.skin === "zip" ? "zip" : "beep";
    const letter = args.letter || "";
    const qs = new URLSearchParams({ skin });
    if (letter) qs.set("letter", letter);
    await page.goto(
      `http://127.0.0.1:${port}/assets/robot3d/scene.html?${qs}`,
      {
        waitUntil: "networkidle0",
        timeout: 60000,
      },
    );
    await page.waitForFunction(() => window.RobotScene?.ready === true, {
      timeout: 30000,
    });
    await page.evaluate((s) => window.RobotScene.setSkin(s), skin);
    if (letter) {
      await page.evaluate((ch) => window.RobotScene.setLetter(ch), letter);
    }

    const totalFrames = Math.max(1, Math.round(args.duration * args.fps));
    let lastPhase = "";
    for (let i = 0; i < totalFrames; i++) {
      const t = i / args.fps;
      const phase = phaseAt(beats, t);
      if (phase !== lastPhase) {
        await page.evaluate((p) => window.RobotScene.setPhase(p), phase);
        lastPhase = phase;
      }
      await page.evaluate((tt) => window.RobotScene.setTime(tt), t);
      const file = path.join(
        args.out,
        `frame-${String(i).padStart(5, "0")}.png`,
      );
      await page.screenshot({
        path: file,
        type: "png",
        omitBackground: false,
      });
      if (i % 30 === 0) {
        process.stderr.write(`robot3d ${i}/${totalFrames} phase=${phase}\n`);
      }
    }

    await writeFile(
      path.join(args.out, "meta.json"),
      JSON.stringify(
        { duration: args.duration, fps: args.fps, frames: totalFrames, beats },
        null,
        2,
      ),
    );
    console.log(
      JSON.stringify({
        framesDir: args.out,
        frames: totalFrames,
        fps: args.fps,
        duration: args.duration,
      }),
    );
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
