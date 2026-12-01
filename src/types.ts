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
export type BRDestroyMode = 'scatter' | 'fracture' | 'wash' | 'erase' | 'dissolve' | 'burn';
export type BRFocalSymbol = 'bloom' | 'rose' | 'star' | 'tear' | 'petal' | 'heart';
export type BRFocalSize = 'big' | 'middle' | 'small';
export type BRColor = string;
export type BRContext = CanvasRenderingContext2D;
export type BRTemplate = { open: string; close: string, end?: string };
export type BRRGB = [number, number, number];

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

