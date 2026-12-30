import { onNextTick } from "../helpers/misc";
import {
  getForceColourSchemes,
  paintTrackPiece,
  replaceRideColours,
} from "../helpers/paint";
import { VisualisationSettings } from "../models";
import { ForceLevel } from "./force-level";
import { getForceLevel } from "./get-force-level";

/**
 * Colour the track of a ride by the highest forces experienced by the front car of each train
 * @returns A disposable which stops the visualisation and restores the original colours of the ride
 */
export function visualiseForces(settings: VisualisationSettings): IDisposable {
  const { selectedRide: ride, thresholds, visualisationMode } = settings;
  const forceLevels: { [trackPieceKey: string]: ForceLevel } = {};

  // The colours which aren't currently shown: the original colours while visualising, and the visualisation while
  // the original colours are temporarily restored
  let hiddenColours = replaceRideColours(
    ride,
    {
      colourSchemes: getForceColourSchemes(settings.colours),
      elementColourSchemes: {},
    },
    0
  );
  let visualising = true;

  function setVisualising(value: boolean) {
    // The ride may have been demolished
    if (visualising !== value && map.getRide(ride.id) != null) {
      hiddenColours = replaceRideColours(ride, hiddenColours);
      visualising = value;
    }
  }

  function updateTrain(carId: number) {
    const car = map.getEntity(carId) as Car | null;
    const location = car?.trackLocation;
    if (car == null || location == null) {
      return;
    }

    const forceLevel = getForceLevel(
      car.gForces,
      thresholds,
      visualisationMode
    );
    const { x, y, z, direction, trackType } = location;
    const key = [x, y, z, direction, trackType].join();

    if (forceLevel > (forceLevels[key] ?? 0)) {
      forceLevels[key] = forceLevel;
      paintTrackPiece(location, forceLevel);
    }
  }

  const tickHook = context.subscribe("interval.tick", () => {
    if (visualising) {
      // Trains are replaced when the ride is closed and reopened, so look them up every time
      ride.vehicles.forEach(updateTrain);
    }
  });

  // Make sure the visualisation never ends up in a saved game
  let disposed = false;
  const saveHook = context.subscribe("map.save", () => {
    setVisualising(false);
    onNextTick(() => {
      if (!disposed) {
        setVisualising(true);
      }
    });
  });

  return {
    dispose() {
      disposed = true;
      tickHook?.dispose();
      saveHook?.dispose();
      setVisualising(false);
    },
  };
}
