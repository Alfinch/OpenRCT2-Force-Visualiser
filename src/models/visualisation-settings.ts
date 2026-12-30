import { ForceColours } from "./force-colours";
import { ForceThresholds } from "./force-thresholds";
import { VisualisationMode } from "./visualisation-mode";

export interface VisualisationSettings {
  selectedRide: Ride;
  visualisationMode: VisualisationMode;
  dotSpacing: number;
  colours: ForceColours;
  thresholds: ForceThresholds;
}
