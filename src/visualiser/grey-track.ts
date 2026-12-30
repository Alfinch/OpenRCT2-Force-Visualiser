import { colourIds } from "../helpers/colour-ids";

const { grey } = colourIds;

const greyScheme: TrackColour = { main: grey, additional: grey, supports: grey };

/**
 * Turns the track and supports of a ride grey, so the line stands out
 */
export class GreyTrack {
  private originalSchemes: TrackColour[] | null = null;

  constructor(private readonly ride: Ride) {}

  /**
   * @param redraw Whether to show the change immediately, which is slow as it has to search the map for the track
   */
  apply(redraw: boolean): void {
    if (!this.originalSchemes && this.rideExists()) {
      // This writes to the ride directly, as game actions are queued when executed from a window or timer. The colours
      // would then not have changed yet when the game is saved.
      this.originalSchemes = this.ride.colourSchemes;
      this.ride.colourSchemes = this.originalSchemes.map(() => greyScheme);
      if (redraw) {
        this.redraw();
      }
    }
  }

  restore(redraw: boolean): void {
    const originalSchemes = this.originalSchemes;
    this.originalSchemes = null;

    if (originalSchemes && this.rideExists()) {
      // Keep any colours which the player has changed in the meantime
      const restoreColour = (current: number, original: number) =>
        current === grey ? original : current;

      this.ride.colourSchemes = this.ride.colourSchemes.map((current, i) => {
        const original = originalSchemes[i];
        return {
          main: restoreColour(current.main, original.main),
          additional: restoreColour(current.additional, original.additional),
          supports: restoreColour(current.supports, original.supports),
        };
      });
      if (redraw) {
        this.redraw();
      }
    }
  }

  private rideExists(): boolean {
    return map.getRide(this.ride.id) != null;
  }

  private redraw(): void {
    const rideId = this.ride.id;
    const { x: width, y: height } = map.size;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const tile = map.getTile(x, y);
        const numElements = tile.numElements;

        for (let i = 0; i < numElements; i++) {
          const element = tile.getElement(i);
          if (element.type === "track" && element.ride === rideId) {
            // Changing the colours of a ride doesn't redraw it, but writing to an element does
            element.colourScheme = element.colourScheme;
          }
        }
      }
    }
  }
}
