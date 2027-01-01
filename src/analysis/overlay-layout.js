/**
 * Computes the visible video rectangle when an intrinsic video is contained
 * inside a CSS box (object-fit: contain). Values are CSS pixels relative to
 * the box. This keeps the pose canvas aligned on portrait and landscape clips.
 */
export function getContainedVideoRect(boxWidth, boxHeight, videoWidth, videoHeight) {
  if (![boxWidth, boxHeight, videoWidth, videoHeight].every(Number.isFinite) ||
      boxWidth <= 0 || boxHeight <= 0 || videoWidth <= 0 || videoHeight <= 0) {
    return null;
  }
  const scale = Math.min(boxWidth / videoWidth, boxHeight / videoHeight);
  const width = videoWidth * scale;
  const height = videoHeight * scale;
  return {
    x: (boxWidth - width) / 2,
    y: (boxHeight - height) / 2,
    width,
    height
  };
}
