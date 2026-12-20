import { Box3, Vector3 } from "three";

export interface WalkBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const DEFAULT_WALK_BOUNDS: WalkBounds = {
  minX: -5.8,
  maxX: 8.2,
  minZ: -4.25,
  maxZ: 6.4,
};

function insideAny(point: Vector3, obstacles: Box3[]): boolean {
  return obstacles.some(
    (box) =>
      point.x >= box.min.x &&
      point.x <= box.max.x &&
      point.z >= box.min.z &&
      point.z <= box.max.z,
  );
}

/**
 * Push a clicked point slightly outside an obstacle if the user clicks right on its margin.
 */
export function projectToWalkable(
  raw: Vector3,
  obstacles: Box3[],
  bounds: WalkBounds = DEFAULT_WALK_BOUNDS,
): Vector3 {
  const clamped = new Vector3(
    Math.min(bounds.maxX, Math.max(bounds.minX, raw.x)),
    0,
    Math.min(bounds.maxZ, Math.max(bounds.minZ, raw.z)),
  );
  if (!insideAny(clamped, obstacles)) return clamped;

  let best = clamped.clone();
  let bestDist = Infinity;
  const margin = 0.08;

  for (const box of obstacles) {
    if (
      clamped.x < box.min.x ||
      clamped.x > box.max.x ||
      clamped.z < box.min.z ||
      clamped.z > box.max.z
    ) {
      continue;
    }
    const candidates = [
      new Vector3(box.min.x - margin, 0, clamped.z),
      new Vector3(box.max.x + margin, 0, clamped.z),
      new Vector3(clamped.x, 0, box.min.z - margin),
      new Vector3(clamped.x, 0, box.max.z + margin),
    ];
    for (const c of candidates) {
      c.x = Math.min(bounds.maxX, Math.max(bounds.minX, c.x));
      c.z = Math.min(bounds.maxZ, Math.max(bounds.minZ, c.z));
      if (!insideAny(c, obstacles)) {
        const d = c.distanceToSquared(clamped);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
    }
  }
  return best;
}

/**
 * 2D visibility-graph pathfinding around rectangular furniture footprints.
 */
export function routeAround(
  start: Vector3,
  destination: Vector3,
  obstacles: Box3[],
  bounds: WalkBounds = DEFAULT_WALK_BOUNDS,
): Vector3[] {
  const from = projectToWalkable(start, obstacles, bounds);
  const target = projectToWalkable(destination, obstacles, bounds);

  if (insideAny(target, obstacles)) return [];

  function visible(a: Vector3, b: Vector3): boolean {
    return obstacles.every((box) => {
      // Allow leaving a box if start is slightly inside due to sitting/standing transition.
      let enter = 0;
      let exit = 1;
      for (const axis of ["x", "z"] as const) {
        const d = b[axis] - a[axis];
        if (Math.abs(d) < 1e-5) {
          if (a[axis] <= box.min[axis] || a[axis] >= box.max[axis]) return true;
          continue;
        }
        const t1 = (box.min[axis] - a[axis]) / d;
        const t2 = (box.max[axis] - a[axis]) / d;
        enter = Math.max(enter, Math.min(t1, t2));
        exit = Math.min(exit, Math.max(t1, t2));
      }
      return enter >= exit;
    });
  }

  if (visible(from, target)) return [target];

  const nodes: Vector3[] = [from, target];
  const pad = 0.08;

  for (const box of obstacles) {
    for (const x of [box.min.x - pad, box.max.x + pad]) {
      for (const z of [box.min.z - pad, box.max.z + pad]) {
        if (
          x >= bounds.minX &&
          x <= bounds.maxX &&
          z >= bounds.minZ &&
          z <= bounds.maxZ
        ) {
          const corner = new Vector3(x, 0, z);
          if (!insideAny(corner, obstacles)) nodes.push(corner);
        }
      }
    }
  }

  const costs = nodes.map(() => Infinity);
  const parent = nodes.map(() => -1);
  const remaining = new Set(nodes.keys());
  costs[0] = 0;

  while (remaining.size > 0) {
    let current = -1;
    for (const i of remaining) {
      if (current < 0 || costs[i] < costs[current]) current = i;
    }
    if (!Number.isFinite(costs[current])) return [];
    if (current === 1) break;
    remaining.delete(current);

    for (const next of remaining) {
      const cost = costs[current] + nodes[current].distanceTo(nodes[next]);
      if (cost < costs[next] && visible(nodes[current], nodes[next])) {
        costs[next] = cost;
        parent[next] = current;
      }
    }
  }

  if (parent[1] < 0) return [];
  const path: Vector3[] = [];
  for (let i = 1; i > 0; i = parent[i]) {
    path.unshift(nodes[i]);
  }
  return path;
}
