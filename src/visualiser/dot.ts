/**
 * The number of ticks a dot stays still for before it needs to be held again
 */
export const HOLD_TICKS = 3;

/**
 * Dots are pieces of debris from a crashed vehicle, as these are the only recolourable entities which can be kept in
 * place. This animation frame is a bright, downwards pointing triangle, as long as both colours of the debris are the same.
 */
const DOT_TYPE: CrashParticleType = "corner";
const DOT_FRAME = 7;

/**
 * Debris falls, but starting with this upwards acceleration keeps its velocity between 0 and 1 units per tick for
 * exactly 3 ticks, so it doesn't move. That's also how long it takes to change to the next animation frame.
 * See VehicleCrashParticle::update in OpenRCT2's Particle.cpp.
 */
const HOLD_ACCELERATION: CoordsXYZ = { x: 0, y: 0, z: 10095 };
const NO_VELOCITY: CoordsXYZ = { x: 0, y: 0, z: 0 };
const MAX_TIME_TO_LIVE = 65535;

/**
 * An entity which stays in place, as long as `hold` is called every 3 ticks
 */
export class Dot {
  private constructor(private readonly entity: CrashedVehicleParticle) {}

  /**
   * @returns The dot, or null if there are too many entities in the park
   */
  static create(position: CoordsXYZ, colour: number): Dot | null {
    const entity = map.createEntity(
      "crashed_vehicle_particle",
      avoidWater(position)
    ) as CrashedVehicleParticle | undefined;
    if (!entity) {
      return null;
    }

    const dot = new Dot(entity);
    entity.launch({
      colours: { body: colour, trim: colour },
      crashParticleType: DOT_TYPE,
    });
    // Launching gives it a random acceleration, animation frame and time to live
    dot.renew();

    return dot;
  }

  hold(): void {
    this.entity.acceleration = HOLD_ACCELERATION;
    this.entity.frame = DOT_FRAME;
  }

  /**
   * Hold the dot, stop it from expiring, and correct the tiny amount of velocity which it gains each time it's held
   */
  renew(): void {
    this.hold();
    this.entity.velocity = NO_VELOCITY;
    this.entity.timeToLive = MAX_TIME_TO_LIVE;
  }

  moveTo(position: CoordsXYZ): void {
    const { x, y, z } = avoidWater(position);
    this.entity.x = x;
    this.entity.y = y;
    this.entity.z = z;
  }

  setColour(colour: number): void {
    this.entity.colours = { body: colour, trim: colour };
  }

  remove(): void {
    // The ID may belong to something else by now, for example if another park was loaded
    if (this.entity.type === "crashed_vehicle_particle") {
      this.entity.remove();
    }
  }
}

/**
 * Debris makes a splash if it's exactly at the height of water, which is always a multiple of 8
 */
function avoidWater({ x, y, z }: CoordsXYZ): CoordsXYZ {
  return { x, y, z: z % 8 === 0 ? z + 1 : z };
}
