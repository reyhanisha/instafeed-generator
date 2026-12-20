import Konva from 'konva';

export type PixelSpriteName =
  | 'heart'
  | 'cloud'
  | 'sparkle'
  | 'camera'
  | 'flower'
  | 'bow'
  | 'star'
  | 'envelope';

export interface PixelSpriteDefinition {
  grid: string[];
  palette: Record<string, string>;
}

/**
 * Crisp integer-grid pixel art sprites for romantic blue 4:5 templates.
 * '.' represents transparent pixels.
 */
export const PIXEL_SPRITES: Record<PixelSpriteName, PixelSpriteDefinition> = {
  heart: {
    grid: [
      '..oo...oo..',
      '.orrroorrr.',
      'orrrrorrrro',
      'orwhrrrrrro',
      'orrrrrrrrro',
      '.orrrrrrro.',
      '..orrrrro..',
      '...orrro...',
      '....oro....',
      '.....o.....',
    ],
    palette: {
      o: '#172554',
      r: '#FB7185',
      w: '#FFF1F2',
      h: '#FDA4AF',
    },
  },
  cloud: {
    grid: [
      '....oooo......',
      '...owwwwo.....',
      '.oowwwwwwooo..',
      'owwwwwwwwwbwo.',
      'owwwwwwwwwbwo.',
      'obbbbbbbbbbbo.',
      '.ooooooooooo..',
    ],
    palette: {
      o: '#1E3A8A',
      w: '#FFFFFF',
      b: '#DBEAFE',
    },
  },
  sparkle: {
    grid: [
      '....o....',
      '...oyo...',
      '...oyo...',
      '.ooywyoo.',
      'oyywwwyyo',
      '.ooywyoo.',
      '...oyo...',
      '...oyo...',
      '....o....',
    ],
    palette: {
      o: '#1E3A8A',
      y: '#FDE047',
      w: '#FEF9C3',
    },
  },
  camera: {
    grid: [
      '....ooooo.....',
      '...obbbbbo....',
      '.oobbbbbbbboo.',
      'obbbboooobbryo',
      'obbbowllwobbbo',
      'obbbowllwobbbo',
      'obbbboooobbbbo',
      'obbbbbbbbbbbbo',
      '.oooooooooooo.',
    ],
    palette: {
      o: '#0F172A',
      b: '#60A5FA',
      w: '#FFFFFF',
      l: '#1D4ED8',
      r: '#F472B6',
      y: '#FDE047',
    },
  },
  flower: {
    grid: [
      '...oo..oo...',
      '..opp..ppo..',
      '.opppoopppo.',
      '.opppyypppo.',
      '..ooyyyyoo..',
      '.opppyypppo.',
      '.opppoopppo.',
      '..opp..ppo..',
      '...oo..oo...',
    ],
    palette: {
      o: '#1E3A8A',
      p: '#BFDBFE',
      y: '#FDE047',
    },
  },
  bow: {
    grid: [
      '.oo......oo.',
      'oppo....oppo',
      'opppoooooppo',
      '.ooppppppoo.',
      '..ooppppoo..',
      '.oppp..pppo.',
      'oppo....oppo',
      '.oo......oo.',
    ],
    palette: {
      o: '#1E3A8A',
      p: '#93C5FD',
    },
  },
  star: {
    grid: [
      '.....oo.....',
      '....oyyo....',
      '....oyyo....',
      'ooooywwyoooo',
      'oyyyyyyyyyyo',
      '.oyyyyyyyyo.',
      '..oyyyyyyo..',
      '.oyyo..oyyo.',
      'oyyo....oyyo',
      'ooo......ooo',
    ],
    palette: {
      o: '#1E3A8A',
      y: '#FACC15',
      w: '#FEF08A',
    },
  },
  envelope: {
    grid: [
      'oooooooooooo',
      'owwwwwwwwwwo',
      'owowwwwwowwo',
      'owworrrowwwo',
      'owwworowwwwo',
      'owwobbbowwwo',
      'owobbbbbowwo',
      'oobbbbbbbooo',
      'oooooooooooo',
    ],
    palette: {
      o: '#1E3A8A',
      w: '#FFFFFF',
      b: '#DBEAFE',
      r: '#FB7185',
    },
  },
};

export interface DrawPixelSpriteOptions {
  x: number;
  y: number;
  pixelSize?: number;
  rotation?: number;
  opacity?: number;
  paletteOverride?: Partial<Record<string, string>>;
}

