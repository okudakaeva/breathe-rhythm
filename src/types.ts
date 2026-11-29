export type BRTokenType = 'char' | 'hellip' | 'dash' | 'pause' | 'effect' | 'ending' | 'separators' | 'colon' | 'tag' | 'focal';
export type BREffectType = 'syllabic' | 'mask' | 'particles' | 'simple' | 'focal';
export type BRFocalSymbol = 'bloom' | 'tear' | 'star' | 'rose';
export type BRFocalSize = 'big' | 'middle' | 'small';
export type BRColor = string | CanvasGradient | CanvasPattern;
export type BRContext = CanvasRenderingContext2D;
export type BRTemplate = { open: string; close: string, end?: string };

export interface BREngineConfig {
  bgColor: string;
  textColor: number;
  activeTextColor: string;
  shadowColor: string;
  accentColor: string;
  finishedShadowColor: string;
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

