import { LevelDefinition } from '../types/game';
import { getDirectionVector } from '../game/collision';

interface PuzzlePreviewProps {
  level: LevelDefinition;
  className?: string;
}

/**
 * Crisp miniature SVG renderer showing the completed puzzle layout inside the
 * white celebration card (inspired directly by the Level Completed reference).
 */
export function PuzzlePreview({ level, className = '' }: PuzzlePreviewProps) {
  const pad = 1.1;
  const viewW = level.width + pad * 2;
  const viewH = level.height + pad * 2;
  const strokeW = Math.max(0.16, Math.min(0.28, 2.9 / Math.max(level.width, level.height)));
  const headLen = strokeW * 1.9;
  const headHalfW = strokeW * 1.25;

  return (
    <svg
      viewBox={`${-pad} ${-pad} ${viewW} ${viewH}`}
      className={`h-full w-full ${className}`}
      role="img"
      aria-label={`Completed preview of ${level.isDaily ? 'Daily Challenge' : `Level ${level.levelNumber}`}`}
    >
      {level.arrows.map((arrow) => {
        if (arrow.points.length < 2) return null;
        const tip = arrow.points[arrow.points.length - 1];
        const vec = getDirectionVector(arrow.direction);
        const tx = tip.x + 0.5;
        const ty = tip.y + 0.5;

        // Pull polyline end slightly back so the sharp arrowhead connects seamlessly.
        const bodyPts = arrow.points.map((p, idx) => {
          const x = p.x + 0.5;
          const y = p.y + 0.5;
          if (idx === arrow.points.length - 1) {
            return `${(x - vec.x * (headLen * 0.42)).toFixed(2)},${(y - vec.y * (headLen * 0.42)).toFixed(2)}`;
          }
          return `${x.toFixed(2)},${y.toFixed(2)}`;
        });

        const baseX = tx - vec.x * headLen;
        const baseY = ty - vec.y * headLen;
        const perpX = -vec.y;
        const perpY = vec.x;

        const p1 = `${(tx + vec.x * (strokeW * 0.35)).toFixed(2)},${(ty + vec.y * (strokeW * 0.35)).toFixed(2)}`;
        const p2 = `${(baseX + perpX * headHalfW).toFixed(2)},${(baseY + perpY * headHalfW).toFixed(2)}`;
        const p3 = `${(baseX - perpX * headHalfW).toFixed(2)},${(baseY - perpY * headHalfW).toFixed(2)}`;

        return (
          <g key={arrow.id}>
            <polyline
              points={bodyPts.join(' ')}
              fill="none"
              stroke="#101F4D"
              strokeWidth={strokeW}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polygon points={`${p1} ${p2} ${p3}`} fill="#101F4D" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}
