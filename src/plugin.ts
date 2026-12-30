import { OpenWindow } from "openrct2-flexui";
import { openMainWindow } from "./main-window/open-main-window";
import { onNextTick } from "./helpers/misc";
import { openVisualiseWindow } from "./visualise-window";
import { VisualisationSettings } from "./models";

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

function main() {
  ui.registerMenuItem("Force visualiser", () => {
    openMainWindow(null, onMainWindowClose, onVisualise);
  });
}

function onMainWindowClose(
  _mainWindow: OpenWindow,
  _setttings: VisualisationSettings
) {
  // Do nothing
}

function onVisualise(
  mainWindow: OpenWindow,
  settings: VisualisationSettings
) {
  mainWindow.close();
  onNextTick(() => openVisualiseWindow(settings, onVisualiseWindowClose));
}

function onVisualiseWindowClose(settings: VisualisationSettings) {
  onNextTick(() => openMainWindow(settings, onMainWindowClose, onVisualise));
}
