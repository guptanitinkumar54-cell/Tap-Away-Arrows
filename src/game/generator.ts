import {
  ArrowPath,
  BoardShape,
  DifficultyTier,
  GridPoint,
  LevelDefinition,
} from '../types/game';
import {
  buildOccupancyGrid,
  checkArrowExit,
  hasSelfBlocking,
  inferDirection,
  isValidArrowGeometry,
  solvePuzzle,
} from './collision';
import { createSeededRng, hashString, shuffleInPlace } from './prng';
import { buildShapeMask, pointKey, SHAPE_LABELS } from './shapes';

const MOTIVATIONAL_TITLES = [
  'Tap Away Arrows',
  'Find the Free Path',
  'Clear the Board',
  'Think Ahead',
  'Spot the Exit',
  'Unravel the Maze',
  'Pure Focus',
  'Sharp Eyes',
];

const CARDINAL_DIRS: GridPoint[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export const TOTAL_LEVELS = 500;

type ArrowArchetype =
  | 'spiral'
  | 'hook_key'
  | 'u_loop'
  | 's_snake'
  | 'z_step'
  | 'c_hook'
  | 'l_bold'
  | 'j_curl'
  | 'double_hook'
  | 'rail';

interface LevelParams {
  width: number;
  height: number;
  shape: BoardShape;
  difficulty: DifficultyTier;
  scaleFactor: number;
  minArrows: number;
  title: string;
}

export function getDifficultyForLevel(levelNumber: number): DifficultyTier {
  if (levelNumber <= 25) return 'Beginner';
  if (levelNumber <= 75) return 'Easy';
  if (levelNumber <= 150) return 'Normal';
  if (levelNumber <= 250) return 'Advanced';
  if (levelNumber <= 350) return 'Hard';
  if (levelNumber <= 450) return 'Expert';
  return 'Master';
}

const SHAPE_CYCLE_BEGINNER: BoardShape[] = [
  'heart',
  'diamond',
  'pine',
  'triangle',
  'trophy',
  'hexagon',
  'pyramid',
  'octagon',
  'leaf',
  'infinity',
];
const SHAPE_CYCLE_EASY: BoardShape[] = [
  'diamond',
  'heart',
  'pine',
  'leaf',
  'pyramid',
  'trophy',
  'infinity',
  'hexagon',
  'octagon',
  'triangle',
  'path',
  'roadside',
];
const SHAPE_CYCLE_MID: BoardShape[] = [
  'trophy',
  'infinity',
  'heart',
  'pine',
  'leaf',
  'pyramid',
  'diamond',
  'hexagon',
  'octagon',
  'triangle',
  'path',
  'roadside',
  'star',
  'ring',
  'rect',
];
const SHAPE_CYCLE_PRO: BoardShape[] = [
  'heart',
  'leaf',
  'infinity',
  'trophy',
  'pine',
  'pyramid',
  'roadside',
  'path',
  'octagon',
  'hexagon',
  'diamond',
  'star',
  'triangle',
  'ring',
  'cross',
  'rounded',
  'rect',
];

function getLevelParams(levelNumber: number, seed: number): LevelParams {
  const difficulty = getDifficultyForLevel(levelNumber);
  const title = MOTIVATIONAL_TITLES[(levelNumber - 1) % MOTIVATIONAL_TITLES.length];
  let width = 11;
  let height = 11;
  let shape: BoardShape = 'heart';
  let scaleFactor = 1.0;
  let minArrows = 10;

  if (difficulty === 'Beginner') {
    const t = (levelNumber - 1) / 24;
    width = Math.round(10 + t * 2);
    height = Math.round(10 + t * 2);
    shape = SHAPE_CYCLE_BEGINNER[(levelNumber - 1) % SHAPE_CYCLE_BEGINNER.length];
    scaleFactor = 0.9;
    minArrows = 9;
  } else if (difficulty === 'Easy') {
    const t = (levelNumber - 26) / 49;
    width = Math.round(12 + t * 2);
    height = Math.round(12 + t * 2);
    shape = SHAPE_CYCLE_EASY[(levelNumber - 26) % SHAPE_CYCLE_EASY.length];
    scaleFactor = 1.0;
    minArrows = 14;
  } else if (difficulty === 'Normal') {
    const t = (levelNumber - 76) / 74;
    width = Math.round(13 + t * 2);
    height = Math.round(14 + t * 2);
    shape = SHAPE_CYCLE_MID[(levelNumber - 76) % SHAPE_CYCLE_MID.length];
    scaleFactor = 1.05;
    minArrows = 18;
  } else if (difficulty === 'Advanced') {
    const t = (levelNumber - 151) / 99;
    width = Math.round(14 + t * 2);
    height = Math.round(15 + t * 2);
    shape = SHAPE_CYCLE_PRO[(levelNumber - 151) % SHAPE_CYCLE_PRO.length];
    scaleFactor = 1.1;
    minArrows = 22;
  } else if (difficulty === 'Hard') {
    const t = (levelNumber - 251) / 99;
    width = Math.round(15 + t * 2);
    height = Math.round(16 + t * 2);
    shape = SHAPE_CYCLE_PRO[(levelNumber - 251 + 3) % SHAPE_CYCLE_PRO.length];
    scaleFactor = 1.15;
    minArrows = 26;
  } else if (difficulty === 'Expert') {
    const t = (levelNumber - 351) / 99;
    width = Math.round(16 + t * 2);
    height = Math.round(17 + t * 2);
    shape = SHAPE_CYCLE_PRO[(levelNumber + seed) % SHAPE_CYCLE_PRO.length];
    scaleFactor = 1.2;
    minArrows = 30;
  } else {
    const t = (levelNumber - 451) / 49;
    width = Math.round(17 + t * 2);
    height = Math.round(18 + t * 2);
    shape = SHAPE_CYCLE_PRO[(levelNumber + 5) % SHAPE_CYCLE_PRO.length];
    scaleFactor = 1.25;
    minArrows = 34;
  }

  // Keep iconic silhouettes large and well-proportioned so the overall shape reads immediately!
  if (
    shape === 'heart' ||
    shape === 'leaf' ||
    shape === 'star' ||
    shape === 'diamond' ||
    shape === 'ring' ||
    shape === 'pine' ||
    shape === 'trophy' ||
    shape === 'pyramid' ||
    shape === 'triangle' ||
    shape === 'hexagon' ||
    shape === 'octagon' ||
    shape === 'cross'
  ) {
    const side = Math.max(12, Math.max(width, Math.min(height, width + 1)));
    width = side;
    height = side;
  } else if (shape === 'infinity') {
    const w = Math.max(15, width + 1);
    width = w;
    height = Math.max(10, Math.round(w * 0.72));
  }

  return { width, height, shape, difficulty, scaleFactor, minArrows, title };
}

/**
 * Expands a list of orthogonal corner waypoints into unit-step grid points.
 */
function expandWaypoints(waypoints: GridPoint[]): GridPoint[] {
  const out: GridPoint[] = [{ x: waypoints[0].x, y: waypoints[0].y }];
  for (let i = 1; i < waypoints.length; i++) {
    let cx = out[out.length - 1].x;
    let cy = out[out.length - 1].y;
    const tx = waypoints[i].x;
    const ty = waypoints[i].y;
    const sx = Math.sign(tx - cx);
    const sy = Math.sign(ty - cy);
    if (sx !== 0 && sy !== 0) {
      // Unexpected diagonal — invalid waypoint sequence
      return [];
    }
    while (cx !== tx || cy !== ty) {
      cx += sx;
      cy += sy;
      out.push({ x: cx, y: cy });
    }
  }
  return out;
}

/**
 * Transforms local template coordinates with rotation (0..3) and optional mirror.
 */
function transformPoint(p: GridPoint, rot: number, mirrorX: boolean): GridPoint {
  const mx = mirrorX ? -p.x : p.x;
  const my = p.y;
  switch (rot & 3) {
    case 0:
      return { x: mx, y: my };
    case 1:
      return { x: -my, y: mx };
    case 2:
      return { x: -mx, y: -my };
    default:
      return { x: my, y: -mx };
  }
}

/**
 * Generates crisp handcrafted architectural arrow shape templates matching the
 * reference screenshots (spirals, tall U-loops, C-hooks, S-snakes, Z-staircases,
 * bold L-brackets, J-curls, double-hooks, and framing rails).
 */
function buildTemplateWaypoints(
  archetype: ArrowArchetype,
  scaleFactor: number,
  rng: () => number
): GridPoint[] {
  const pick = (min: number, max: number) =>
    min + Math.floor(rng() * (max - min + 1));
  const s = (v: number) => Math.max(1, Math.round(v * (0.85 + Math.min(0.4, scaleFactor * 0.2))));

  switch (archetype) {
    case 'spiral': {
      // Crisp square coil / inward spiral — includes compact 3x3 coils for tight silhouettes
      const compact = rng() < 0.45;
      if (compact) {
        const w = pick(2, 3);
        const h = pick(2, 3);
        return [
          { x: 0, y: 0 },
          { x: w, y: 0 },
          { x: w, y: h },
          { x: 0, y: h },
          { x: 0, y: 1 },
          { x: w - 1, y: 1 },
        ];
      }
      const w = pick(3, s(4));
      const h = pick(3, s(4));
      const innerX = Math.max(1, w - 2);
      const innerY = Math.max(1, h - 2);
      return [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: 0, y: h },
        { x: 0, y: 2 },
        { x: innerX, y: 2 },
        ...(innerY > 2 ? [{ x: innerX, y: innerY }] : []),
      ];
    }

    case 'hook_key': {
      // Crisp 3-turn key / curled bracket (4 clean orthogonal segments)
      const w = pick(2, s(4));
      const h = pick(2, s(4));
      const k = pick(1, Math.max(1, h - 1));
      const returnW = pick(1, w - 1);
      return [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h },
        { x: w - returnW, y: h },
        { x: w - returnW, y: h - k },
      ];
    }

    case 'u_loop': {
      // Tall hairpin U-shape with crisp long parallel arms (classic Tap Away Arrows!)
      const arm1 = pick(2, s(5));
      const gap = pick(1, 2); // 1 creates tight crisp parallel hairpins, 2 gives wide U-cradle
      const arm2 = pick(2, Math.min(arm1 + 1, s(5)));
      return [
        { x: 0, y: 0 },
        { x: 0, y: arm1 },
        { x: gap, y: arm1 },
        { x: gap, y: arm1 - arm2 },
      ];
    }

    case 'c_hook': {
      // Clean 3-side staple / C-bracket (like Screenshots 1, 3, 4!)
      const h = pick(2, s(4));
      const w1 = pick(2, s(3));
      const w2 = pick(1, s(3));
      return [
        { x: w1, y: 0 },
        { x: 0, y: 0 },
        { x: 0, y: h },
        { x: w2, y: h },
      ];
    }

    case 's_snake': {
      // Crisp multi-bend S-ribbon (2 alternating clean bends with distinct straight runs)
      const a = pick(1, s(3));
      const b = pick(1, 2);
      const c = pick(2, s(3));
      const d = pick(1, 2);
      const e = pick(1, s(3));
      return [
        { x: 0, y: 0 },
        { x: a, y: 0 },
        { x: a, y: b },
        { x: a + c, y: b },
        { x: a + c, y: b + d },
        { x: a + c + e, y: b + d },
      ];
    }

    case 'z_step': {
      // Crisp architectural Z-step staircase (like Screenshot 3 middle arrow!)
      const a = pick(2, s(3));
      const rise = pick(1, 2);
      const b = pick(2, s(3));
      return [
        { x: 0, y: 0 },
        { x: a, y: 0 },
        { x: a, y: rise },
        { x: a + b, y: rise },
      ];
    }

    case 'l_bold': {
      // Clean bold asymmetric L-bracket
      const a = pick(2, s(5));
      const b = pick(2, s(4));
      return [
        { x: 0, y: 0 },
        { x: a, y: 0 },
        { x: a, y: b },
      ];
    }

    case 'j_curl': {
      // Straight shaft with crisp tight hooked tip (J-hook)
      const shaft = pick(3, s(5));
      const hook = pick(1, 2);
      return [
        { x: 0, y: 0 },
        { x: shaft, y: 0 },
        { x: shaft, y: 1 },
        { x: shaft - hook, y: 1 },
      ];
    }

    case 'double_hook': {
      // Key/maze-like 5-segment dog-leg silhouette (like Screenshot 1 & 4!)
      const w1 = pick(2, s(3));
      const h1 = pick(2, s(3));
      const w2 = pick(1, 2);
      const h2 = pick(1, 2);
      const w3 = pick(1, 2);
      return [
        { x: 0, y: 0 },
        { x: w1, y: 0 },
        { x: w1, y: h1 },
        { x: w1 - w2, y: h1 },
        { x: w1 - w2, y: h1 + h2 },
        { x: w1 - w2 + w3, y: h1 + h2 },
      ];
    }

    case 'rail': {
      // Long crisp outer framing rail (used sparingly to accentuate shape edges like Screenshots 1 & 2!)
      const len = pick(3, s(6));
      return [
        { x: 0, y: 0 },
        { x: len, y: 0 },
      ];
    }
  }
}

