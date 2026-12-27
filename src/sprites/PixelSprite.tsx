import { memo, useMemo } from 'react';

export interface PixelSpriteDef {
  grid: readonly string[];
  palette: Readonly<Record<string, string>>;
}

interface MergedRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

function compileRects(def: PixelSpriteDef): {
  width: number;
  height: number;
  rects: MergedRect[];
} {
  const height = def.grid.length;
  const width = def.grid[0]?.length ?? 16;
  const rects: MergedRect[] = [];

  for (let y = 0; y < height; y++) {
    const row = def.grid[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      const fill = def.palette[ch];
      if (!fill) {
        x++;
        continue;
      }
      let w = 1;
      while (x + w < row.length && row[x + w] === ch) {
        w++;
      }
      rects.push({ x, y, w, fill });
      x += w;
    }
  }
  return { width, height, rects };
}

interface PixelSpriteProps {
  sprite: PixelSpriteDef;
  size?: number;
  className?: string;
  title?: string;
}

export const PixelSprite = memo(function PixelSprite({
  sprite,
  size = 40,
  className = '',
  title,
}: PixelSpriteProps) {
  const { width, height, rects } = useMemo(() => compileRects(sprite), [sprite]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={`pixel-crisp shrink-0 select-none ${className}`}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {rects.map((r, idx) => (
        <rect key={idx} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
});
