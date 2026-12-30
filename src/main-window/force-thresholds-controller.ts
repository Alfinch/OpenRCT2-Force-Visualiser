import { Store, compute } from "openrct2-flexui";
import { ForceThresholds } from "../models";
import { ForceThresholdController } from "./force-threshold-controller";

const SAVED_FORCE_THRESHOLDS_KEY = "forceVisualiser.forceThresholds";

/**
 * Based on where forces start to matter in OpenRCT2's source code (RideRatings.cpp and Vehicle.TrackMotion.cpp):
 * - Lateral: above 1.5G adds no more excitement and can derail cars without upstop wheels, above 2.8G is penalised
 * - Negative vertical: -0.8G can derail cars without upstop wheels, beyond -2.5G adds no more excitement
 * - Positive vertical: has no cut-off points, so these are a matter of judgement
 */
const defaultValues: Readonly<ForceThresholds> = {
  moderate: {
    lateral: 150,
    positiveVertical: 250,
    negativeVertical: -80,
  },
  excessive: {
    lateral: 280,
    positiveVertical: 500,
    negativeVertical: -250,
  },
};

export class ForceThresholdsController implements IDisposable {
  moderate: ForceThresholdController;
  excessive: ForceThresholdController;

  private forceThresholds: Store<ForceThresholds>;
  private unsubscribe: () => void;

  constructor(initialValues?: Partial<ForceThresholds>) {
    // Initial values override saved values, and saved values override defaults
    const savedValues = context.sharedStorage.get<Partial<ForceThresholds>>(
      SAVED_FORCE_THRESHOLDS_KEY
    );

    // Create child models
    this.moderate = new ForceThresholdController({
      ...defaultValues.moderate,
      ...savedValues?.moderate,
      ...initialValues?.moderate,
    });
    this.excessive = new ForceThresholdController({
      ...defaultValues.excessive,
      ...savedValues?.excessive,
      ...initialValues?.excessive,
    });

    // Create a computed store that combines the individual stores
    this.forceThresholds = compute(
      this.moderate.forceThreshold,
      this.excessive.forceThreshold,
      (moderate, excessive) => {
        return { moderate, excessive };
      }
    );

    // Save the force thresholds to shared storage whenever they change
    this.unsubscribe = this.forceThresholds.subscribe((forceThresholds) => {
      context.sharedStorage.set(SAVED_FORCE_THRESHOLDS_KEY, forceThresholds);
    });
  }

  getModel(): ForceThresholds {
    return this.forceThresholds.get();
  }

  reset(): void {
    this.moderate.set(defaultValues.moderate);
    this.excessive.set(defaultValues.excessive);
  }

  dispose(): void {
    this.unsubscribe();
  }
}