function orientNonSelfBlocking(
  points: GridPoint[],
  width: number,
  height: number,
  rng: () => number
): ArrowPath | null {
  const forwardDir = inferDirection(points);
  const forwardOk = !hasSelfBlocking(points, forwardDir, width, height);

  const reversed = points.slice().reverse();
  const reverseDir = inferDirection(reversed);
  const reverseOk = !hasSelfBlocking(reversed, reverseDir, width, height);

  if (forwardOk && reverseOk) {
    if (rng() < 0.5) {
      return { id: 0, points, direction: forwardDir };
    }
    return { id: 0, points: reversed, direction: reverseDir };
  }
  if (forwardOk) return { id: 0, points, direction: forwardDir };
  if (reverseOk) return { id: 0, points: reversed, direction: reverseDir };
  return null;
}

function countTurns(points: GridPoint[]): number {
  let turns = 0;
  for (let i = 2; i < points.length; i++) {
    const dx1 = points[i - 1].x - points[i - 2].x;
    const dx2 = points[i].x - points[i - 1].x;
    if (dx1 !== dx2) turns++;
  }
  return turns;
}

function classifyArrowShape(arrow: ArrowPath): string {
  const t = countTurns(arrow.points);
  if (t === 0) return 'rail';
  if (t === 1) return 'l';
  if (t === 2) return 'u_c_z';
  if (t === 3) return 'hook';
  if (t >= 4) return 'spiral_snake';
  return 'other';
}

