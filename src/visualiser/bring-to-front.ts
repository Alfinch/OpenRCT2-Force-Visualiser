/**
 * How far to move towards the camera, along each axis. This is enough to pass in front of anything within 16 tiles, and
 * to bring anything up to 512 units below the ground (32 steps of the land tool) above it.
 */
const DISTANCE = 512;

/** The largest coordinate which entities can have */
const MAX_COORDINATE = 1001 * 32 - 1;

/** The horizontal direction towards the camera for each viewport rotation */
const cameraDirections: CoordsXY[] = [
  { x: 1, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: -1 },
  { x: 1, y: -1 },
];

/**
 * Move a position straight towards the camera. As the game has isometric perspective it stays at the same place on the screen,
 * but it's drawn on top of everything else.
 * @param rotation The rotation of the viewport
 */
export function bringToFront(
  { x, y, z }: CoordsXYZ,
  rotation: number,
): CoordsXYZ {
  const direction = cameraDirections[rotation];
  const distance = Math.min(
    DISTANCE,
    getRoom(x, direction.x),
    getRoom(y, direction.y),
  );

  return {
    x: x + direction.x * distance,
    y: y + direction.y * distance,
    z: z + distance,
  };
}

function getRoom(coordinate: number, direction: number): number {
  return direction > 0 ? MAX_COORDINATE - coordinate : coordinate;
}
