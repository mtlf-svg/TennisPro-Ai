/**
 * Geometry and canvas overlay helpers for MediaPipe's 33-point pose output.
 * Coordinates are normalized image coordinates. Angles are 2D image-plane
 * measurements and must not be presented as validated coaching scores.
 */
export const POSE_CONNECTIONS = Object.freeze([
  [0,1],[1,2],[2,3],[3,7],[0,4],[4,5],[5,6],[6,8],
  [9,10],[11,12],[11,13],[13,15],[15,17],[15,19],[15,21],
  [17,19],[12,14],[14,16],[16,18],[16,20],[16,22],[18,20],
  [11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28],
  [27,29],[28,30],[29,31],[30,32],[27,31],[28,32]
]);

const pointIsUsable = (p, minVisibility) =>
  p && Number.isFinite(p.x) && Number.isFinite(p.y) &&
  (p.visibility == null || p.visibility >= minVisibility) &&
  p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

export function jointAngle(a, vertex, c, minVisibility = 0.5) {
  if (![a, vertex, c].every(p => pointIsUsable(p, minVisibility))) return null;
  const ax = a.x - vertex.x, ay = a.y - vertex.y;
  const cx = c.x - vertex.x, cy = c.y - vertex.y;
  const denominator = Math.hypot(ax, ay) * Math.hypot(cx, cy);
  if (!Number.isFinite(denominator) || denominator < 1e-8) return null;
  const cosine = Math.max(-1, Math.min(1, (ax * cx + ay * cy) / denominator));
  return Math.round(Math.acos(cosine) * 180 / Math.PI * 10) / 10;
}

export function getPoseAngles(landmarks, minVisibility = 0.5) {
  if (!Array.isArray(landmarks) || landmarks.length < 33) {
    return { leftElbow: null, rightElbow: null, leftKnee: null, rightKnee: null, leftHip: null, rightHip: null };
  }
  return {
    leftElbow: jointAngle(landmarks[11], landmarks[13], landmarks[15], minVisibility),
    rightElbow: jointAngle(landmarks[12], landmarks[14], landmarks[16], minVisibility),
    leftKnee: jointAngle(landmarks[23], landmarks[25], landmarks[27], minVisibility),
    rightKnee: jointAngle(landmarks[24], landmarks[26], landmarks[28], minVisibility),
    leftHip: jointAngle(landmarks[11], landmarks[23], landmarks[25], minVisibility),
    rightHip: jointAngle(landmarks[12], landmarks[24], landmarks[26], minVisibility)
  };
}

export function drawPoseOverlay(ctx, landmarks, options = {}) {
  if (!ctx || !Array.isArray(landmarks)) return 0;
  const { width, height } = ctx.canvas;
  const minVisibility = options.minVisibility ?? 0.5;
  const lineWidth = options.lineWidth ?? Math.max(2, Math.min(width, height) * 0.004);
  let drawn = 0;
  ctx.save();
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.strokeStyle = options.boneColor ?? "#35d7c2";
  ctx.fillStyle = options.jointColor ?? "#ffffff";
  for (const [from, to] of POSE_CONNECTIONS) {
    const a = landmarks[from], b = landmarks[to];
    if (!pointIsUsable(a, minVisibility) || !pointIsUsable(b, minVisibility)) continue;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * height);
    ctx.lineTo(b.x * width, b.y * height);
    ctx.stroke();
    drawn++;
  }
  for (const p of landmarks) {
    if (!pointIsUsable(p, minVisibility)) continue;
    ctx.beginPath();
    ctx.arc(p.x * width, p.y * height, Math.max(2, lineWidth * 1.35), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return drawn;
}