function isBoundaryCell(x: number, y: number, width: number, height: number, validSet: Set<number>): boolean {
  for (const d of CARDINAL_DIRS) {
    const nx = x + d.x;
    const ny = y + d.y;
    if (nx < 0 || nx >= width || ny < 0 || ny >= height || !validSet.has(ny * width + nx)) {
      return true;
    }
  }
  return false;
}

function tryPlaceArrowPoints(
  pts: GridPoint[],
  width: number,
  height: number,
  validSet: Set<number>,
  used: Uint8Array,
  rng: () => number
): ArrowPath | null {
  if (pts.length < 3) return null;
  const seen = new Set<number>();
  for (const p of pts) {
    if (p.x < 0 || p.x >= width || p.y < 0 || p.y >= height) return null;
    const idx = p.y * width + p.x;
    if (!validSet.has(idx) || used[idx] || seen.has(idx)) return null;
    seen.add(idx);
  }
  return orientNonSelfBlocking(pts, width, height, rng);
}

const ARCHETYPE_ORDER: ArrowArchetype[] = [
  'spiral',
  'hook_key',
  'u_loop',
  'double_hook',
  's_snake',
  'c_hook',
  'z_step',
  'j_curl',
  'l_bold',
  'rail',
];

/**
 * Stamps a rich, diverse mix of handcrafted geometric arrow shapes (spirals,
 * U-loops, C-hooks, S-snakes, Z-staircases, J-curls, double-hooks, bold L-brackets,
 * and framing rails) inside the target silhouette mask.
 */
