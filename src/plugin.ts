import { OpenWindow } from "openrct2-flexui";
import { onNextTick } from "./helpers/misc";
import { openMainWindow } from "./main-window";
import { VisualisationSettings } from "./models";
import { openVisualiseWindow } from "./visualise-window";

registerPlugin({
  name: "Force visualiser",
  version: "1.2.4",
  authors: ["Alfie Woodland"],
  type: "local",
  licence: "MIT",
  targetApiVersion: 132,
  minApiVersion: 111,
  main: main,
});

/**
 * Only one window is open at a time, as visualising a ride twice would lose its original colours
 */
let currentWindow: OpenWindow | undefined;

function main() {
  ui.registerMenuItem("Force visualiser", () => {
    if (currentWindow?.isOpen()) {
      currentWindow.focus();
    } else if (network.mode !== "none") {
      ui.showError("Force visualiser", "Not available in multiplayer");
    } else {
      showMainWindow();
    }
  });
}

function showMainWindow(settings?: VisualisationSettings) {
  currentWindow = openMainWindow(settings, (newSettings) => {
    currentWindow?.close();
    onNextTick(() => showVisualiseWindow(newSettings));
  });
}

function showVisualiseWindow(settings: VisualisationSettings) {
  currentWindow = openVisualiseWindow(settings, () =>
    onNextTick(() => showMainWindow(settings))
  );
}
