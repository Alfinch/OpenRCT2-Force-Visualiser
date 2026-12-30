import { WritableStore, Store, store, compute } from "openrct2-flexui";
import { ForceColours } from "../models";
import { colourIds } from "../helpers/colour-ids";

const SAVED_FORCE_COLOURS_KEY = "forceVisualiser.forceColours";

const defaultValues: Readonly<ForceColours> = {
  low: colourIds.brightGreen,
  moderate: colourIds.yellow,
  excessive: colourIds.brightRed,
  greyTrack: true,
};

export class ForceColoursController implements IDisposable {
  low: WritableStore<number>;
  moderate: WritableStore<number>;
  excessive: WritableStore<number>;
  greyTrack: WritableStore<boolean>;

  private forceColours: Store<ForceColours>;
  private unsubscribe: () => void;

  constructor() {
    // Saved values override defaults
    const forceColours: ForceColours = {
      ...defaultValues,
      ...context.sharedStorage.get<Partial<ForceColours>>(
        SAVED_FORCE_COLOURS_KEY
      ),
    };

    // Create stores for the model
    this.low = store<number>(forceColours.low);
    this.moderate = store<number>(forceColours.moderate);
    this.excessive = store<number>(forceColours.excessive);
    this.greyTrack = store<boolean>(forceColours.greyTrack);

    // Create a computed store that combines the individual stores
    this.forceColours = compute(
      this.low,
      this.moderate,
      this.excessive,
      this.greyTrack,
      (low, moderate, excessive, greyTrack) => {
        return { low, moderate, excessive, greyTrack };
      }
    );

    // Save the force colours to shared storage whenever they change
    this.unsubscribe = this.forceColours.subscribe((forceColours) => {
      context.sharedStorage.set(SAVED_FORCE_COLOURS_KEY, forceColours);
    });
  }

  getModel(): ForceColours {
    return this.forceColours.get();
  }

  reset(): void {
    this.low.set(defaultValues.low);
    this.moderate.set(defaultValues.moderate);
    this.excessive.set(defaultValues.excessive);
    this.greyTrack.set(defaultValues.greyTrack);
  }

  dispose(): void {
    this.unsubscribe();
  }
}
