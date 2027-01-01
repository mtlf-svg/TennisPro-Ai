import test from "node:test";
import assert from "node:assert/strict";
import { getContainedVideoRect } from "./overlay-layout.js";

test("landscape video fills a matching landscape box", () => {
  assert.deepEqual(getContainedVideoRect(1600, 900, 1920, 1080), {
    x: 0, y: 0, width: 1600, height: 900
  });
});

test("portrait video is centered with side letterboxing", () => {
  const rect = getContainedVideoRect(400, 225, 1080, 1920);
  assert.equal(rect.width, 126.5625);
  assert.equal(rect.height, 225);
  assert.equal(rect.x, 136.71875);
  assert.equal(rect.y, 0);
});

test("landscape video in portrait box is centered vertically", () => {
  const rect = getContainedVideoRect(225, 400, 1920, 1080);
  assert.equal(rect.width, 225);
  assert.equal(rect.height, 126.5625);
  assert.equal(rect.x, 0);
  assert.equal(rect.y, 136.71875);
});

test("invalid dimensions return null", () => {
  assert.equal(getContainedVideoRect(0, 400, 1920, 1080), null);
  assert.equal(getContainedVideoRect(400, 225, NaN, 1080), null);
});
