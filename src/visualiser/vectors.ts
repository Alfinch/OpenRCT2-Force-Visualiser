export function add(a: CoordsXYZ, b: CoordsXYZ): CoordsXYZ {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

export function scale({ x, y, z }: CoordsXYZ, factor: number): CoordsXYZ {
  return { x: x * factor, y: y * factor, z: z * factor };
}

export function dot(a: CoordsXYZ, b: CoordsXYZ): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function cross(a: CoordsXYZ, b: CoordsXYZ): CoordsXYZ {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

/**
 * @returns A vector of length 1 in the same direction, or null if it has no length
 */
export function normalise({ x, y, z }: CoordsXYZ): CoordsXYZ | null {
  const length = Math.hypot(x, y, z);
  return length > 0 ? { x: x / length, y: y / length, z: z / length } : null;
}