export interface DrawCustomPixelGridOptions {
  grid: string[];
  palette: Record<string, string>;
  x: number;
  y: number;
  pixelSize?: number;
  rotation?: number;
  opacity?: number;
}

/**
 * Renders any custom integer-grid pixel-art pattern onto a Konva layer.
 */
export function drawCustomPixelGrid(
  layer: Konva.Layer,
  options: DrawCustomPixelGridOptions
): Konva.Group {
  const pixelSize = Math.max(2, Math.round(options.pixelSize ?? 8));
  const rows = options.grid.length;
  const cols = options.grid[0]?.length ?? 0;
  const totalWidth = cols * pixelSize;
  const totalHeight = rows * pixelSize;

  const group = new Konva.Group({
    x: Math.round(options.x),
    y: Math.round(options.y),
    offsetX: Math.round(totalWidth / 2),
    offsetY: Math.round(totalHeight / 2),
    rotation: options.rotation ?? 0,
    opacity: options.opacity ?? 1,
    listening: false,
  });

  for (let r = 0; r < rows; r += 1) {
    const row = options.grid[r];
    for (let c = 0; c < row.length; c += 1) {
      const token = row[c];
      if (token === '.' || !options.palette[token]) continue;

      group.add(
        new Konva.Rect({
          x: c * pixelSize,
          y: r * pixelSize,
          width: pixelSize,
          height: pixelSize,
          fill: options.palette[token],
          listening: false,
        })
      );
    }
  }

  layer.add(group);
  return group;
}

/**
 * Renders a crisp built-in pixel-art sprite onto a Konva layer.
 */
export function drawPixelSprite(
  layer: Konva.Layer,
  name: PixelSpriteName,
  options: DrawPixelSpriteOptions
): Konva.Group {
  const sprite = PIXEL_SPRITES[name];
  const palette: Record<string, string> = { ...sprite.palette };
  if (options.paletteOverride) {
    for (const [k, v] of Object.entries(options.paletteOverride)) {
      if (typeof v === 'string') {
        palette[k] = v;
      }
    }
  }

  return drawCustomPixelGrid(layer, {
    grid: sprite.grid,
    palette,
    x: options.x,
    y: options.y,
    pixelSize: options.pixelSize,
    rotation: options.rotation,
    opacity: options.opacity,
  });
}

/**
 * Draws delicate pixel-art corner charms & tiny sparkle dots in the 4 corners.
 */
export function drawPixelCornerAccents(
  layer: Konva.Layer,
  width: number,
  height: number,
  options?: {
    primaryColor?: string;
    secondaryColor?: string;
    inset?: number;
    pixelSize?: number;
  }
): void {
  const primary = options?.primaryColor ?? '#60A5FA';
  const secondary = options?.secondaryColor ?? '#FFFFFF';
  const inset = options?.inset ?? 42;
  const px = options?.pixelSize ?? 6;

  const corners = [
    { x: inset, y: inset, dx: 1, dy: 1 },
    { x: width - inset, y: inset, dx: -1, dy: 1 },
    { x: inset, y: height - inset, dx: 1, dy: -1 },
    { x: width - inset, y: height - inset, dx: -1, dy: -1 },
  ];

  const group = new Konva.Group({ listening: false });

  for (const corner of corners) {
    const steps = [
      { ox: 0, oy: 0, color: primary },
      { ox: 1, oy: 0, color: primary },
      { ox: 2, oy: 0, color: secondary },
      { ox: 0, oy: 1, color: primary },
      { ox: 0, oy: 2, color: secondary },
      { ox: 3, oy: 3, color: secondary },
    ];
    for (const s of steps) {
      group.add(
        new Konva.Rect({
          x: Math.round(corner.x + s.ox * px * corner.dx - (corner.dx < 0 ? px : 0)),
          y: Math.round(corner.y + s.oy * px * corner.dy - (corner.dy < 0 ? px : 0)),
          width: px,
          height: px,
          fill: s.color,
          opacity: 0.9,
          listening: false,
        })
      );
    }
  }

  layer.add(group);
}

/**
 * Draws a cute pixel-art checkered washi tape strip.
 */
