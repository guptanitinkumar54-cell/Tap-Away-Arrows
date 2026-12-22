import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  buildOccupancyGrid,
  checkArrowExit,
  getDirectionVector,
  hitTestArrow,
} from '../game/collision';
import { ArrowPath, GridPoint, LevelDefinition } from '../types/game';

interface ExitAnimation {
  arrow: ArrowPath;
  startedAt: number;
  duration: number;
  isEraser: boolean;
  pathCoords: { x: number; y: number }[];
  cumLengths: number[];
  originalLength: number;
  totalLength: number;
  lastTrailAt: number;
  lastTrailStep: number;
}

interface ShakeAnimation {
  arrowId: number;
  collisionPoint: GridPoint | null;
  startedAt: number;
  duration: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
}

interface TapRipple {
  x: number;
  y: number;
  startedAt: number;
  color: string;
}

export interface PuzzleCanvasProps {
  level: LevelDefinition;
  arrows: ArrowPath[];
  showGridDots: boolean;
  darkMode: boolean;
  hintArrowId: number | null;
  eraserMode: boolean;
  disabled: boolean;
  onArrowTap: (arrow: ArrowPath) => {
    outcome: 'removed' | 'blocked' | 'erased';
    collisionPoint?: GridPoint | null;
  } | null;
  onExitAnimationComplete?: (arrowId: number) => void;
}

interface LayoutMetrics {
  viewW: number;
  viewH: number;
  cellSize: number;
  originX: number;
  originY: number;
  strokeWidth: number;
}

function samplePointAt(
  coords: { x: number; y: number }[],
  cumLengths: number[],
  dist: number
): { x: number; y: number; dx: number; dy: number } {
  const maxD = cumLengths[cumLengths.length - 1];
  const d = Math.max(0, Math.min(maxD, dist));
  let idx = 0;
  while (idx < cumLengths.length - 2 && cumLengths[idx + 1] < d) {
    idx++;
  }
  const segStart = cumLengths[idx];
  const segEnd = cumLengths[idx + 1];
  const segLen = Math.max(0.0001, segEnd - segStart);
  const t = (d - segStart) / segLen;
  const a = coords[idx];
  const b = coords[idx + 1];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    dx: (b.x - a.x) / segLen,
    dy: (b.y - a.y) / segLen,
  };
}

function slicePolyline(
  coords: { x: number; y: number }[],
  cumLengths: number[],
  startDist: number,
  endDist: number
): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  const s = samplePointAt(coords, cumLengths, startDist);
  pts.push({ x: s.x, y: s.y });

  for (let i = 1; i < coords.length - 1; i++) {
    if (cumLengths[i] > startDist + 0.001 && cumLengths[i] < endDist - 0.001) {
      pts.push(coords[i]);
    }
  }

  const e = samplePointAt(coords, cumLengths, endDist);
  pts.push({ x: e.x, y: e.y });
  return pts;
}

function drawRoundedPolyline(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  cornerRadius: number
) {
  if (pts.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);

  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y);
    const r = Math.min(cornerRadius, d1 * 0.48, d2 * 0.48);
    if (r > 0.5) {
      ctx.arcTo(curr.x, curr.y, next.x, next.y, r);
    } else {
      ctx.lineTo(curr.x, curr.y);
    }
  }

  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  dirX: number,
  dirY: number,
  strokeWidth: number,
  color: string,
  scale = 1
) {
  const sw = strokeWidth * scale;
  const headLen = sw * 2.05;
  const headHalfW = sw * 1.32;
  const perpX = -dirY;
  const perpY = dirX;
  const forwardX = tipX + dirX * (sw * 0.36);
  const forwardY = tipY + dirY * (sw * 0.36);
  const baseX = forwardX - dirX * headLen;
  const baseY = forwardY - dirY * headLen;

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(forwardX, forwardY);
  ctx.lineTo(baseX + perpX * headHalfW, baseY + perpY * headHalfW);
  ctx.lineTo(baseX - perpX * headHalfW, baseY - perpY * headHalfW);
  ctx.closePath();
  ctx.fill();
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function buildPolylineMetrics(pts: { x: number; y: number }[]): {
  coords: { x: number; y: number }[];
  cumLengths: number[];
  total: number;
} {
  const cumLengths = [0];
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    acc += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    cumLengths.push(acc);
  }
  return { coords: pts, cumLengths, total: acc };
}

