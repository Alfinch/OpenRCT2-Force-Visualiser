/**
 * Set the colour scheme of a whole track piece
 * @param location The location of the track piece, as given by a car which is on it
 * @param colourScheme The index of the ride colour scheme to use
 */
export function paintTrackPiece(
  location: CarTrackLocation,
  colourScheme: number
) {
  const args: RideSetColourSchemeArgs = { ...location, colourScheme };

  // Query first, as executing an invalid action shows an error to the player. This happens if the track piece was
  // removed, or if the car has left the track (e.g. boat hire).
  context.queryAction("ridesetcolourscheme", args, (result) => {
    if (!result.error) {
      context.executeAction("ridesetcolourscheme", args);
    }
  });
}