export function drawPixelWashiStrip(
  layer: Konva.Layer,
  options: {
    x: number;
    y: number;
    cols?: number;
    rows?: number;
    pixelSize?: number;
    rotation?: number;
    colorA?: string;
    colorB?: string;
    opacity?: number;
  }
): Konva.Group {
  const cols = options.cols ?? 16;
  const rows = options.rows ?? 3;
  const px = Math.max(4, Math.round(options.pixelSize ?? 8));
  const colorA = options.colorA ?? '#93C5FD';
  const colorB = options.colorB ?? '#EFF6FF';
  const totalWidth = cols * px;
  const totalHeight = rows * px;

  const group = new Konva.Group({
    x: Math.round(options.x),
    y: Math.round(options.y),
    offsetX: Math.round(totalWidth / 2),
    offsetY: Math.round(totalHeight / 2),
    rotation: options.rotation ?? 0,
    opacity: options.opacity ?? 0.92,
    listening: false,
  });

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const isEven = (r + c) % 2 === 0;
      group.add(
        new Konva.Rect({
          x: c * px,
          y: r * px,
          width: px,
          height: px,
          fill: isEven ? colorA : colorB,
          listening: false,
        })
      );
    }
  }

  layer.add(group);
  return group;
}

/**
 * Converts a pixel-art grid + palette into a crisp SVG string for Asset Library storage.
 */
export function pixelGridToSvg(
  grid: string[],
  palette: Record<string, string>,
  pixelSize = 16
): string {
  const rows = grid.length;
  const cols = Math.max(0, ...grid.map((r) => r.length));
  const w = Math.max(1, cols * pixelSize);
  const h = Math.max(1, rows * pixelSize);
  const rects: string[] = [];

  for (let r = 0; r < rows; r += 1) {
    const row = grid[r];
    for (let c = 0; c < row.length; c += 1) {
      const token = row[c];
      if (token === '.' || !palette[token]) continue;
      rects.push(
        `<rect x="${c * pixelSize}" y="${r * pixelSize}" width="${pixelSize}" height="${pixelSize}" fill="${palette[token]}" />`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">${rects.join('')}</svg>`;
}

/**
 * Generates a checkered pixel-art washi tape SVG.
 */
export function createPixelWashiSvg(
  colorA: string,
  colorB: string,
  cols = 16,
  rows = 3,
  pixelSize = 16
): string {
  const grid: string[] = [];
  for (let r = 0; r < rows; r += 1) {
    let row = '';
    for (let c = 0; c < cols; c += 1) {
      row += (r + c) % 2 === 0 ? 'a' : 'b';
    }
    grid.push(row);
  }
  return pixelGridToSvg(grid, { a: colorA, b: colorB }, pixelSize);
}

export interface BuiltInPixelStickerSpec {
  id: string;
  label: string;
  svg: string;
}

export const BUILT_IN_PIXEL_STICKERS: BuiltInPixelStickerSpec[] = [
  {
    id: 'pixel_heart',
    label: 'Pixel Heart',
    svg: pixelGridToSvg(PIXEL_SPRITES.heart.grid, PIXEL_SPRITES.heart.palette),
  },
  {
    id: 'pixel_cloud',
    label: 'Pixel Cloud',
    svg: pixelGridToSvg(PIXEL_SPRITES.cloud.grid, PIXEL_SPRITES.cloud.palette),
  },
  {
    id: 'pixel_sparkle',
    label: 'Pixel Sparkle',
    svg: pixelGridToSvg(PIXEL_SPRITES.sparkle.grid, PIXEL_SPRITES.sparkle.palette),
  },
  {
    id: 'pixel_camera',
    label: 'Pixel Camera',
    svg: pixelGridToSvg(PIXEL_SPRITES.camera.grid, PIXEL_SPRITES.camera.palette),
  },
  {
    id: 'pixel_flower',
    label: 'Pixel Flower',
    svg: pixelGridToSvg(PIXEL_SPRITES.flower.grid, PIXEL_SPRITES.flower.palette),
  },
  {
    id: 'pixel_bow',
    label: 'Pixel Bow',
    svg: pixelGridToSvg(PIXEL_SPRITES.bow.grid, PIXEL_SPRITES.bow.palette),
  },
  {
    id: 'pixel_star',
    label: 'Pixel Star',
    svg: pixelGridToSvg(PIXEL_SPRITES.star.grid, PIXEL_SPRITES.star.palette),
  },
  {
    id: 'pixel_envelope',
    label: 'Pixel Envelope',
    svg: pixelGridToSvg(PIXEL_SPRITES.envelope.grid, PIXEL_SPRITES.envelope.palette),
  },
  {
    id: 'pixel_washi_blue',
    label: 'Pixel Washi Blue',
    svg: createPixelWashiSvg('#3B82F6', '#EFF6FF'),
  },
  {
    id: 'pixel_washi_sky',
    label: 'Pixel Washi Sky',
    svg: createPixelWashiSvg('#93C5FD', '#FFFFFF'),
  },
];
