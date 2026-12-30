import { ForceColours } from "../models";
import { bringToFront } from "./bring-to-front";
import { Dot, HOLD_TICKS } from "./dot";
import { ForceLevel } from "./force-level";
import { getDistance, PointGrid } from "./point-grid";

/**
 * The number of dots for all lines together. OpenRCT2 allows 6400 miscellaneous entities (3200 in older versions), which
 * also include balloons, ducks, jumping fountains, steam, floating money text, and debris and explosions from crashes.
 */
const MAX_DOTS = 5000;

/** Lines with fewer dots than this aren't thinned out, as something else must be using up the entities */
const MIN_DOTS = 500;

/** Trains never move this far in one tick, so they must have been moved elsewhere */
const MAX_TRAIN_MOVEMENT = 64;

const RENEW_INTERVAL = 10000;

/** Set for viewports which use the cutaway view. The value for this in FlexUI is incorrect. */
const CLIP_VIEW_FLAG = 1 << 15;

interface LinePoint extends CoordsXYZ {
  level: ForceLevel;
  dot: Dot | null;
}

interface TrainProgress {
  position: CoordsXYZ;
  /** The distance from the position to where the next point should be */
  untilNextPoint: number;
  /** The highest force level since the previous point, so short peaks between points aren't missed */
  highestLevel: ForceLevel;
}

/** All lines which currently exist, as they share the same limit */
const lines = new Set<ForceLine>();

/**
 * A line of evenly spaced dots which follows the path of the trains, and is drawn in front of everything else
 */
export class ForceLine {
  private readonly colours: Record<ForceLevel, number>;
  private readonly trains = new Map<number, TrainProgress>();
  private points: LinePoint[] = [];
  private grid: PointGrid<LinePoint>;
  private visible = true;
  private ticks = 0;
  private spacing: number;
  private rotation = ui.mainViewport.rotation;
  private cutaway = isCutaway();

  /**
   * @param initialSpacing The distance between dots, which increases if the line gets too long
   */
  constructor(
    { low, moderate, excessive }: ForceColours,
    private readonly initialSpacing: number
  ) {
    this.spacing = initialSpacing;
    this.colours = { 1: low, 2: moderate, 3: excessive };
    this.grid = this.createGrid();
    lines.add(this);
  }

  /**
   * Extend the line to the current position of a train. Must be called every tick.
   */
  extend(trainId: number, position: CoordsXYZ, level: ForceLevel): void {
    const train = this.trains.get(trainId);
    const distance = train ? getDistance(train.position, position) : 0;

    if (!train || distance > MAX_TRAIN_MOVEMENT) {
      const untilNextPoint = this.visit(position, position, level);
      this.trains.set(trainId, {
        position,
        untilNextPoint,
        highestLevel: level,
      });
      return;
    }

    if (level > train.highestLevel) {
      train.highestLevel = level;
    }
    if (distance === 0) {
      return;
    }

    const start = train.position;
    let travelled = train.untilNextPoint;
    while (travelled <= distance) {
      const fraction = travelled / distance;
      const point = {
        x: start.x + (position.x - start.x) * fraction,
        y: start.y + (position.y - start.y) * fraction,
        z: start.z + (position.z - start.z) * fraction,
      };
      travelled += this.visit(point, start, train.highestLevel);
      train.highestLevel = level;
    }

    train.untilNextPoint = travelled - distance;
    train.position = position;
  }

  /**
   * Keep the dots in place. Must be called every tick.
   */
  update(): void {
    this.ticks++;

    // Spread the work evenly across ticks
    for (
      let i = this.ticks % HOLD_TICKS;
      i < this.points.length;
      i += HOLD_TICKS
    ) {
      const point = this.points[i];
      if (point.dot) {
        point.dot.hold();
      } else if (this.visible) {
        // There were too many entities before, but there may be room by now
        this.showPoint(point);
      }
    }

    if (this.ticks % RENEW_INTERVAL === 0) {
      this.points.forEach(({ dot }) => dot?.renew());
    }
  }

