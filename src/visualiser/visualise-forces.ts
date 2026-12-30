import { onNextTick } from "../helpers/misc";
import { VisualisationSettings } from "../models";
import { ForceLine } from "./force-line";
import { getForceLevel } from "./get-force-level";
import { GreyTrack } from "./grey-track";
import { TrainPath } from "./train-path";

/** Set for actions which show a preview of a track piece, rather than building it */
const GHOST_FLAG = 1 << 6;

export interface Visualisation extends IDisposable {
  /** Must be called regularly, even if the game is paused */
  update(): void;
}

/**
 * Draw a line along the track of a ride, coloured by the highest forces experienced by the front car of each train
 * @returns The visualisation, which removes the line when disposed
 */
export function visualiseForces(
  settings: VisualisationSettings
): Visualisation {
  const { selectedRide: ride, colours, thresholds, visualisationMode } =
    settings;
  const line = new ForceLine(colours, settings.dotSpacing);
  const trainPath = new TrainPath(ride);
  const greyTrack = colours.greyTrack ? new GreyTrack(ride) : null;
  greyTrack?.apply(true);

  let trainIds = ride.vehicles.join();
  let trackEdited = false;

  function updateTrain(carId: number) {
    const car = map.getEntity(carId) as Car | null;
    if (car?.trackLocation == null) {
      return;
    }

    line.extend(
      carId,
      trainPath.getPosition(car),
      getForceLevel(car.gForces, thresholds, visualisationMode)
    );
  }

  const tickHook = context.subscribe("interval.tick", () => {
    // Trains are replaced when the ride is closed and reopened, so look them up every time
    const trains = ride.vehicles;
    const newTrainIds = trains.join();
    if (newTrainIds !== trainIds) {
      trainIds = newTrainIds;
      if (trackEdited && trains.length > 0) {
        // The old line may not follow the track any more
        trackEdited = false;
        line.clear();
      }
    }

    trains.forEach(updateTrain);
    line.update();
  });

  // Trains can't run while the track is being edited, so keep showing the line until the ride is next tested
  const actionHook = context.subscribe("action.execute", (e) => {
    const { flags } = e.args as GameActionArgs;
    if (
      (e.action === "trackplace" || e.action === "trackremove") &&
      !((flags ?? 0) & GHOST_FLAG)
    ) {
      trackEdited = true;
    }
  });

  // Make sure the visualisation never ends up in a saved game
  let disposed = false;
  const saveHook = context.subscribe("map.save", () => {
    line.setVisible(false);
    greyTrack?.restore(false);
    onNextTick(() => {
      if (!disposed) {
        line.setVisible(true);
        greyTrack?.apply(false);
      }
    });
  });

  return {
    update() {
      line.updateView();
    },
    dispose() {
      disposed = true;
      tickHook?.dispose();
      actionHook?.dispose();
      saveHook?.dispose();
      line.dispose();
      greyTrack?.restore(true);
    },
  };
}
