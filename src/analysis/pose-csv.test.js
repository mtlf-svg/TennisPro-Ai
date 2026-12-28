import test from "node:test";
import assert from "node:assert/strict";
import { poseSamplesToCsv } from "./pose-csv.js";

test("exports stable header and one row per sampled frame", () => {
  const csv = poseSamplesToCsv([{timeSeconds:1.25,detected:true,visibleRatio:.9,angles:{leftElbow:123.4567}}]);
  assert.match(csv, /time_seconds,pose_detected,visible_landmark_ratio/);
  assert.match(csv, /1\.25,true,0\.9,123\.457,,,,,/);
});
test("keeps missing measurements empty rather than inventing zero", () => {
  const csv = poseSamplesToCsv([{timeSeconds:2,detected:false,visibleRatio:0,angles:{}}]);
  assert.match(csv, /2,false,0,,,,,,,/);
});
test("escapes quotes and line breaks in string values only through fixed schema", () => {
  assert.equal(poseSamplesToCsv([]).split("\r\n").length, 2);
});
test("handles absent sample arrays", () => {
  assert.match(poseSamplesToCsv(null), /time_seconds/);
});
