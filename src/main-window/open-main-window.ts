import {
  LayoutDirection,
  OpenWindow,
  Store,
  button,
  checkbox,
  colourPicker,
  compute,
  dropdown,
  groupbox,
  horizontal,
  label,
  spinner,
  twoway,
  window,
} from "openrct2-flexui";
import { formatGForce } from "../helpers/misc";
import { visualisationModes, VisualisationSettings } from "../models";
import { MainWindowController } from "./main-window-controller";

export function openMainWindow(
  visualisedRideIds: Store<number[]>,
  onVisualise: (settings: VisualisationSettings) => void,
  onStopAll: () => void
): OpenWindow {
  const controller = new MainWindowController(visualisedRideIds);

  return window({
    title: "Force visualiser",
    width: 280,
    height: "auto",
    content: [
      label({
        text: "Select a tracked ride",
      }),
      dropdown({
        items: controller.trackedRideNames,
        selectedIndex: twoway(controller.selectedRideIndex),
      }),
      dropdown({
        items: visualisationModes,
        selectedIndex: twoway(controller.visualisationModeIndex),
      }),
      groupbox({
        text: "Appearance",
        direction: LayoutDirection.Vertical,
        content: [
          horizontal([
            colourPicker({
              colour: twoway(controller.colours.low),
            }),
            label({ text: "Low" }),
            colourPicker({
              colour: twoway(controller.colours.moderate),
            }),
            label({ text: "Moderate" }),
            colourPicker({
              colour: twoway(controller.colours.excessive),
            }),
            label({ text: "Excessive" }),
          ]),
          horizontal([
            label({ text: "Dot spacing" }),
            spinner({
              value: twoway(controller.dotSpacing),
              // From almost touching to three quarters of a tile
              minimum: 6,
              maximum: 24,
              step: 2,
            }),
          ]),
          checkbox({
            text: "Grey out track",
            isChecked: twoway(controller.colours.greyTrack),
          }),
        ],
      }),
      groupbox({
        text: "Moderate force thresholds",
        content: [
          horizontal([
            label({
              text: "+/- Lateral",
              disabled: controller.disableLaterals,
            }),
            label({
              text: "+ Vertical",
              disabled: controller.disableVerticals,
            }),
            label({
              text: "- Vertical",
              disabled: controller.disableVerticals,
            }),
          ]),
          horizontal([
            spinner({
              value: twoway(controller.thresholds.moderate.lateral),
              step: 10,
              minimum: 0,
              maximum: 1000,
              format: formatGForce,
              disabled: controller.disableLaterals,
            }),
            spinner({
              value: twoway(controller.thresholds.moderate.positiveVertical),
              step: 10,
              minimum: 0,
              maximum: 1000,
              format: formatGForce,
              disabled: controller.disableVerticals,
            }),
            spinner({
              value: twoway(controller.thresholds.moderate.negativeVertical),
              step: 10,
              minimum: -1000,
              maximum: 0,
              format: formatGForce,
              disabled: controller.disableVerticals,
            }),
          ]),
        ],
      }),
      groupbox({
        text: "Excessive force thresholds",
        content: [
          horizontal([
            label({
              text: "+/- Lateral",
              disabled: controller.disableLaterals,
            }),
            label({
              text: "+ Vertical",
              disabled: controller.disableVerticals,
            }),
            label({
              text: "- Vertical",
              disabled: controller.disableVerticals,
            }),
          ]),
          horizontal([
            spinner({
              value: twoway(controller.thresholds.excessive.lateral),
              step: 10,
              minimum: 0,
              maximum: 1000,
              format: formatGForce,
              disabled: controller.disableLaterals,
            }),
            spinner({
              value: twoway(controller.thresholds.excessive.positiveVertical),
              step: 10,
              minimum: 0,
              maximum: 1000,
              format: formatGForce,
              disabled: controller.disableVerticals,
            }),
            spinner({
              value: twoway(controller.thresholds.excessive.negativeVertical),
              step: 10,
              minimum: -1000,
              maximum: 0,
              format: formatGForce,
              disabled: controller.disableVerticals,
            }),
          ]),
        ],
      }),
      button({
        text: "Visualise forces",
        height: 42,
        onClick: () => onVisualise(controller.getModel()),
        disabled: compute(
          controller.selectedRideIndex,
          (selectedRide) => selectedRide === -1
        ),
      }),
      button({
        text: "Stop all",
        height: 21,
        onClick: onStopAll,
        disabled: compute(visualisedRideIds, (ids) => ids.length === 0),
      }),
      button({
        text: "Reset to defaults",
        height: 21,
        onClick: () => controller.reset(),
      }),
    ],
    onClose: () => controller.dispose(),
  }).open();
}
