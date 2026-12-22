import { ArrowPath, CollisionCheckResult, Direction, GridPoint } from '../types/game';

export function getDirectionVector(direction: Direction): GridPoint {
  switch (direction) {
    case 'UP':
      return { x: 0, y: -1 };
    case 'DOWN':
      return { x: 0, y: 1 };
    case 'LEFT':
      return { x: -1, y: 0 };
    case 'RIGHT':
      return { x: 1, y: 0 };
  }
}

export function inferDirection(points: GridPoint[]): Direction {
  if (points.length < 2) {
    return 'RIGHT';
  }
  const prev = points[points.length - 2];
  const tip = points[points.length - 1];
  const dx = tip.x - prev.x;
  const dy = tip.y - prev.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'RIGHT' : 'LEFT';
  }
  return dy >= 0 ? 'DOWN' : 'UP';
}

export function hasSelfBlocking(points: GridPoint[], direction: Direction, width: number, height: number): boolean {
  if (points.length < 2) return false;
  const tip = points[points.length - 1];
  const vec = getDirectionVector(direction);
  const bodySet = new Set<number>();
  for (let i = 0; i < points.length - 1; i++) {
    bodySet.add(points[i].y * width + points[i].x);
  }
  let cx = tip.x + vec.x;
  let cy = tip.y + vec.y;
  while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
    if (bodySet.has(cy * width + cx)) {
      return true;
    }
    cx += vec.x;
    cy += vec.y;
  }
  return false;
}

export function buildOccupancyGrid(arrows: ArrowPath[], width: number, height: number): Int32Array {
  const grid = new Int32Array(width * height);
  grid.fill(-1);
  for (let i = 0; i < arrows.length; i++) {
    const arrow = arrows[i];
    if (arrow.removed) continue;
    for (let j = 0; j < arrow.points.length; j++) {
      const p = arrow.points[j];
      if (p.x >= 0 && p.x < width && p.y >= 0 && p.y < height) {
        grid[p.y * width + p.x] = arrow.id;
      }
    }
  }
  return grid;
}

export function checkArrowExit(
  arrow: ArrowPath,
  width: number,
  height: number,
  occupancy: Int32Array
): CollisionCheckResult {
  const tip = arrow.points[arrow.points.length - 1];
  const vec = getDirectionVector(arrow.direction);
  const exitRay: GridPoint[] = [];

  let cx = tip.x + vec.x;
  let cy = tip.y + vec.y;

  while (cx >= 0 && cx < width && cy >= 0 && cy < height) {
    const occupant = occupancy[cy * width + cx];
    if (occupant !== -1 && occupant !== arrow.id) {
      return {
        canExit: false,
        blockerArrowId: occupant,
        collisionPoint: { x: cx, y: cy },
        exitRay,
      };
    }
    exitRay.push({ x: cx, y: cy });
    cx += vec.x;
    cy += vec.y;
  }

  return {
    canExit: true,
    blockerArrowId: null,
    collisionPoint: null,
    exitRay,
  };
}

export interface SolverReport {
  solvable: boolean;
  solutionOrder: number[];
  remainingIds: number[];
  initiallyRemovableCount: number;
  initiallyRemovableIds: number[];
}

/**
 * Independent topological peeling solver.
 * Simulates the real collision engine step-by-step until either every arrow exits
 * or a deadlock is reached.
 */
export function solvePuzzle(arrows: ArrowPath[], width: number, height: number): SolverReport {
  const active = arrows.filter((a) => !a.removed);
  const occupancy = buildOccupancyGrid(active, width, height);
  const byId = new Map<number, ArrowPath>();
  for (const a of active) {
    byId.set(a.id, a);
  }

  const remaining = new Set<number>(active.map((a) => a.id));
  const solutionOrder: number[] = [];

  const initiallyRemovableIds: number[] = [];
  for (const a of active) {
    if (checkArrowExit(a, width, height, occupancy).canExit) {
      initiallyRemovableIds.push(a.id);
    }
  }

  let progressed = true;
  while (progressed && remaining.size > 0) {
    progressed = false;
    const removableThisWave: number[] = [];
    for (const id of remaining) {
      const arrow = byId.get(id)!;
      if (checkArrowExit(arrow, width, height, occupancy).canExit) {
        removableThisWave.push(id);
      }
    }

    if (removableThisWave.length > 0) {
      progressed = true;
      for (const id of removableThisWave) {
        const arrow = byId.get(id)!;
        remaining.delete(id);
        solutionOrder.push(id);
        for (const p of arrow.points) {
          occupancy[p.y * width + p.x] = -1;
        }
      }
    }
  }

  return {
    solvable: remaining.size === 0 && solutionOrder.length === active.length,
    solutionOrder,
    remainingIds: Array.from(remaining),
    initiallyRemovableCount: initiallyRemovableIds.length,
    initiallyRemovableIds,
  };
}

/** Compute total Euclidean distance from point (px, py) to segment (ax, ay)-(bx, by). */
export function pointToSegmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq === 0) {
    return Math.hypot(px - ax, py - ay);
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const projX = ax + t * abx;
  const projY = ay + t * aby;
  return Math.hypot(px - projX, py - projY);
}

export function hitTestArrow(
  pointerX: number,
  pointerY: number,
  arrows: ArrowPath[],
  cellSize: number,
  originX: number,
  originY: number,
  maxDistance: number
): ArrowPath | null {
  let closestArrow: ArrowPath | null = null;
  let closestDist = maxDistance;

  for (let i = 0; i < arrows.length; i++) {
    const arrow = arrows[i];
    if (arrow.removed || arrow.points.length < 2) continue;

    for (let j = 0; j < arrow.points.length - 1; j++) {
      const a = arrow.points[j];
      const b = arrow.points[j + 1];
      const ax = originX + (a.x + 0.5) * cellSize;
      const ay = originY + (a.y + 0.5) * cellSize;
      const bx = originX + (b.x + 0.5) * cellSize;
      const by = originY + (b.y + 0.5) * cellSize;
      const dist = pointToSegmentDistance(pointerX, pointerY, ax, ay, bx, by);
      if (dist < closestDist) {
        closestDist = dist;
        closestArrow = arrow;
      }
    }

    // Extra forgiving check around the arrowhead tip for effortless tapping.
    const tip = arrow.points[arrow.points.length - 1];
    const tx = originX + (tip.x + 0.5) * cellSize;
    const ty = originY + (tip.y + 0.5) * cellSize;
    const tipDist = Math.hypot(pointerX - tx, pointerY - ty);
    if (tipDist < closestDist * 0.92) {
      closestDist = tipDist;
      closestArrow = arrow;
    }
  }

  return closestArrow;
}

/** Check if an arrow has any duplicate points or illegal diagonal jumps. */
export function isValidArrowGeometry(arrow: ArrowPath, width: number, height: number): boolean {
  if (arrow.points.length < 2) return false;
  const seen = new Set<string>();
  for (let i = 0; i < arrow.points.length; i++) {
    const p = arrow.points[i];
    if (p.x < 0 || p.x >= width || p.y < 0 || p.y >= height) return false;
    const k = `${p.x},${p.y}`;
    if (seen.has(k)) return false;
    seen.add(k);
    if (i > 0) {
      const prev = arrow.points[i - 1];
      const manhattan = Math.abs(p.x - prev.x) + Math.abs(p.y - prev.y);
      if (manhattan !== 1) return false;
    }
  }
  return !hasSelfBlocking(arrow.points, arrow.direction, width, height);
}
