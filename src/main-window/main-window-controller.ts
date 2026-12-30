import { Store, WritableStore, compute, store } from "openrct2-flexui";
import {
  VisualisationMode,
  visualisationModes,
  VisualisationSettings,
} from "../models";
import { ForceColoursController } from "./force-colours-controller";
import { ForceThresholdsController } from "./force-thresholds-controller";
import { onNextTick } from "../helpers/misc";
import { isTrackedRide } from "../helpers/track";

const SAVED_DOT_SPACING_KEY = "forceVisualiser.dotSpacing";
const DEFAULT_DOT_SPACING = 10;

/**
 * Actions which change the list of rides
 */
const rideListActions = ["ridecreate", "ridedemolish", "ridesetname"];

export class MainWindowController implements IDisposable {
  trackedRides: WritableStore<Ride[]>;
  trackedRideNames: Store<string[]>;

  selectedRideIndex: WritableStore<number>;
  visualisationModeIndex: WritableStore<number>;
  visualisationMode: Store<VisualisationMode>;
  dotSpacing: WritableStore<number>;
  disableLaterals: Store<boolean>;
  disableVerticals: Store<boolean>;

  colours: ForceColoursController;
  thresholds: ForceThresholdsController;

  private actionHook: IDisposable | null;
  private unsubscribe: () => void;
  private disposed = false;

  /**
   * @param visualisedRideIds The rides which are already being visualised, so can't be selected
   */
  constructor(private readonly visualisedRideIds: Store<number[]>) {
    this.trackedRides = store(this.getAvailableRides());
    this.trackedRideNames = compute(this.trackedRides, (rides) =>
      rides.map((ride) => ride.name)
    );

    this.selectedRideIndex = store(-1);
    this.visualisationModeIndex = store(0);
    this.visualisationMode = compute(
      this.visualisationModeIndex,
      (index) => visualisationModes[index]
    );
    this.dotSpacing = store<number>(
      context.sharedStorage.get(SAVED_DOT_SPACING_KEY, DEFAULT_DOT_SPACING)
    );
    this.dotSpacing.subscribe((dotSpacing) =>
      context.sharedStorage.set(SAVED_DOT_SPACING_KEY, dotSpacing)
    );
    this.disableLaterals = compute(
      this.visualisationMode,
      (visualisationMode) => visualisationMode === VisualisationMode.Vertical
    );
    this.disableVerticals = compute(
      this.visualisationMode,
      (visualisationMode) => visualisationMode === VisualisationMode.Lateral
    );

    this.colours = new ForceColoursController();
    this.thresholds = new ForceThresholdsController();

    this.actionHook = context.subscribe("action.execute", ({ action }) => {
      if (rideListActions.indexOf(action) !== -1) {
        onNextTick(() => this.refreshRides());
      }
    });
    this.unsubscribe = visualisedRideIds.subscribe(() => this.refreshRides());
  }

  private getAvailableRides(): Ride[] {
    const visualisedRideIds = this.visualisedRideIds.get();
    return map.rides.filter(
      (ride) => isTrackedRide(ride) && !visualisedRideIds.includes(ride.id)
    );
  }

  /**
   * Update the list of rides, keeping the same ride selected if it's still available, or otherwise the one after it
   */
  private refreshRides(): void {
    if (this.disposed) {
      return;
    }

    const previousIndex =
      this.trackedRides.get().length > 0 ? this.selectedRideIndex.get() : 0;
    const selectedRideId = this.getSelectedRide()?.id;
    const rides = this.getAvailableRides();
    const index = rides.findIndex((ride) => ride.id === selectedRideId);

    this.trackedRides.set(rides);
    this.selectedRideIndex.set(
      index !== -1 ? index : Math.min(previousIndex, rides.length - 1)
    );
  }

  getSelectedRide(): Ride | null {
    return this.trackedRides.get()[this.selectedRideIndex.get()] ?? null;
  }

  getModel(): VisualisationSettings {
    const selectedRide = this.getSelectedRide();
    if (selectedRide == null) {
      throw new Error("No ride selected");
    }

    return {
      selectedRide,
      visualisationMode: this.visualisationMode.get(),
      dotSpacing: this.dotSpacing.get(),
      colours: this.colours.getModel(),
      thresholds: this.thresholds.getModel(),
    };
  }

  reset(): void {
    this.selectedRideIndex.set(this.trackedRides.get().length > 0 ? 0 : -1);
    this.visualisationModeIndex.set(0);
    this.dotSpacing.set(DEFAULT_DOT_SPACING);
    this.colours.reset();
    this.thresholds.reset();
  }

  dispose(): void {
    this.disposed = true;
    this.actionHook?.dispose();
    this.unsubscribe();
    this.colours.dispose();
    this.thresholds.dispose();
  }
}
