import { BoardShape, GridPoint } from '../types/game';

export const SHAPE_LABELS: Record<BoardShape, string> = {
  rect: 'Rectangle',
  rounded: 'Rounded Shield',
  diamond: 'Diamond',
  heart: 'Heart',
  pine: 'Pine Tree',
  leaf: 'Leaf',
  pyramid: 'Pyramid',
  trophy: 'Trophy',
  hexagon: 'Hexagon',
  octagon: 'Octagon',
  triangle: 'Triangle',
  path: 'Winding Path',
  roadside: 'Roadside',
  infinity: 'Infinity',
  cross: 'Cross',
  ring: 'Ring',
  star: 'Star',
};

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildShapeMask(shape: BoardShape, width: number, height: number): GridPoint[] {
  const cx = (width - 1) / 2;
  const cy = (height - 1) / 2;
  const rx = Math.max(1, width / 2);
  const ry = Math.max(1, height / 2);
  const points: GridPoint[] = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const nx = (x - cx) / rx; // ~[-1, 1]
      const ny = (y - cy) / ry; // ~[-1, 1]
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      let inside = true;

      switch (shape) {
        case 'rect':
          inside = true;
          break;

        case 'rounded': {
          const corner = ax > 0.72 && ay > 0.72;
          if (corner) {
            const dx = ax - 0.72;
            const dy = ay - 0.72;
            inside = dx * dx + dy * dy <= 0.28 * 0.28;
          }
          break;
        }

        case 'diamond':
          inside = ax + ay <= 1.06;
          break;

        case 'heart': {
          const hx = nx * 1.18;
          const hy = -ny * 1.16 + 0.14;
          const a = hx * hx + hy * hy - 0.92;
          inside = a * a * a - hx * hx * hy * hy * hy <= 0.08;
          break;
        }

        case 'pine': {
          // Tiered pine tree: 3 evergreen triangles + centered trunk
          const topTier = ny >= -1.0 && ny <= -0.25 && ax <= ((ny + 1.02) / 0.8) * 0.62;
          const midTier = ny >= -0.45 && ny <= 0.25 && ax <= ((ny + 0.5) / 0.78) * 0.84;
          const botTier = ny >= 0.0 && ny <= 0.68 && ax <= ((ny + 0.08) / 0.78) * 1.02;
          const trunk = ny > 0.6 && ny <= 1.0 && ax <= 0.26;
          inside = topTier || midTier || botTier || trunk;
          break;
        }

        case 'leaf': {
          const theta = Math.PI / 4;
          const u = nx * Math.cos(theta) + ny * Math.sin(theta);
          const v = -nx * Math.sin(theta) + ny * Math.cos(theta);
          const body = Math.abs(v) <= 0.68 * Math.pow(Math.max(0, 1 - Math.abs(u) * 0.94), 0.72);
          const stem = Math.abs(nx - 0.68) <= 0.14 && Math.abs(ny - 0.68) <= 0.16 && Math.abs(nx - ny) <= 0.16;
          inside = body || stem;
          break;
        }

        case 'pyramid': {
          // Classic wide-base stepped pyramid
          const progress = (ny + 0.96) / 1.92; // 0 at peak, 1 at base
          inside = ny >= -0.98 && ny <= 0.98 && ax <= Math.max(0.1, progress * 1.04);
          break;
        }

        case 'triangle': {
          // Clean sharp upward triangle
          const progress = (ny + 0.94) / 1.88;
          inside = ny >= -0.96 && ny <= 0.96 && ax <= Math.max(0.08, progress * 0.96);
          break;
        }

        case 'trophy': {
          // Wide cup + rounded handles + slender stem + sturdy pedestal base
          const cup = ny >= -0.94 && ny <= 0.08 && ax <= 0.76 - Math.pow(Math.max(0, (ny + 0.94) / 1.15), 2.1) * 0.26;
          const handles = ny >= -0.72 && ny <= -0.18 && ax >= 0.62 && ax <= 0.96 && Math.abs(ny + 0.45) <= 0.27;
          const stem = ny > 0.06 && ny <= 0.66 && ax <= 0.24;
          const base = ny > 0.6 && ny <= 0.96 && ax <= 0.68;
          inside = cup || handles || stem || base;
          break;
        }

        case 'hexagon': {
          inside = ax <= 0.98 && ay <= 0.88 && ax * 0.5 + ay * 0.866 <= 0.92;
          break;
        }

        case 'octagon': {
          inside = ax <= 0.96 && ay <= 0.96 && ax + ay <= 1.38;
          break;
        }

        case 'path': {
          // Serpentine S-curve winding road across the board
          const upper = ny >= -0.98 && ny <= -0.34;
          const leftTurn = ny > -0.36 && ny < 0.04 && nx <= -0.2;
          const mid = ny >= -0.28 && ny <= 0.28;
          const rightTurn = ny > 0.24 && ny < 0.52 && nx >= 0.2;
          const lower = ny >= 0.34 && ny <= 0.98;
          inside = upper || leftTurn || mid || rightTurn || lower;
          break;
        }

        case 'roadside': {
          // Wide boulevard highway with side branch lanes
          const mainRoad = ax <= 0.48;
          const topLane = ny >= -0.78 && ny <= -0.22;
          const botLane = ny >= 0.22 && ny <= 0.78;
          const centerPlaza = ax <= 0.68 && ay <= 0.26;
          inside = mainRoad || topLane || botLane || centerPlaza;
          break;
        }

        case 'infinity': {
          // Figure-8 infinity silhouette (two connected wide loops)
          const leftLoop = Math.hypot((nx + 0.48) / 0.56, ny / 0.62) <= 1.04;
          const rightLoop = Math.hypot((nx - 0.48) / 0.56, ny / 0.62) <= 1.04;
          const leftHole = Math.hypot((nx + 0.5) / 0.22, ny / 0.24) <= 1.0;
          const rightHole = Math.hypot((nx - 0.5) / 0.22, ny / 0.24) <= 1.0;
          inside = (leftLoop || rightLoop) && !leftHole && !rightHole;
          break;
        }

        case 'cross': {
          inside = ax <= 0.44 || ay <= 0.44;
          break;
        }

        case 'ring': {
          const r2 = nx * nx + ny * ny;
          inside = r2 <= 1.04 && r2 >= 0.14;
          break;
        }

        case 'star': {
          const angle = Math.atan2(ny, nx);
          const dist = Math.sqrt(nx * nx + ny * ny);
          const lobe = 0.78 + 0.28 * Math.cos(5 * angle + Math.PI / 2);
          inside = dist <= lobe;
          break;
        }
      }

      if (inside) {
        points.push({ x, y });
      }
    }
  }

  return points;
}

export function pointKey(x: number, y: number): string {
  return `${x},${y}`;
}
