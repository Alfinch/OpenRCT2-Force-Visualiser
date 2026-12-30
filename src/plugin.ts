import { OpenWindow, store } from "openrct2-flexui";
import { openMainWindow } from "./main-window";
import { VisualisationSettings } from "./models";
import { openVisualiseWindow } from "./visualise-window";

registerPlugin({
  name: "Force visualiser",
  version: "2.0.0",
  authors: ["Alfie Woodland"],
  type: "local",
  licence: "MIT",
  targetApiVersion: 132,
  minApiVersion: 111,
  main: main,
});

let mainWindow: OpenWindow | undefined;

/** The open visualiser windows by ride ID */
const visualiseWindows = new Map<number, OpenWindow>();
const visualisedRideIds = store<number[]>([]);

function main() {
  ui.registerMenuItem("Force visualiser", () => {
    if (mainWindow?.isOpen()) {
      mainWindow.focus();
    } else if (network.mode !== "none") {
      ui.showError("Force visualiser", "Not available in multiplayer");
    } else {
      mainWindow = openMainWindow(visualisedRideIds, startVisualising, () =>
        visualiseWindows.forEach((visualiseWindow) => visualiseWindow.close())
      );
    }
  });
}

function startVisualising(settings: VisualisationSettings) {
  const rideId = settings.selectedRide.id;

  visualiseWindows.set(
    rideId,
    openVisualiseWindow(settings, () => {
      visualiseWindows.delete(rideId);
      updateVisualisedRides();
    })
  );
  updateVisualisedRides();
}

function updateVisualisedRides() {
  visualisedRideIds.set(Array.from(visualiseWindows.keys()));
}