function drawHintHandPointer(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  now: number,
  cellSize: number
) {
  // Concentric pulsing blue tap rings right on the arrow target
  const cycle = (now % 1350) / 1350;
  for (let i = 0; i < 2; i++) {
    const p = (cycle + i * 0.5) % 1;
    const r = Math.max(8, cellSize * 0.24) + p * Math.max(24, cellSize * 0.92);
    ctx.save();
    ctx.strokeStyle = '#078BEA';
    ctx.globalAlpha = (1 - p) * 0.62;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(targetX, targetY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Gentle tap-bob motion diagonally toward the target point
  const tapBob = Math.sin((now / 1000) * Math.PI * 3.1) * 5;
  const handScale = Math.max(0.72, Math.min(1.05, cellSize / 34));

  ctx.save();
  ctx.translate(targetX + tapBob * 0.45, targetY + tapBob * 0.55);
  ctx.scale(handScale, handScale);
  // Crisp soft shadow under the hand pointer
  ctx.shadowColor = 'rgba(16, 31, 77, 0.28)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 5;

  // Stylized white glove pointing hand (index fingertip anchored at 0,0)
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#101F4D';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  // Index finger pointing up-left to (0, 0)
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -3, 8, 2);
  ctx.lineTo(15, 11);
  // Knuckles & curled fingers
  ctx.quadraticCurveTo(20, 9, 23, 14);
  ctx.quadraticCurveTo(27, 13, 30, 18);
  ctx.quadraticCurveTo(35, 19, 34, 27);
  // Outer palm down to cuff
  ctx.quadraticCurveTo(34, 38, 25, 42);
  ctx.lineTo(14, 42);
  // Thumb curving on left
  ctx.quadraticCurveTo(5, 38, 4, 28);
  ctx.lineTo(3, 21);
  ctx.quadraticCurveTo(0, 19, 4, 15);
  ctx.lineTo(-2, 7);
  ctx.quadraticCurveTo(-4, 2, 0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle glove cuff accent line
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(15, 32);
  ctx.lineTo(25, 32);
  ctx.stroke();

  // Clean blue tap dot directly beneath the fingertip
  ctx.fillStyle = 'rgba(7, 139, 234, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function PuzzleCanvas({
  level,
  arrows,
  showGridDots,
  darkMode,
  hintArrowId,
  eraserMode,
  disabled,
  onArrowTap,
  onExitAnimationComplete,
}: PuzzleCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const arrowsRef = useRef(arrows);
  arrowsRef.current = arrows;
  const levelRef = useRef(level);
  levelRef.current = level;
  const showGridDotsRef = useRef(showGridDots);
  showGridDotsRef.current = showGridDots;
  const darkModeRef = useRef(darkMode);
  darkModeRef.current = darkMode;
  const hintArrowIdRef = useRef(hintArrowId);
  hintArrowIdRef.current = hintArrowId;
  const eraserModeRef = useRef(eraserMode);
  eraserModeRef.current = eraserMode;
  const onExitCompleteRef = useRef(onExitAnimationComplete);
  onExitCompleteRef.current = onExitAnimationComplete;

  const exitAnimsRef = useRef<ExitAnimation[]>([]);
  const shakeAnimsRef = useRef<ShakeAnimation[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const ripplesRef = useRef<TapRipple[]>([]);
  const hoveredIdRef = useRef<number | null>(null);
  const levelStartAtRef = useRef<number>(performance.now());
  const disabledRef = useRef<boolean>(disabled);
  disabledRef.current = disabled;

  // Camera zoom/pan state
  const [zoomLevel, setZoomLevel] = useState(1);
  const cameraRef = useRef({ zoom: 1, panX: 0, panY: 0 });
  const dragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  const pinchRef = useRef<{
    active: boolean;
    initialDist: number;
    initialZoom: number;
  }>({ active: false, initialDist: 0, initialZoom: 1 });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());

  const layoutRef = useRef<LayoutMetrics>({
    viewW: 400,
    viewH: 400,
    cellSize: 30,
    originX: 20,
    originY: 20,
    strokeWidth: 6,
  });

  const rafIdRef = useRef<number>(0);

  // Reset camera and trigger staggered snake draw-in entrance animation on fresh level load
  useEffect(() => {
    exitAnimsRef.current = [];
    shakeAnimsRef.current = [];
    particlesRef.current = [];
    ripplesRef.current = [];
    hoveredIdRef.current = null;
    cameraRef.current = { zoom: 1, panX: 0, panY: 0 };
    levelStartAtRef.current = performance.now();
    setZoomLevel(1);
  }, [level.seed, level.levelNumber, level.isDaily]);

  const computeLayout = useCallback((viewW: number, viewH: number): LayoutMetrics => {
    const lvl = levelRef.current;
    const padX = Math.max(18, viewW * 0.06);
    const padY = Math.max(18, viewH * 0.05);
    const availW = Math.max(80, viewW - padX * 2);
    const availH = Math.max(80, viewH - padY * 2);
    const cellSize = Math.min(availW / lvl.width, availH / lvl.height);
    const boardW = cellSize * lvl.width;
    const boardH = cellSize * lvl.height;
    const originX = (viewW - boardW) / 2;
    const originY = (viewH - boardH) / 2;
    const strokeWidth = Math.max(2.9, Math.min(9.5, cellSize * 0.215));
    return { viewW, viewH, cellSize, originX, originY, strokeWidth };
  }, []);

  const drawFrame = useCallback((now: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const layout = layoutRef.current;
    const { viewW, viewH, cellSize, originX, originY, strokeWidth } = layout;
    const lvl = levelRef.current;
    const isDark = darkModeRef.current;
    const cam = cameraRef.current;

    const navyColor = isDark ? '#E8EEFC' : '#101F4D';
    const actionBlue = isDark ? '#29A5FF' : '#078BEA';
    const heartRed = isDark ? '#FF4558' : '#FF263D';
    const eraserPurple = isDark ? '#A78BFA' : '#7C3AED';
    const gridDotColor = isDark ? '#2E3F63' : '#CFD8E3';

    ctx.clearRect(0, 0, viewW, viewH);

    ctx.save();
    ctx.translate(viewW / 2 + cam.panX, viewH / 2 + cam.panY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-viewW / 2, -viewH / 2);

    // 1. Subtle reference dot grid
    if (showGridDotsRef.current) {
      const dotR = Math.max(1.3, Math.min(2.8, cellSize * 0.088));
      ctx.fillStyle = gridDotColor;
      ctx.beginPath();
      for (let i = 0; i < lvl.mask.length; i++) {
        const p = lvl.mask[i];
        const x = originX + (p.x + 0.5) * cellSize;
        const y = originY + (p.y + 0.5) * cellSize;
        ctx.moveTo(x + dotR, y);
        ctx.arc(x, y, dotR, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // 2. Hint exit corridor ray (drawn behind active arrows)
    const activeHintId = hintArrowIdRef.current;
    if (activeHintId !== null) {
      const hintArrow = arrowsRef.current.find((a) => a.id === activeHintId && !a.removed);
      if (hintArrow) {
        const tip = hintArrow.points[hintArrow.points.length - 1];
        const vec = getDirectionVector(hintArrow.direction);
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
        const tx = originX + (tip.x + 0.5) * cellSize;
        const ty = originY + (tip.y + 0.5) * cellSize;
        const endX = vec.x !== 0 ? (vec.x > 0 ? viewW + 40 : -40) : tx;
        const endY = vec.y !== 0 ? (vec.y > 0 ? viewH + 40 : -40) : ty;

        ctx.save();
        ctx.strokeStyle = `rgba(7, 139, 234, ${0.28 + pulse * 0.25})`;
        ctx.lineWidth = Math.max(2, strokeWidth * 0.45);
        ctx.setLineDash([6, 8]);
        ctx.lineDashOffset = -(now * 0.045);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Collect shaking arrow map
    const activeShakes = new Map<number, ShakeAnimation>();
    const keptShakes: ShakeAnimation[] = [];
    for (const s of shakeAnimsRef.current) {
      if (now - s.startedAt < s.duration) {
        activeShakes.set(s.arrowId, s);
        keptShakes.push(s);
      }
    }
    shakeAnimsRef.current = keptShakes;

    // 4. Draw tap ripples
    const keptRipples: TapRipple[] = [];
    for (const r of ripplesRef.current) {
      const p = (now - r.startedAt) / 360;
      if (p < 1) {
        keptRipples.push(r);
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = (1 - p) * 0.45;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, cellSize * (0.28 + p * 0.95), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    ripplesRef.current = keptRipples;

    // 5. Draw active arrows with staggered snake draw-in entrance & subtle breathing motion
    const exitingIds = new Set(exitAnimsRef.current.map((e) => e.arrow.id));
    const cornerRadius = cellSize * 0.22;
    const headBackOffset = strokeWidth * 0.9;

    const currentArrows = arrowsRef.current;
    const entranceElapsed = Math.max(0, now - levelStartAtRef.current);
    const staggerMs = Math.min(28, 420 / Math.max(1, currentArrows.length));
    const enterDurationMs = 340;
    const maxEntranceTime = currentArrows.length * staggerMs + enterDurationMs;
    const isEntering = entranceElapsed < maxEntranceTime;

    for (let i = 0; i < currentArrows.length; i++) {
      const arrow = currentArrows[i];
      if (arrow.removed || exitingIds.has(arrow.id) || arrow.points.length < 2) continue;

      const shake = activeShakes.get(arrow.id);
      const isHint = arrow.id === activeHintId;
      const isHovered = arrow.id === hoveredIdRef.current;
      const vec = getDirectionVector(arrow.direction);

      // Compute staggered snake draw-in progress (0 -> 1)
      const rawEnterT = isEntering
        ? Math.max(0, Math.min(1, (entranceElapsed - i * staggerMs) / enterDurationMs))
        : 1;
      if (rawEnterT <= 0.001) continue;

      let color = navyColor;
      let ox = 0;
      let oy = 0;

      if (shake) {
        const p = (now - shake.startedAt) / shake.duration;
        const amp = Math.sin(p * Math.PI * 7) * (1 - p) * Math.max(4, cellSize * 0.22);
        ox = vec.x * amp * 0.65 + (vec.x === 0 ? amp * 0.7 : 0);
        oy = vec.y * amp * 0.65 + (vec.y === 0 ? amp * 0.7 : 0);
        color = heartRed;
      } else if (isHint) {
        color = actionBlue;
        // Slightly stronger eager bob on hinted arrow
        const hintBob = Math.sin(now * 0.009) * Math.max(1.2, cellSize * 0.075);
        ox = vec.x * hintBob;
        oy = vec.y * hintBob;
      } else if (isHovered) {
        color = eraserModeRef.current ? eraserPurple : actionBlue;
        // Crisp hover nudge forward along exit direction
        ox = vec.x * Math.max(1.2, cellSize * 0.07);
        oy = vec.y * Math.max(1.2, cellSize * 0.07);
      } else if (!disabledRef.current && rawEnterT >= 1) {
        // Gentle universal alive wave pulse along each arrow's exit direction (no solution spoilers!)
        const wave = Math.sin(now * 0.0029 + arrow.id * 0.92) * Math.min(1.5, cellSize * 0.048);
        ox = vec.x * wave;
        oy = vec.y * wave;
      }

      const fullPts = arrow.points.map((pt, idx) => {
        const baseX = originX + (pt.x + 0.5) * cellSize + ox;
        const baseY = originY + (pt.y + 0.5) * cellSize + oy;
        if (idx === arrow.points.length - 1) {
          return {
            x: baseX - vec.x * headBackOffset,
            y: baseY - vec.y * headBackOffset,
          };
        }
        return { x: baseX, y: baseY };
      });

      const tipPt = arrow.points[arrow.points.length - 1];
      const tipX = originX + (tipPt.x + 0.5) * cellSize + ox;
      const tipY = originY + (tipPt.y + 0.5) * cellSize + oy;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (rawEnterT < 1) {
        // Animated snake ribbon unrolling from tail to arrowhead
        const eased = easeOutCubic(rawEnterT);
        const popScale = Math.max(0.25, Math.min(1.14, easeOutBack(rawEnterT)));
        const metrics = buildPolylineMetrics(fullPts);
        const drawDist = Math.max(0.5, metrics.total * eased);
        const partialPts = slicePolyline(metrics.coords, metrics.cumLengths, 0, drawDist);
        const headS = samplePointAt(metrics.coords, metrics.cumLengths, drawDist);

        ctx.globalAlpha = Math.min(1, rawEnterT * 1.45);
        ctx.strokeStyle = color;
        ctx.lineWidth = strokeWidth;
        drawRoundedPolyline(ctx, partialPts, cornerRadius);
        drawArrowhead(
          ctx,
          headS.x + headS.dx * headBackOffset * 0.85,
          headS.y + headS.dy * headBackOffset * 0.85,
          headS.dx,
          headS.dy,
          strokeWidth,
          color,
          popScale
        );
        ctx.restore();
        continue;
      }

      if (isHint) {
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.009);
        ctx.shadowColor = actionBlue;
        ctx.shadowBlur = 10 + pulse * 10;
        ctx.strokeStyle = isDark ? 'rgba(41,165,255,0.28)' : 'rgba(7,139,234,0.22)';
        ctx.lineWidth = strokeWidth + 5 + pulse * 4;
        drawRoundedPolyline(ctx, fullPts, cornerRadius);
      } else if (isHovered) {
        ctx.shadowColor = eraserModeRef.current ? eraserPurple : actionBlue;
        ctx.shadowBlur = eraserModeRef.current ? 12 : 9;
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = isHint ? strokeWidth * 1.12 : isHovered ? strokeWidth * 1.07 : strokeWidth;
      drawRoundedPolyline(ctx, fullPts, cornerRadius);

      const headScale = isHint
        ? 1.08 + Math.sin(now * 0.009) * 0.06
        : isHovered
          ? 1.08
          : 1;
      drawArrowhead(ctx, tipX, tipY, vec.x, vec.y, strokeWidth, color, headScale);
      ctx.restore();

      // Draw collision flash ray & impact burst on blocked shake
      if (shake && shake.collisionPoint) {
        const p = (now - shake.startedAt) / shake.duration;
        const cx = originX + (shake.collisionPoint.x + 0.5) * cellSize;
        const cy = originY + (shake.collisionPoint.y + 0.5) * cellSize;

        ctx.save();
        ctx.strokeStyle = heartRed;
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.55);
        ctx.lineWidth = Math.max(2, strokeWidth * 0.55);
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(cx, cy);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.globalAlpha = Math.max(0, (1 - p) * 0.9);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(cx, cy, cellSize * (0.2 + p * 0.45), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Draw smooth slingshot + snake-ribbon exit animations with glowing pearl trail
    const finishedAnims: ExitAnimation[] = [];
    const activeAnims: ExitAnimation[] = [];

    for (const anim of exitAnimsRef.current) {
      const elapsed = now - anim.startedAt;
      const rawT = Math.min(1, elapsed / anim.duration);
      const animColor = anim.isEraser ? eraserPurple : actionBlue;

      // Crisp anticipation pullback in the first 10% before rocketing forward along the ribbon!
      let pullbackX = 0;
      let pullbackY = 0;
      let slideT = 0;
      const pullbackPhase = 0.1;
      if (rawT < pullbackPhase) {
        const pt = rawT / pullbackPhase;
        const back = Math.sin(pt * Math.PI) * Math.min(6, cellSize * 0.2);
        const dirVec = getDirectionVector(anim.arrow.direction);
        pullbackX = -dirVec.x * back;
        pullbackY = -dirVec.y * back;
      } else {
        const normT = (rawT - pullbackPhase) / (1 - pullbackPhase);
        slideT = 0.26 * normT + 0.74 * Math.pow(normT, 1.5);
      }

      const travel = anim.totalLength - anim.originalLength;
      const startDist = slideT * travel;
      const endDist = startDist + anim.originalLength;
      const bodyEndDist = Math.max(startDist + 1, endDist - strokeWidth * 0.85);

      const bodyPts = slicePolyline(anim.pathCoords, anim.cumLengths, startDist, bodyEndDist);
      const headSample = samplePointAt(anim.pathCoords, anim.cumLengths, endDist);

      // Video-style glowing blue dot pearls trailing behind the exiting arrow tail
      const trailSpacing = Math.max(cellSize * 0.88, 11);
      const currentStep = Math.floor(startDist / trailSpacing);
      while (anim.lastTrailStep < currentStep && rawT < 0.88) {
        anim.lastTrailStep++;
        const pearlDist = anim.lastTrailStep * trailSpacing;
        if (pearlDist <= anim.originalLength + cellSize * 6.5) {
          const pt = samplePointAt(anim.pathCoords, anim.cumLengths, pearlDist);
          particlesRef.current.push({
            x: pt.x,
            y: pt.y,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            life: 0,
            maxLife: 28,
            radius: Math.max(2.3, strokeWidth * 0.38),
            color: animColor,
          });
        }
      }

      if (bodyPts.length >= 2) {
        const alpha = rawT < 0.76 ? 1 : Math.max(0, 1 - (rawT - 0.76) / 0.24);
        const launchBoost = rawT < 0.25 ? 1 + (1 - rawT / 0.25) * 0.14 : 1;

        ctx.save();
        ctx.translate(pullbackX, pullbackY);
        ctx.globalAlpha = alpha;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = animColor;
        ctx.shadowBlur = 13;
        ctx.strokeStyle = animColor;
        ctx.lineWidth = strokeWidth * 1.1;

        drawRoundedPolyline(ctx, bodyPts, cornerRadius);
        drawArrowhead(
          ctx,
          headSample.x,
          headSample.y,
          headSample.dx,
          headSample.dy,
          strokeWidth * 1.1,
          animColor,
          launchBoost
        );
        ctx.restore();
      }

      if (rawT >= 1) {
        finishedAnims.push(anim);
      } else {
        activeAnims.push(anim);
      }
    }

    exitAnimsRef.current = activeAnims;
    for (const done of finishedAnims) {
      onExitCompleteRef.current?.(done.arrow.id);
    }

    // 7. Draw sparkle particles
    const keptParticles: Particle[] = [];
    for (const p of particlesRef.current) {
      p.life += 1;
      if (p.life < p.maxLife) {
        p.x += p.vx;
        p.y += p.vy;
        const fade = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = fade * 0.75;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * fade, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        keptParticles.push(p);
      }
    }
    particlesRef.current = keptParticles;

    // 8. Animated pointing Hand Icon for the active Hint arrow (drawn on top of everything)
    if (activeHintId !== null) {
      const hintArrow = arrowsRef.current.find((a) => a.id === activeHintId && !a.removed);
      if (hintArrow && hintArrow.points.length >= 2 && !exitingIds.has(hintArrow.id)) {
        const midIdx = Math.min(
          hintArrow.points.length - 1,
          Math.max(1, Math.floor(hintArrow.points.length * 0.6))
        );
        const focusPt = hintArrow.points[midIdx];
        const fx = originX + (focusPt.x + 0.5) * cellSize;
        const fy = originY + (focusPt.y + 0.5) * cellSize;
        drawHintHandPointer(ctx, fx, fy, now, cellSize);
      }
    }

    ctx.restore();
  }, []);

  const ensureAnimating = useCallback(() => {
    if (rafIdRef.current !== 0) return;

    const loop = (now: number) => {
      drawFrame(now);
      const hasLiveArrows = arrowsRef.current.some((a) => !a.removed);
      const stillActive =
        exitAnimsRef.current.length > 0 ||
        shakeAnimsRef.current.length > 0 ||
        particlesRef.current.length > 0 ||
        ripplesRef.current.length > 0 ||
        hintArrowIdRef.current !== null ||
        (!disabledRef.current && hasLiveArrows);

      if (stillActive) {
        rafIdRef.current = requestAnimationFrame(loop);
      } else {
        rafIdRef.current = 0;
      }
    };
    rafIdRef.current = requestAnimationFrame(loop);
  }, [drawFrame]);

  // ResizeObserver for crisp High-DPI rendering
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const viewW = Math.max(200, Math.floor(rect.width));
      const viewH = Math.max(200, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = viewW * dpr;
      canvas.height = viewH * dpr;
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      layoutRef.current = computeLayout(viewW, viewH);
      drawFrame(performance.now());
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => {
      ro.disconnect();
      if (rafIdRef.current !== 0) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, [computeLayout, drawFrame]);

  // Redraw and start entrance/breathing animation whenever props change
  useEffect(() => {
    const { viewW, viewH } = layoutRef.current;
    layoutRef.current = computeLayout(viewW, viewH);
    drawFrame(performance.now());
    if (!disabled || hintArrowId !== null || exitAnimsRef.current.length > 0) {
      ensureAnimating();
    }
  }, [level, arrows, showGridDots, darkMode, hintArrowId, eraserMode, disabled, computeLayout, drawFrame, ensureAnimating]);

  // Convert client pointer position to board space (inverting zoom/pan)
  const toBoardCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { viewW, viewH } = layoutRef.current;
    const cam = cameraRef.current;
    return {
      x: (sx - (viewW / 2 + cam.panX)) / cam.zoom + viewW / 2,
      y: (sy - (viewH / 2 + cam.panY)) / cam.zoom + viewH / 2,
    };
  };

  const triggerTapAt = (clientX: number, clientY: number) => {
    if (disabled) return;
    const { x, y } = toBoardCoords(clientX, clientY);
    const { cellSize, originX, originY, viewW, viewH, strokeWidth } = layoutRef.current;
    const maxDist = Math.max(15, cellSize * 0.56);

    const hit = hitTestArrow(x, y, arrowsRef.current, cellSize, originX, originY, maxDist);
    if (!hit) return;

    // Prevent double-tapping an arrow that is already sliding out
    if (exitAnimsRef.current.some((e) => e.arrow.id === hit.id)) return;

    const result = onArrowTap(hit);
    if (!result) return;

    const now = performance.now();

    if (result.outcome === 'removed' || result.outcome === 'erased') {
      const vec = getDirectionVector(hit.direction);
      const pathCoords = hit.points.map((pt) => ({
        x: originX + (pt.x + 0.5) * cellSize,
        y: originY + (pt.y + 0.5) * cellSize,
      }));
      const tipPt = pathCoords[pathCoords.length - 1];
      const exitExtra = Math.max(viewW, viewH) * 0.85 + cellSize * 4;
      pathCoords.push({
        x: tipPt.x + vec.x * exitExtra,
        y: tipPt.y + vec.y * exitExtra,
      });

      const cumLengths = [0];
      let acc = 0;
      for (let i = 1; i < pathCoords.length; i++) {
        acc += Math.hypot(
          pathCoords[i].x - pathCoords[i - 1].x,
          pathCoords[i].y - pathCoords[i - 1].y
        );
        cumLengths.push(acc);
      }

      const originalLength = cumLengths[cumLengths.length - 2];
      const totalLength = cumLengths[cumLengths.length - 1];

      exitAnimsRef.current.push({
        arrow: hit,
        startedAt: now,
        duration: result.outcome === 'erased' ? 400 : Math.min(760, Math.max(440, 340 + hit.points.length * 22)),
        isEraser: result.outcome === 'erased',
        pathCoords,
        cumLengths,
        originalLength,
        totalLength,
        lastTrailAt: 0,
        lastTrailStep: -1,
      });

      ripplesRef.current.push({
        x,
        y,
        startedAt: now,
        color: result.outcome === 'erased' ? '#7C3AED' : '#078BEA',
      });
      // Sparkle burst radiating from the tapped arrow
      const sparkColor = result.outcome === 'erased' ? '#A78BFA' : '#078BEA';
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.45;
        const speed = 1.4 + Math.random() * 2.1;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          life: 0,
          maxLife: 22 + Math.floor(Math.random() * 10),
          radius: Math.max(2.2, strokeWidth * 0.42),
          color: sparkColor,
        });
      }
      ensureAnimating();
    } else if (result.outcome === 'blocked') {
      // Compute collision point for crisp visual ray & impact ring
      let collisionPoint = result.collisionPoint ?? null;
      if (!collisionPoint) {
        const occ = buildOccupancyGrid(arrowsRef.current, levelRef.current.width, levelRef.current.height);
        const chk = checkArrowExit(hit, levelRef.current.width, levelRef.current.height, occ);
        collisionPoint = chk.collisionPoint;
      }

      shakeAnimsRef.current = shakeAnimsRef.current.filter((s) => s.arrowId !== hit.id);
      shakeAnimsRef.current.push({
        arrowId: hit.id,
        collisionPoint,
        startedAt: now,
        duration: 420,
      });
      ripplesRef.current.push({
        x,
        y,
        startedAt: now,
        color: '#FF263D',
      });
      if (collisionPoint) {
        const cx = originX + (collisionPoint.x + 0.5) * cellSize;
        const cy = originY + (collisionPoint.y + 0.5) * cellSize;
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
          const speed = 1.2 + Math.random() * 1.6;
          particlesRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            life: 0,
            maxLife: 18 + Math.floor(Math.random() * 8),
            radius: Math.max(2.1, strokeWidth * 0.35),
            color: '#FF263D',
          });
        }
      }
      ensureAnimating();
    }
  };

  const clampPan = () => {
    const cam = cameraRef.current;
    const { viewW, viewH } = layoutRef.current;
    const maxPanX = ((cam.zoom - 1) * viewW) / 2 + 40;
    const maxPanY = ((cam.zoom - 1) * viewH) / 2 + 40;
    if (cam.zoom <= 1.02) {
      cam.panX = 0;
      cam.panY = 0;
    } else {
      cam.panX = Math.max(-maxPanX, Math.min(maxPanX, cam.panX));
      cam.panY = Math.max(-maxPanY, Math.min(maxPanY, cam.panY));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchRef.current = {
        active: true,
        initialDist: Math.max(10, dist),
        initialZoom: cameraRef.current.zoom,
      };
      dragRef.current.active = false;
      return;
    }

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pinchRef.current.active && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const nextZoom = Math.max(1, Math.min(2.6, pinchRef.current.initialZoom * (dist / pinchRef.current.initialDist)));
      cameraRef.current.zoom = nextZoom;
      clampPan();
      setZoomLevel(nextZoom);
      drawFrame(performance.now());
      return;
    }

    if (dragRef.current.active && dragRef.current.pointerId === e.pointerId) {
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      const totalMoved = Math.hypot(e.clientX - dragRef.current.startX, e.clientY - dragRef.current.startY);
      if (totalMoved > 9) {
        dragRef.current.moved = true;
      }
      if (dragRef.current.moved && cameraRef.current.zoom > 1.02) {
        cameraRef.current.panX += dx;
        cameraRef.current.panY += dy;
        clampPan();
        drawFrame(performance.now());
      }
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
    } else if (e.pointerType === 'mouse' && !disabled) {
      const { x, y } = toBoardCoords(e.clientX, e.clientY);
      const { cellSize, originX, originY } = layoutRef.current;
      const hit = hitTestArrow(x, y, arrowsRef.current, cellSize, originX, originY, Math.max(14, cellSize * 0.5));
      const nextId = hit && !exitAnimsRef.current.some((a) => a.arrow.id === hit.id) ? hit.id : null;
      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId;
        drawFrame(performance.now());
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasPinch = pinchRef.current.active;
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current.active = false;
    }

    if (!wasPinch && dragRef.current.active && dragRef.current.pointerId === e.pointerId) {
      if (!dragRef.current.moved) {
        triggerTapAt(e.clientX, e.clientY);
      }
      dragRef.current.active = false;
    }
  };

  const handlePointerLeave = () => {
    if (hoveredIdRef.current !== null) {
      hoveredIdRef.current = null;
      drawFrame(performance.now());
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    const nextZoom = Math.max(1, Math.min(2.6, cameraRef.current.zoom + delta));
    if (nextZoom !== cameraRef.current.zoom) {
      cameraRef.current.zoom = nextZoom;
      clampPan();
      setZoomLevel(nextZoom);
      drawFrame(performance.now());
    }
  };

  const resetZoom = () => {
    cameraRef.current = { zoom: 1, panX: 0, panY: 0 };
    setZoomLevel(1);
    drawFrame(performance.now());
  };

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full touch-none select-none overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${eraserMode ? 'cursor-crosshair' : 'cursor-pointer'}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onWheel={handleWheel}
        aria-label={`Interactive arrow puzzle board for ${level.isDaily ? 'Daily Challenge' : `Level ${level.levelNumber}`}`}
      />

      {zoomLevel > 1.05 && (
        <button
          type="button"
          onClick={resetZoom}
          className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[#078BEA] shadow-game-btn"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="font-mono-num">{Math.round(zoomLevel * 100)}%</span>
        </button>
      )}
    </div>
  );
}
