export enum BRTokenType {
  char = 'char',
  hellip = 'hellip',
  dash = 'dash',
  pause = 'pause',
  effect = 'effect',
  ending = 'ending',
  separators = 'separators',
  colon = 'colon',
  tag = 'tag',
  focal = 'focal',
  destroy = 'destroy',
}

export enum BREffectType {
  syllabic = 'syllabic',
  mask = 'mask',
  particles = 'particles',
  simple = 'simple',
  focal = 'focal',
  destroy = 'destroy',
}

export enum BRFocalSize {
  big = 'big',
  middle = 'middle',
  small = 'small',
}

export const BR_DESTROY_TAGS = [
  'scatter',
  'fracture',
  'wash',
  'erase',
  'dissolve',
  'burn',
] as const;
export const BR_FOCAL_PARTICLES = ['petal', 'leaf'] as const;
export const BR_FOCAL_TAGS = [
  'bloom',
  'rose',
  'star',
  'tear',
  'heart',
  'tulip',
  'butterfly',
  'vine',
  'maple',
  'snowflake',
  'melody',
] as const;

export const BR_FOCAL_SIZES: readonly BRFocalSize[] = Object.values(BRFocalSize) satisfies BRFocalSize[];

export type BRDestroyMode = typeof BR_DESTROY_TAGS[number];
export type BRFocalParticleSymbol = typeof BR_FOCAL_PARTICLES[number];
export type BRFocalTagSymbol = typeof BR_FOCAL_TAGS[number];
export type BRFocalSymbol = BRFocalTagSymbol | BRFocalParticleSymbol;
export type BRColor = string;
export type BRContext = CanvasRenderingContext2D;
export type BRTemplate = { open: string; close: string, end?: string };
export type BRRGB = [number, number, number];

export const isOneOf = <T extends string> (list: readonly T[], value: string | undefined): value is T =>
    Boolean(value && (list as readonly string[]).includes(value));

export interface BRGuard<T extends string> {
  (value: string | undefined): value is T;

  <U extends T> (value: string | undefined, comp: U): value is U;
}

export const createGuard = <T extends string> (list: readonly T[]): BRGuard<T> =>
    ((value: string | undefined, comp?: T): boolean =>
        isOneOf(list, value) && (!comp || value === comp)) as BRGuard<T>;

export const isFocalSize = createGuard(BR_FOCAL_SIZES);


export interface BREngineConfig {
  bgColor: BRColor;
  textColor: BRColor;
  fadeColor: BRColor;
  accentColor: BRColor;
  font: string;
  paddingX: number;
  paddingBottom: number;
  lineHeight: number;
  initialY: number;
  lineEndDelay: number;
  finalDelay: number;
  maxShadowBlur: number;
  letterSpacing: number;
}

export interface BRParserConfig {
  char: number;
  hellip: number;
  dash: number;
  ending: number;
  separators: number;
  colon: number;
  broken: number;
  introBroken: number;
}

export interface BRToken {
  type: BRTokenType;
  value: string;
  delay: number;
  tag?: string;
  param?: string;
  focalSymbol?: BRFocalSymbol;
  focalSize?: BRFocalSize;
  focalAlignRight?: boolean;
}

export interface BRCtxMetrics {
  font: string;
  letterSpacing: string;
  paddingX: number;
  lineHeight: number;
  initialY: number;
}

export interface BRFocalSpec {
  symbol: BRFocalSymbol;
  size: BRFocalSize;
  countOrIndex?: number;
}

export interface BRFocalPlacement {
  charIndex: number;
  alignRightEdge: boolean;
  size: BRFocalSize;
}