  /**
   * Update the line after the player has rotated the view, or turned the cutaway view on or off. All viewports rotate
   * together with the main one.
   */
  updateView(): void {
    const rotation = ui.mainViewport.rotation;
    const cutaway = isCutaway();
    if (this.rotation !== rotation || this.cutaway !== cutaway) {
      this.rotation = rotation;
      this.cutaway = cutaway;
      this.points.forEach((point) => point.dot?.moveTo(this.getDotPosition(point)));
    }
  }

  get length(): number {
    return this.points.length;
  }

  dispose(): void {
    this.setVisible(false);
    lines.delete(this);
  }

  clear(): void {
    this.points.forEach((point) => this.hidePoint(point));
    this.points = [];
    this.trains.clear();
    this.spacing = this.initialSpacing;
    this.grid = this.createGrid();
  }

  /**
   * Show or hide the line. It can still be extended while hidden.
   */
  setVisible(visible: boolean): void {
    if (this.visible === visible) {
      return;
    }

    this.visible = visible;
    this.points.forEach((point) => {
      if (visible) {
        this.showPoint(point);
      } else {
        this.hidePoint(point);
      }
    });
  }

  /**
   * Add a point to the line, or update the existing one if a train has already been here
   * @param from Where the train is coming from
   * @returns The distance to the next point
   */
  private visit(
    position: CoordsXYZ,
    from: CoordsXYZ,
    level: ForceLevel
  ): number {
    const existing = this.grid.findNearest(position);

    if (existing) {
      if (level > existing.level) {
        existing.level = level;
        existing.dot?.setColour(this.colours[level]);
      }

      // Continue from the existing point, so that this train lines up with all of the points after it
      const isAhead =
        getDistance(existing, from) > getDistance(position, from);
      const offset = getDistance(existing, position);
      return this.spacing + (isAhead ? offset : -offset);
    }

    if (getTotalPoints() >= MAX_DOTS) {
      thinOutLongestLine();
    }

    const point: LinePoint = { ...position, level, dot: null };
    this.points.push(point);
    this.grid.add(point);

    if (this.visible) {
      this.showPoint(point);
      if (!point.dot) {
        thinOutLongestLine();
      }
    }

    return this.spacing;
  }

  /**
   * Double the space between points, to make room for more of them
   */
  thinOut(): void {
    const points = this.points;
    this.spacing *= 2;
    this.grid = this.createGrid();
    this.points = points.filter((point) => {
      if (this.grid.findNearest(point)) {
        this.hidePoint(point);
        return false;
      }
      this.grid.add(point);
      return true;
    });

    this.points.forEach((point) => {
      if (point.dot) {
        // The order in which dots are held has changed, so some would otherwise be held too late
        point.dot.renew();
      } else if (this.visible) {
        this.showPoint(point);
      }
    });
  }

  private createGrid(): PointGrid<LinePoint> {
    // More than half of the spacing, so there's always an existing point in range on track which was already visited
    return new PointGrid<LinePoint>(this.spacing * 0.6);
  }

  private showPoint(point: LinePoint): void {
    point.dot = Dot.create(
      this.getDotPosition(point),
      this.colours[point.level]
    );
  }

  private getDotPosition({ x, y, z }: LinePoint): CoordsXYZ {
    const position = {
      x: Math.round(x),
      y: Math.round(y),
      z: Math.round(z),
    };

    // The cutaway view hides dots by their position, so they have to stay at the track for it to hide the right ones
    return this.cutaway ? position : bringToFront(position, this.rotation);
  }

  private hidePoint(point: LinePoint): void {
    point.dot?.remove();
    point.dot = null;
  }
}

function getTotalPoints(): number {
  let total = 0;
  lines.forEach((line) => (total += line.length));
  return total;
}

function thinOutLongestLine(): void {
  let longest: ForceLine | undefined;
  lines.forEach((line) => {
    if (line.length > (longest?.length ?? MIN_DOTS)) {
      longest = line;
    }
  });
  longest?.thinOut();
}

function isCutaway(): boolean {
  return (ui.mainViewport.visibilityFlags & CLIP_VIEW_FLAG) !== 0;
}
