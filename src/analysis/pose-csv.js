/** Export reproducible frame-level pose measurements as UTF-8 CSV. */
const COLUMNS = ["time_seconds","pose_detected","visible_landmark_ratio","left_elbow_deg","right_elbow_deg","left_knee_deg","right_knee_deg","left_hip_deg","right_hip_deg"];

function cell(value) {
  if (value == null || !Number.isFinite(value)) return "";
  return String(Math.round(value * 1000) / 1000);
}
function quote(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

export function poseSamplesToCsv(samples) {
  const rows = [COLUMNS.join(",")];
  for (const sample of samples ?? []) {
    const a = sample.angles ?? {};
    rows.push([
      cell(sample.timeSeconds),
      sample.detected ? "true" : "false",
      cell(sample.visibleRatio),
      cell(a.leftElbow), cell(a.rightElbow),
      cell(a.leftKnee), cell(a.rightKnee),
      cell(a.leftHip), cell(a.rightHip)
    ].join(","));
  }
  return "\uFEFF" + rows.join("\r\n") + "\r\n";
}

export function downloadPoseCsv(samples, filename = "tennispro-pose-analysis.csv") {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error("CSV-Export ist nur im Browser verfügbar.");
  }
  const blob = new Blob([poseSamplesToCsv(samples)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
