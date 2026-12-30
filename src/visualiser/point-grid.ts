/**
 * Finds nearby points without having to check all of them
 */
export class PointGrid<T extends CoordsXYZ> {
  private readonly cells = new Map<number, T[]>();

  /**
   * @param radius The distance within which points are considered nearby
   */
  constructor(private readonly radius: number) {}

  add(point: T): void {
    const key = getKey(
      this.toCell(point.x),
      this.toCell(point.y),
      this.toCell(point.z)
    );
    const cell = this.cells.get(key);
    if (cell) {
      cell.push(point);
    } else {
      this.cells.set(key, [point]);
    }
  }

  findNearest(position: CoordsXYZ): T | null {
    const cellX = this.toCell(position.x);
    const cellY = this.toCell(position.y);
    const cellZ = this.toCell(position.z);
    let nearest: T | null = null;
    let nearestDistance = this.radius;

    // Cells are as large as the radius, so nearby points are always in the same or an adjacent cell
    for (let x = cellX - 1; x <= cellX + 1; x++) {
      for (let y = cellY - 1; y <= cellY + 1; y++) {
        // Keys of cells above each other are consecutive
        const key = getKey(x, y, cellZ);
        for (let k = key - 1; k <= key + 1; k++) {
          const cell = this.cells.get(k);
          if (cell) {
            for (const point of cell) {
              const distance = getDistance(point, position);
              if (distance < nearestDistance) {
                nearest = point;
                nearestDistance = distance;
              }
            }
          }
        }
      }
    }

    return nearest;
  }

  private toCell(value: number): number {
    // Leave room for the cells before the first one
    return Math.floor(value / this.radius) + 1;
  }
}

function getKey(cellX: number, cellY: number, cellZ: number): number {
  return (cellX * 0x10000 + cellY) * 0x1000 + cellZ;
}

export function getDistance(a: CoordsXYZ, b: CoordsXYZ): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
