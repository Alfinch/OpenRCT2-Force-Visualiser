export interface RideTrackElement {
  /** Identifies the element for as long as the track isn't rebuilt */
  key: string;
  element: TrackElement;
}

/**
 * Get all track elements for a given tracked ride. This searches the whole map, so avoid calling it often.
 *
 * Don't hold on to the returned elements, as they are invalidated when the map changes.
 * @param ride The ride to get the track elements for
 * @returns The track elements for the ride
 */
export function getRideTrackElements(ride: Ride): RideTrackElement[] {
  const elements: RideTrackElement[] = [];
  const rideId = ride.id;
  const { x: width, y: height } = map.size;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = map.getTile(x, y);
      const numElements = tile.numElements;

      for (let i = 0; i < numElements; i++) {
        const element = tile.getElement(i);
        if (element.type === "track" && element.ride === rideId) {
          elements.push({ key: getElementKey(x, y, element), element });
        }
      }
    }
  }

  return elements;
}

/**
 * Coordinates alone aren't unique, as diagonal track pieces can share a tile at the same height
 */
function getElementKey(x: number, y: number, element: TrackElement): string {
  return [
    x,
    y,
    element.baseZ,
    element.direction,
    element.trackType,
    element.sequence,
  ].join();
}
