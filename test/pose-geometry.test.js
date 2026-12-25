import test from "node:test";
import assert from "node:assert/strict";
import { jointAngle, getPoseAngles, drawPoseOverlay, POSE_CONNECTIONS } from "../src/analysis/pose-geometry.js";

test("jointAngle returns a right angle for orthogonal points", () => {
  assert.equal(jointAngle({x:0,y:0},{x:0,y:1},{x:1,y:1}), 90);
});

test("jointAngle rejects low-visibility and degenerate points", () => {
  assert.equal(jointAngle({x:0,y:0,visibility:0.1},{x:0,y:1},{x:1,y:1}), null);
  assert.equal(jointAngle({x:0.5,y:0.5},{x:0.5,y:0.5},{x:1,y:1}), null);
});

test("getPoseAngles handles missing pose data without inventing values", () => {
  const result = getPoseAngles([]);
  assert.deepEqual(Object.values(result), [null,null,null,null,null,null]);
});

test("overlay draws only visible, in-frame connections", () => {
  const calls = [];
  const ctx = {
    canvas:{width:100,height:100},
    save(){}, restore(){}, beginPath(){}, moveTo(){}, lineTo(){calls.push("line");},
    stroke(){}, arc(){}, fill(){}
  };
  const points = Array.from({length:33}, () => ({x:0.5,y:0.5,visibility:1}));
  points[1] = {x:2,y:2,visibility:1};
  const count = drawPoseOverlay(ctx, points);
  assert.ok(count < POSE_CONNECTIONS.length);
  assert.equal(calls.length, count);
});

test("overlay is safe when context or landmarks are unavailable", () => {
  assert.equal(drawPoseOverlay(null, []), 0);
  assert.equal(drawPoseOverlay({}, null), 0);
});
