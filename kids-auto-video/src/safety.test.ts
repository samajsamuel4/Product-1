import assert from "node:assert/strict";
import { test } from "node:test";
import { wrapLines } from "./captions.js";
import { isSafeTopic } from "./safety.js";
import { classifyTopic } from "./visuals.js";

test("rejects GTA / violence / nightmare topics", () => {
  assert.equal(isSafeTopic("GTA violence test"), false);
  assert.equal(isSafeTopic("scary horror story"), false);
  assert.equal(isSafeTopic("nightmare monster"), false);
  assert.equal(isSafeTopic("Mačička mňau"), true);
});

test("wrapLines keeps vertical captions short", () => {
  const lines = wrapLines("Ahoj deti! Dnes máme krátku rozprávku.", 28);
  assert.ok(lines.length >= 1 && lines.length <= 2);
  assert.ok(lines.every((l) => l.length <= 40));
});

test("classifyTopic maps presets", () => {
  assert.equal(classifyTopic("Písmeno A ako auto"), "abeceda");
  assert.equal(classifyTopic("Počítame od 1 do 5"), "cisla");
  assert.equal(classifyTopic("Robot Beep zachraňuje deň"), "robot");
  assert.equal(classifyTopic("Robot Beep a stratená hviezda"), "robot");
  assert.equal(classifyTopic("Malá vesmírna rozprávka"), "rozpravka");
});
