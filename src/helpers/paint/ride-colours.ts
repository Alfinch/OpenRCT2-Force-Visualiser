import { ForceColours } from "../../models";
import { getRideTrackElements } from "../track";
import { colourIds } from "./colour-ids";

/**
 * The colours of a ride at some point in time, so they can be restored later
 */
export interface RideColours {
  colourSchemes: TrackColour[];
  elementColourSchemes: { [elementKey: string]: number | null };
}

/**
 * Get the ride colour schemes used to show each force level, with the first being used for unvisited track
 */
export function getForceColourSchemes(colours: ForceColours): TrackColour[] {
  const supports = colours.hideSupports ? colourIds.invisible : colourIds.grey;

  return [
    colourIds.grey,
    colours.low,
    colours.moderate,
    colours.excessive,
  ].map((colour) => ({ main: colour, additional: colour, supports }));
}

/**
 * Replace the colours of a ride.
 *
 * This writes to the ride directly, as game actions are queued when executed from a window or timer. The colours would
 * then not have changed yet when the game is saved, or when they are next read.
 * @param ride The ride to recolour
 * @param colours The new colours
 * @param defaultElementColourScheme The colour scheme for track which isn't included, or its current one if omitted
 * @returns The previous colours of the ride
 */
export function replaceRideColours(
  ride: Ride,
  { colourSchemes, elementColourSchemes }: RideColours,
  defaultElementColourScheme?: number
): RideColours {
  const previous: RideColours = {
    colourSchemes: ride.colourSchemes,
    elementColourSchemes: {},
  };

  // This doesn't redraw the ride, but setting the colour scheme of each element does
  ride.colourSchemes = colourSchemes;

  getRideTrackElements(ride).forEach(({ key, element }) => {
    previous.elementColourSchemes[key] = element.colourScheme;
    element.colourScheme =
      elementColourSchemes[key] ??
      defaultElementColourScheme ??
      element.colourScheme;
  });

  return previous;
}