function packShapedArrows(
  mask: GridPoint[],
  width: number,
  height: number,
  scaleFactor: number,
  rng: () => number
): ArrowPath[] {
  const validSet = new Set<number>(mask.map((p) => p.y * width + p.x));
  const used = new Uint8Array(width * height);
  const arrows: ArrowPath[] = [];
  const usedCounts = new Map<ArrowArchetype, number>();
  let nextId = 1;

  const commitArrow = (arrow: ArrowPath, archetype: ArrowArchetype) => {
    arrow.id = nextId++;
    arrows.push(arrow);
    for (const p of arrow.points) {
      used[p.y * width + p.x] = 1;
    }
    usedCounts.set(archetype, (usedCounts.get(archetype) ?? 0) + 1);
  };

  // Phase 1: Frame the outer silhouette with a couple of clean long rails & L-brackets
  // so Heart / Leaf / Pine / Trophy / Diamond / Infinity outlines pop sharply!
  const boundaryCells = shuffleInPlace(
    mask.filter((p) => isBoundaryCell(p.x, p.y, width, height, validSet)),
    rng
  );
  const railAttempts = Math.min(boundaryCells.length, Math.max(4, Math.floor(mask.length / 26)));
  let boundaryPlaced = 0;
  for (let i = 0; i < boundaryCells.length && boundaryPlaced < railAttempts; i++) {
    const start = boundaryCells[i];
    if (used[start.y * width + start.x]) continue;

    // Trace a clean horizontal or vertical run along the outer silhouette edge
    const dirs = shuffleInPlace(CARDINAL_DIRS.slice(), rng);
    for (const d of dirs) {
      const run: GridPoint[] = [start];
      let cx = start.x;
      let cy = start.y;
      const maxEdgeLen = 4 + Math.floor(rng() * 5);
      while (run.length < maxEdgeLen) {
        const nx = cx + d.x;
        const ny = cy + d.y;
        if (nx < 0 || nx >= width || ny < 0 || ny >= height) break;
        const idx = ny * width + nx;
        if (!validSet.has(idx) || used[idx]) break;
        if (!isBoundaryCell(nx, ny, width, height, validSet)) break;
        run.push({ x: nx, y: ny });
        cx = nx;
        cy = ny;
      }
      if (run.length >= 4) {
        // Occasionally add a crisp 90° corner turn into the interior so rails feel sculptural!
        const turnDirs = CARDINAL_DIRS.filter((td) => td.x !== d.x && td.y !== d.y && (td.x !== -d.x || td.y !== -d.y));
        for (const td of shuffleInPlace(turnDirs, rng)) {
          const tx = cx + td.x;
          const ty = cy + td.y;
          const tx2 = cx + td.x * 2;
          const ty2 = cy + td.y * 2;
          if (
            tx >= 0 &&
            tx < width &&
            ty >= 0 &&
            ty < height &&
            validSet.has(ty * width + tx) &&
            !used[ty * width + tx]
          ) {
            run.push({ x: tx, y: ty });
            if (
              tx2 >= 0 &&
              tx2 < width &&
              ty2 >= 0 &&
              ty2 < height &&
              validSet.has(ty2 * width + tx2) &&
              !used[ty2 * width + tx2] &&
              rng() < 0.65
            ) {
              run.push({ x: tx2, y: ty2 });
            }
            break;
          }
        }
        const oriented = tryPlaceArrowPoints(run, width, height, validSet, used, rng);
        if (oriented) {
          commitArrow(oriented, countTurns(oriented.points) > 0 ? 'l_bold' : 'rail');
          boundaryPlaced++;
          break;
        }
      }
    }
  }

  // Phase 2: Stamp diverse handcrafted geometric shape archetypes across the entire silhouette!
  // Always prioritize the least-used non-rail shapes so EVERY board showcases vivid variety.
  const anchors = shuffleInPlace(mask.slice(), rng);
  for (let i = 0; i < anchors.length; i++) {
    const anchor = anchors[i];
    if (used[anchor.y * width + anchor.x]) continue;

    // Sort archetypes by usage count + light randomness (keeps straight rails sparse!)
    const sortedTypes = ARCHETYPE_ORDER.slice().sort((a, b) => {
      const ca = (usedCounts.get(a) ?? 0) + (a === 'rail' ? 7 : 0);
      const cb = (usedCounts.get(b) ?? 0) + (b === 'rail' ? 7 : 0);
      return ca - cb + (rng() - 0.5) * 1.6;
    });

    let placed = false;
    for (const archetype of sortedTypes) {
      const localWaypoints = buildTemplateWaypoints(archetype, scaleFactor, rng);
      const localPts = expandWaypoints(localWaypoints);
      if (localPts.length < 3) continue;

      const rots = shuffleInPlace([0, 1, 2, 3], rng);
      const mirror = rng() < 0.5;
      for (const rot of rots) {
        const transformed = localPts.map((p) => {
          const tp = transformPoint(p, rot, mirror);
          return { x: anchor.x + tp.x, y: anchor.y + tp.y };
        });
        const oriented = tryPlaceArrowPoints(transformed, width, height, validSet, used, rng);
        if (oriented) {
          commitArrow(oriented, archetype);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }

  // Phase 3: Clean compact L-bracket & small U-hook fill pass for any leftover pockets (still >= 3 cells!)
  const leftover = shuffleInPlace(
    mask.filter((p) => !used[p.y * width + p.x]),
    rng
  );
  const compactTemplates: { type: ArrowArchetype; pts: GridPoint[] }[] = [
    { type: 'u_loop', pts: expandWaypoints([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]) },
    { type: 'z_step', pts: expandWaypoints([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }]) },
    { type: 'l_bold', pts: expandWaypoints([{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }]) },
    { type: 'l_bold', pts: expandWaypoints([{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }]) },
    { type: 'rail', pts: expandWaypoints([{ x: 0, y: 0 }, { x: 2, y: 0 }]) },
  ];

  for (const anchor of leftover) {
    if (used[anchor.y * width + anchor.x]) continue;
    let placed = false;
    for (const tpl of compactTemplates) {
      const rots = shuffleInPlace([0, 1, 2, 3], rng);
      const mirror = rng() < 0.5;
      for (const rot of rots) {
        const transformed = tpl.pts.map((p) => {
          const tp = transformPoint(p, rot, mirror);
          return { x: anchor.x + tp.x, y: anchor.y + tp.y };
        });
        const oriented = tryPlaceArrowPoints(transformed, width, height, validSet, used, rng);
        if (oriented) {
          commitArrow(oriented, tpl.type);
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
  }

  return arrows;
}

/**
 * Resolves any deadlock cycles while preserving handcrafted complex arrow shapes:
 * 1) Flip arrows in the deadlock core that immediately gain a clear exit ray.
 * 2) Flip arrows whose reversed direction escapes the local blocker.
 * 3) Prune the highest-blocking arrow in the cycle while strongly protecting
 *    multi-turn spirals, U-loops, S-snakes, and C-hooks.
 */
function repairDeadlocksToSolvable(
  rawArrows: ArrowPath[],
  width: number,
  height: number,
  rng: () => number
): { arrows: ArrowPath[]; solutionOrder: number[] } {
  const arrows: ArrowPath[] = rawArrows.map((a) => ({
    id: a.id,
    points: a.points.map((p) => ({ ...p })),
    direction: a.direction,
  }));

  let safety = arrows.length * 4 + 24;
  while (safety-- > 0) {
    const report = solvePuzzle(arrows, width, height);
    if (report.solvable && report.initiallyRemovableCount >= 1) {
      return { arrows, solutionOrder: report.solutionOrder };
    }

    const coreSet = new Set(report.remainingIds);
    const coreArrows = arrows.filter((a) => coreSet.has(a.id));
    if (coreArrows.length === 0) break;

    const occupancy = buildOccupancyGrid(coreArrows, width, height);

    let flipped = false;
    const shuffledCore = shuffleInPlace(coreArrows.slice(), rng);
    for (const candidate of shuffledCore) {
      const reversed = candidate.points.slice().reverse();
      const revDir = inferDirection(reversed);
      if (hasSelfBlocking(reversed, revDir, width, height)) continue;

      const testArrow: ArrowPath = { id: candidate.id, points: reversed, direction: revDir };
      if (checkArrowExit(testArrow, width, height, occupancy).canExit) {
        candidate.points = reversed;
        candidate.direction = revDir;
        flipped = true;
        break;
      }
    }

    if (flipped) continue;

    let bestFlip: ArrowPath | null = null;
    let bestFlipGain = 0;
    for (const candidate of shuffledCore) {
      const reversed = candidate.points.slice().reverse();
      const revDir = inferDirection(reversed);
      if (hasSelfBlocking(reversed, revDir, width, height)) continue;
      const curCheck = checkArrowExit(candidate, width, height, occupancy);
      const revCheck = checkArrowExit(
        { id: candidate.id, points: reversed, direction: revDir },
        width,
        height,
        occupancy
      );
      if (revCheck.canExit) {
        candidate.points = reversed;
        candidate.direction = revDir;
        flipped = true;
        break;
      }
      if (curCheck.blockerArrowId !== revCheck.blockerArrowId) {
        const gain = revCheck.exitRay.length - curCheck.exitRay.length + 1;
        if (gain > bestFlipGain) {
          bestFlipGain = gain;
          bestFlip = candidate;
        }
      }
    }

    if (flipped) continue;

    if (bestFlip && safety % 3 === 0) {
      const reversed = bestFlip.points.slice().reverse();
      const revDir = inferDirection(reversed);
      if (!hasSelfBlocking(reversed, revDir, width, height)) {
        bestFlip.points = reversed;
        bestFlip.direction = revDir;
        continue;
      }
    }

    const blockerCounts = new Map<number, number>();
    for (const a of coreArrows) {
      const check = checkArrowExit(a, width, height, occupancy);
      if (check.blockerArrowId !== null) {
        blockerCounts.set(check.blockerArrowId, (blockerCounts.get(check.blockerArrowId) ?? 0) + 1);
      }
    }

    let bestDrop: ArrowPath = shuffledCore[0];
    let bestScore = -999999;
    for (const a of coreArrows) {
      const turns = countTurns(a.points);
      // Strongly protect curved/spiral/U/S shapes so boards keep rich silhouettes!
      const score = (blockerCounts.get(a.id) ?? 0) * 14 - turns * 2.4 - a.points.length * 0.7;
      if (score > bestScore) {
        bestScore = score;
        bestDrop = a;
      }
    }

    const dropIdx = arrows.findIndex((a) => a.id === bestDrop.id);
    if (dropIdx !== -1) {
      arrows.splice(dropIdx, 1);
    }
  }

  const finalReport = solvePuzzle(arrows, width, height);
  return { arrows, solutionOrder: finalReport.solutionOrder };
}

function scoreShapeVarietyAndDensity(level: LevelDefinition): number {
  const classes = new Set<string>();
  let totalTurns = 0;
  let totalCells = 0;
  let curvedCount = 0;
  let straightCount = 0;

  for (const a of level.arrows) {
    const t = countTurns(a.points);
    totalTurns += t;
    totalCells += a.points.length;
    if (t === 0) straightCount++;
    else curvedCount++;
    classes.add(classifyArrowShape(a));
  }

  const coverage = totalCells / Math.max(1, level.mask.length);
  return (
    coverage * 120 +
    classes.size * 18 +
    curvedCount * 4.5 +
    totalTurns * 2.4 -
    straightCount * 1.6
  );
}

function buildFallbackLevel(levelNumber: number, difficulty: DifficultyTier): LevelDefinition {
  const width = 9;
  const height = 9;
  const mask = buildShapeMask('diamond', width, height);
  const arrows: ArrowPath[] = [
    {
      id: 1,
      points: expandWaypoints([
        { x: 4, y: 0 },
        { x: 4, y: 2 },
        { x: 6, y: 2 },
        { x: 6, y: 4 },
      ]),
      direction: 'DOWN',
    },
    {
      id: 2,
      points: expandWaypoints([
        { x: 3, y: 1 },
        { x: 2, y: 1 },
        { x: 2, y: 4 },
        { x: 0, y: 4 },
      ]),
      direction: 'LEFT',
    },
    {
      id: 3,
      points: expandWaypoints([
        { x: 5, y: 1 },
        { x: 7, y: 1 },
        { x: 7, y: 4 },
        { x: 8, y: 4 },
      ]),
      direction: 'RIGHT',
    },
    {
      id: 4,
      points: expandWaypoints([
        { x: 3, y: 3 },
        { x: 5, y: 3 },
        { x: 5, y: 5 },
        { x: 3, y: 5 },
        { x: 3, y: 7 },
      ]),
      direction: 'DOWN',
    },
    {
      id: 5,
      points: expandWaypoints([
        { x: 2, y: 6 },
        { x: 1, y: 6 },
        { x: 1, y: 5 },
        { x: 2, y: 5 },
      ]),
      direction: 'RIGHT',
    },
    {
      id: 6,
      points: expandWaypoints([
        { x: 4, y: 8 },
        { x: 4, y: 6 },
        { x: 6, y: 6 },
        { x: 6, y: 5 },
      ]),
      direction: 'UP',
    },
  ];
  const report = solvePuzzle(arrows, width, height);
  return {
    levelNumber,
    title: 'Tap Away Arrows',
    difficulty,
    width,
    height,
    shape: 'diamond',
    shapeName: SHAPE_LABELS.diamond,
    seed: 1001,
    mask,
    arrows,
    solutionOrder: report.solutionOrder,
  };
}

const levelCache = new Map<string, LevelDefinition>();

function generateValidatedPuzzle(
  cacheKey: string,
  levelNumber: number,
  seed: number,
  params: LevelParams,
  isDaily = false,
  dailyDateKey?: string
): LevelDefinition {
  const cached = levelCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const mask = buildShapeMask(params.shape, params.width, params.height);
  let bestLevel: LevelDefinition | null = null;
  let bestScore = -9999;

  for (let attempt = 0; attempt < 6; attempt++) {
    const rng = createSeededRng(seed + attempt * 7919);
    const packed = packShapedArrows(mask, params.width, params.height, params.scaleFactor, rng);
    if (packed.length < Math.min(4, params.minArrows)) continue;

    const { arrows, solutionOrder } = repairDeadlocksToSolvable(
      packed,
      params.width,
      params.height,
      rng
    );

    const geometryValid = arrows.every((a) => isValidArrowGeometry(a, params.width, params.height));
    if (!geometryValid) continue;

    const cellSet = new Set<string>();
    let overlaps = false;
    for (const a of arrows) {
      for (const p of a.points) {
        const k = pointKey(p.x, p.y);
        if (cellSet.has(k)) {
          overlaps = true;
          break;
        }
        cellSet.add(k);
      }
      if (overlaps) break;
    }
    if (overlaps) continue;

    const finalAudit = solvePuzzle(arrows, params.width, params.height);
    if (!finalAudit.solvable || finalAudit.initiallyRemovableCount < 1) continue;

    const candidate: LevelDefinition = {
      levelNumber,
      isDaily,
      dailyDateKey,
      title: params.title,
      difficulty: params.difficulty,
      width: params.width,
      height: params.height,
      shape: params.shape,
      shapeName: SHAPE_LABELS[params.shape],
      seed: seed + attempt * 7919,
      mask,
      arrows: arrows.map((a, idx) => ({
        ...a,
        id: idx + 1,
        removed: false,
      })),
      solutionOrder: solutionOrder.map((oldId) => arrows.findIndex((a) => a.id === oldId) + 1),
    };

    const score = scoreShapeVarietyAndDensity(candidate);
    if (score > bestScore) {
      bestScore = score;
      bestLevel = candidate;
    }

    if (
      attempt >= 2 &&
      candidate.arrows.length >= params.minArrows &&
      candidate.arrows.filter((a) => countTurns(a.points) >= 1).length >= candidate.arrows.length * 0.8
    ) {
      break;
    }
  }

  const finalLevel = bestLevel ?? buildFallbackLevel(levelNumber, params.difficulty);
  levelCache.set(cacheKey, finalLevel);
  return finalLevel;
}

export function getLevel(levelNumber: number): LevelDefinition {
  const safeLevel = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNumber)));
  const seed = hashString(`tap-away-arrows-v4-archetypes-${safeLevel}`);
  const params = getLevelParams(safeLevel, seed);
  return generateValidatedPuzzle(`level-${safeLevel}`, safeLevel, seed, params, false);
}

export function getDailyChallengeLevel(dateKey: string): LevelDefinition {
  const seed = hashString(`tap-away-arrows-daily-v4-${dateKey}`);
  const shapes: BoardShape[] = [
    'heart',
    'pine',
    'trophy',
    'infinity',
    'pyramid',
    'leaf',
    'star',
    'hexagon',
    'octagon',
    'diamond',
  ];
  const shape = shapes[seed % shapes.length];
  const size = 15 + (seed % 3); // 15x15 to 17x17 crisp daily showcase
  const params: LevelParams = {
    width: shape === 'infinity' ? size + 2 : size,
    height: shape === 'infinity' ? Math.round((size + 2) * 0.72) : size,
    shape,
    difficulty: 'Hard',
    scaleFactor: 1.12,
    minArrows: 18,
    title: 'Daily Challenge',
  };
  return generateValidatedPuzzle(`daily-${dateKey}`, 0, seed, params, true, dateKey);
}

/** Return a clean deep clone of arrows for fresh gameplay or retry. */
export function cloneLevelArrows(level: LevelDefinition): ArrowPath[] {
  return level.arrows.map((a) => ({
    id: a.id,
    direction: a.direction,
    removed: false,
    points: a.points.map((p) => ({ x: p.x, y: p.y })),
  }));
}
