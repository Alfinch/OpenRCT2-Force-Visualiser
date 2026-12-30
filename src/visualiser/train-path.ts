import { add, cross, dot, normalise, scale } from "./vectors";

const UP: CoordsXYZ = { x: 0, y: 0, z: 1 };
const DOWN: CoordsXYZ = { x: 0, y: 0, z: -1 };

/** The height of the line above the track, for trains which run on top of it */
const HEIGHT_ABOVE_TRACK = 4;

/** Trains with their centre further below the track than this are hanging from it */
const MIN_HANGING_DISTANCE = 4;

/** The clockwise roll for each value of `bankRotation`, in steps of 22.5 degrees. See VehicleRoll in OpenRCT2. */
const rollSteps = [0, -1, -2, 1, 2, -3, -4, -5, -6, -7, 3, 4, 5, 6, 7];

/**
 * The values of `spriteType` for loops, which includes upside down, and corkscrews. The corkscrews are in groups of 5:
 * up right, down left, up left, and down right. See VehiclePitch in OpenRCT2.
 */
const FIRST_LOOP_PITCH = 9;
const UPSIDE_DOWN_PITCH = 16;
const FIRST_CORKSCREW_PITCH = 24;
const LAST_CORKSCREW_PITCH = 43;

/** The direction of travel for each track direction */
const trackDirections: CoordsXYZ[] = [
  { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 0, y: -1, z: 0 },
];

interface TrainState {
  position: CoordsXYZ;
  /** The direction from the track to the top of an unbanked car */
  up: CoordsXYZ;
  /** The offset from the track to the centre of the car */
  offset: CoordsXYZ;
}

/**
 * Finds where to draw the line for trains. The position of a car is always on the track, but inverted and suspended
 * trains hang below it.
 */
export class TrainPath {
  private readonly trains = new Map<number, TrainState>();

  constructor(private readonly ride: Ride) {}

  /**
   * Get the position of the line at a car. Must be called every tick.
   */
  getPosition(car: Car): CoordsXYZ {
    const position = { x: car.x, y: car.y, z: car.z };
    const hangingDistance = this.getHangingDistance(car);

    if (hangingDistance <= MIN_HANGING_DISTANCE) {
      return add(position, scale(UP, HEIGHT_ABOVE_TRACK));
    }

    const previous = this.trains.get(car.id!);
    const direction = car.velocity < 0 ? -1 : 1;
    const forwards =
      previous &&
      normalise(
        scale(add(position, scale(previous.position, -1)), direction)
      );

    let up = previous?.up ?? UP;
    let offset = previous?.offset ?? scale(DOWN, hangingDistance);

    if (forwards) {
      up = getUp(car, forwards, up);

      const roll = ((rollSteps[car.bankRotation] ?? 0) * Math.PI) / 8;
      const right = cross(forwards, up);
      const top = add(
        scale(up, Math.cos(roll)),
        scale(right, Math.sin(roll))
      );
      offset = scale(top, -hangingDistance);
    }

    this.trains.set(car.id!, { position, up, offset });
    return add(position, offset);
  }

  /**
   * Get how far the centre of a car is below the track, using its image on level track
   */
  private getHangingDistance(car: Car): number {
    const { baseImageId } = this.ride.object.vehicles[car.vehicleObject];
    const image = ui.imageManager.getImageInfo(baseImageId);
    return image ? image.offset.y + image.height / 2 : 0;
  }
}

/**
 * Get the direction from the track to the top of an unbanked car
 * @param forwards The direction in which the car is facing
 * @param previousUp The result for the previous position of the car
 */
function getUp(
  car: Car,
  forwards: CoordsXYZ,
  previousUp: CoordsXYZ
): CoordsXYZ {
  const pitch = car.spriteType;
  let up = UP;

  if (pitch >= FIRST_CORKSCREW_PITCH && pitch <= LAST_CORKSCREW_PITCH) {
    up = cross(getCorkscrewAxis(car), forwards);
  } else if (pitch === UPSIDE_DOWN_PITCH) {
    up = DOWN;
  } else if (pitch >= FIRST_LOOP_PITCH && pitch < FIRST_CORKSCREW_PITCH) {
    // Keep turning it along with the track
    up = previousUp;
  }

  // Make it perpendicular to the track
  return normalise(add(up, scale(forwards, -dot(up, forwards)))) ?? previousUp;
}

/**
 * A corkscrew turns the car upside down and to the side at once, which is the same as half a turn around the horizontal
 * axis in between the directions where it starts and ends
 */
function getCorkscrewAxis({ spriteType, trackLocation }: Car): CoordsXYZ {
  const group = Math.floor((spriteType - FIRST_CORKSCREW_PITCH) / 5);
  const start = trackDirections[trackLocation.direction];
  const right = cross(start, UP);

  // The signs make the car turn the right way round for each group
  return add(
    scale(start, group < 2 ? 1 : -1),
    scale(right, group % 2 === 0 ? 1 : -1)
  );
}
