import {
  button,
  checkbox,
  compute,
  horizontal,
  label,
  OpenWindow,
  store,
  twoway,
  viewport,
  window,
} from "openrct2-flexui";
import { lowercaseFirstLetter, onNextTick } from "../helpers/misc";
import { VisualisationSettings } from "../models";
import { visualiseForces } from "../visualiser";

export function openVisualiseWindow(
  settings: VisualisationSettings,
  onClose: () => void
): OpenWindow {
  const ride = settings.selectedRide;
  const { maxCarsInTrain, zeroCars } = ride.object;
  const vehicleString = maxCarsInTrain - zeroCars > 1 ? "train" : "car";
  const modeString = lowercaseFirstLetter(settings.visualisationMode);

  const showViewport = store(true);
  const trains = store(getTrains(ride));
  const selectedIndex = store(0);

  const selectedTrain = compute(
    trains,
    selectedIndex,
    (ids, index) => ids[index]
  );
  const description = compute(trains, selectedIndex, (ids, index) =>
    ids.length > 0
      ? `Visualising ${modeString} for ${vehicleString} ${index + 1}`
      : `No ${vehicleString}s are running`
  );
  const viewportVisibility = compute(showViewport, (show) =>
    show ? "visible" : "none"
  );
  const buttonVisibility = compute(showViewport, trains, (show, ids) =>
    show && ids.length > 1 ? "visible" : "none"
  );

  function selectTrain(offset: number) {
    const count = trains.get().length;
    selectedIndex.set((selectedIndex.get() + offset + count) % count);
  }

  /**
   * Trains are replaced when the ride is closed and reopened
   */
  function refreshTrains() {
    const newTrains = getTrains(ride);
    if (newTrains.join() !== trains.get().join()) {
      if (selectedIndex.get() >= newTrains.length) {
        selectedIndex.set(0);
      }
      trains.set(newTrains);
    }
  }

  const visualisation = visualiseForces(settings);

  const demolishHook = context.subscribe("action.execute", (e) => {
    const args = e.args as RideDemolishArgs;
    if (
      e.action === "ridedemolish" &&
      args.ride === ride.id &&
      args.modifyType === 0
    ) {
      // Closing the window disposes of this hook, which isn't safe to do from inside its own callback
      onNextTick(() => visualiseWindow.close());
    }
  });

  const visualiseWindow = window({
    title: "Force visualiser",
    width: 280,
    height: "auto",
    content: [
      label({ text: ride.name }),
      label({ text: description }),
      checkbox({
        text: "Show viewport",
        isChecked: twoway(showViewport),
      }),
      viewport({
        target: selectedTrain,
        visibility: viewportVisibility,
        height: 210,
      }),
      horizontal([
        button({
          text: `Previous ${vehicleString}`,
          height: 21,
          visibility: buttonVisibility,
          onClick: () => selectTrain(-1),
        }),
        button({
          text: `Next ${vehicleString}`,
          height: 21,
          visibility: buttonVisibility,
          onClick: () => selectTrain(1),
        }),
      ]),
    ],
    onUpdate: () => {
      refreshTrains();
      visualisation.update();
    },
    onClose: () => {
      demolishHook?.dispose();
      visualisation.dispose();
      onClose();
    },
  }).open();

  return visualiseWindow;
}

/**
 * Get the front car IDs of all trains on the ride. A closed ride can still list trains which no longer exist.
 */
function getTrains(ride: Ride): number[] {
  return ride.vehicles.filter((id) => map.getEntity(id) != null);
}
