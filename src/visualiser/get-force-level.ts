import { ForceThreshold, ForceThresholds, VisualisationMode } from "../models";
import { ForceLevel } from "./force-level";

export function getForceLevel(
  force: GForces,
  thresholds: ForceThresholds,
  mode: VisualisationMode
): ForceLevel {
  if (exceedsThreshold(force, thresholds.excessive, mode)) {
    return 3;
  }
  if (exceedsThreshold(force, thresholds.moderate, mode)) {
    return 2;
  }
  return 1;
}

function exceedsThreshold(
  { lateralG, verticalG }: GForces,
  threshold: ForceThreshold,
  mode: VisualisationMode
): boolean {
  const exceedsLateral = Math.abs(lateralG) > threshold.lateral;
  const exceedsVertical =
    verticalG > threshold.positiveVertical ||
    verticalG < threshold.negativeVertical;

  return (
    (mode !== VisualisationMode.Vertical && exceedsLateral) ||
    (mode !== VisualisationMode.Lateral && exceedsVertical)
  );
}
