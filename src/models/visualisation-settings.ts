import { ForceColours } from "./force-colours";
import { ForceThresholds } from "./force-thresholds";
import { VisualisationMode } from "./visualisation-mode";

export interface VisualisationSettings {
  selectedRide: Ride;
  visualisationMode: VisualisationMode;
  colours: ForceColours;
  thresholds: ForceThresholds;
}
