import { BRContext, BREngineConfig, BRFocalSize, BRFocalSymbol } from '../types.ts';
import { BRAccentsBase } from './br_accents_base.ts';
import { brDict } from '../br_dictionary.ts';

export interface BRFocalInstance {
  symbol: BRFocalSymbol;
  size: BRFocalSize;
  x: number;
  y: number;
  charWidth: number;
  alignRightEdge: boolean;
  progress: number;
  duration: number;
  swayPhase: number;
  baseTilt: number;
  spinDir: number;
  flipX: number;
  flipY: number;
  petals?: BRFocalPetal[];
}

interface BRFocalPreset {
  offsetX: number;
  offsetY: number;
  duration?: number;
  swayAmp?: number;
  allowFlipX?: boolean;
  allowFlipY?: boolean;
}

interface BRFocalSprite {
  canvas: HTMLCanvasElement;
  size: number;
}

interface BRFocalPetal {
  vx: number;
  vy: number;
  rotStart: number;
  rotSpeed: number;
  swayPhase: number;
  scale: number;
  delay: number;
}


const CFG = {
  SVG_VIEWBOX_SIZE: 48,
  SPRITE_GLOW_PAD: 5,
  MIN_ALPHA: 0.01,
  MIN_SCALE: 0.02,
  MIN_RADIUS: 0.2,

  SPAWN: {
    tempoBase: 0.88,
    tempoStepPrime: 37,
    tempoBuckets: 10,
    tempoStep: 0.032,
    tiltPattern: [-0.22, 0.18, -0.12, 0.26, -0.05] as readonly number[],
    swayPhaseStep: 1.35,
  },

  SPRITE: {
    mobileBlurRatio: 0.35,
    smallStarBlur: 3.5,
    defaultBlur: 5.,
    mobileFlowerScale: 0.7,
    duration: 1000,
  },

  STAR_ANIM: {
    twinkleBase: 0.88,
    twinkleAmp: 0.12,
    twinkleFreq: 5,
    scaleMin: 0.35,
    scaleGrow: 0.65,
    growSpeed: 2.5,
    spinSpeed: 0.32,
  },

  FLOWER_ANIM: {
    openEnd: 0.36,
    fadeStart: 0.52,
    fadeDur: 0.24,
    fadeInSpeed: 4.5,
    witherShrink: 0.1,
    bigRoseTiltScale: 0.45,
    swayFreq: 2.6,
  },

  TEAR: {
    bottomLineOffsetY: 8,
    mobileBlurRatio: 0.35,
    dotBlur: { smallMobile: 3.5, smallDesktop: 5, defaultMobile: 5.5, defaultDesktop: 7.5 },
    glowBlur: { small: 2, default: 3.5 },
    radius: { big: 4.2, middle: 3.2, small: 1.3 },
    swellEnd: { big: 0.26, middle: 0.24, small: 0.18 },
    fallEnd: { big: 0.78, middle: 0.72, small: 0.62 },
    swellArcRatio: 0.85,
    swellDotBase: 1.2,
    swellDotScale: 0.55,
    smallSwellBase: 1.1,
    smallSwellGrow: 1.4,
    dropSpawnThreshold: 0.25,
    dropSwellStretch: 0.4,
    dropOffsetYFactor: 1.35,
    fallStartOffsetY: 4,
    bigGravityPower: 1.65,
    fallFadeStart: 0.78,
    fallFadeWindow: 0.22,
    trailMinT: 0.1,
    trailMaxLen: 18,
    trailDistRatio: 0.55,
    trailEndPadY: 2,
    trailAlpha: { big: 0.42, middle: 0.25, small: 0.18 },
    trailWidth: { big: 1.5, default: 0.9 },
    smallFallSize: 1.8,
    fallBaseStretch: 1.4,
    fallStretchGrow: { big: 0.65, default: 0.9 },
    fallRadiusShrink: 0.15,
    puddleOverlap: 0.05,
    puddleOffsetY: 4,
    puddleMaxRx: { big: 14, middle: 11, small: 7.5 },
    puddleMaxRy: { big: 2.6, middle: 2.0, small: 1.4 },
    puddleOuterAlpha: 0.78,
    puddleLineWidth: 1.05,
    puddleBaseRx: 2,
    puddleBaseRy: 0.7,
    puddleInnerDelay: 0.22,
    puddleInnerAlpha: 0.48,
    puddleInnerScale: 0.58,
    puddleInnerBaseRx: 1,
    puddleInnerBaseRy: 0.4,
  },

  SPARK: {
    dotScale: 0.75,
    dotAlpha: 0.85,
    lineWidth: 0.85,
    armX: 1.4,
    armY: 1.6,
  },

  HOLLOW_TEAR: {
    heightRatio: 1.85,
    neckControlX: 0.35,
    neckControlY: 0.8,
    bulbControlY: 0.9,
    fillAlpha: 0.14,
    strokeAlpha: 0.95,
    strokeWidth: 1.1,
    glintWidth: 1.2,
    glintCenterY: 0.92,
    glintRadius: 0.54,
    glintStartAngle: -0.25,
    glintEndAngle: 1.05,
  },

  PETALS: {
    startRatio: 0.50,
    count: { small: 3, middle: 5, big: 7 },
    vxRange: 26,
    vyUpMin: 10,
    vyRange: 22,
    gravity: 26,
    rotSpeedRange: 4.5,
    swayAmp: 5,
    swayFreq: 4,
    scaleMin: 0.65,
    scaleRange: 0.45,
    scaleShrink: 0.25,
    fadeInSpeed: 5,
    maxDelay: 0.08,
  },

  HEART_ANIM: {
    openEnd: 0.25,
    fadeStart: 0.72,
    fadeDur: 0.28,
    fadeInSpeed: 4.5,
    shrinkEndScale: 0.25,
    tiltScale: 0.4,
    swayFreq: 2,
    halos: [
      { start: 0.22, dur: 0.34, expand: 0.55, peak: 0.65 },
      { start: 0.44, dur: 0.34, expand: 1.1, peak: 0.42 },
    ] as const,
  },
} as const;

const SPRITE_SIZE = CFG.SVG_VIEWBOX_SIZE + CFG.SPRITE_GLOW_PAD;

export const SYMBOL_CFG: Record<BRFocalSymbol, Record<BRFocalSize, BRFocalPreset>> = {
  bloom: {
    small: { offsetX: 1.5, offsetY: -21, duration: 1350, swayAmp: 0.11, allowFlipX: true },
    middle: { offsetX: 3.0, offsetY: -23, duration: 1600, swayAmp: 0.09, allowFlipX: true },
    big: { offsetX: 4.0, offsetY: -25, duration: 1850, swayAmp: 0.07, allowFlipX: true },
  },
  rose: {
    small: { offsetX: 1.5, offsetY: -21, duration: 1400, swayAmp: 0.08, allowFlipX: true },
    middle: { offsetX: 2.5, offsetY: -23, duration: 1650, swayAmp: 0.06, allowFlipX: true },
    big: { offsetX: 4.0, offsetY: -25, duration: 1900, swayAmp: 0.04, allowFlipX: true },
  },
  star: {
    small: { offsetX: -0.5, offsetY: -16, duration: 1200, swayAmp: 0.05, allowFlipX: true, allowFlipY: true },
    middle: { offsetX: 2.2, offsetY: -16, duration: 1550, swayAmp: 0.04, allowFlipX: true, allowFlipY: true },
    big: { offsetX: 2.5, offsetY: -17, duration: 1950, swayAmp: 0.03, allowFlipX: true },
  },
  tear: {
    small: { offsetX: 1.2, offsetY: -14, duration: 1200, swayAmp: 0 },
    middle: { offsetX: 2.2, offsetY: -14, duration: 1650, swayAmp: 0 },
    big: { offsetX: 3.2, offsetY: -14, duration: 2150, swayAmp: 0 },
  },
  petal: {
    small: { offsetX: 0, offsetY: 0, allowFlipX: true },
    middle: { offsetX: 0, offsetY: 0, allowFlipX: true },
    big: { offsetX: 0, offsetY: 0, allowFlipX: true },
  },
  heart: {
    small: { offsetX: 1.2, offsetY: -16, duration: 1350, swayAmp: 0.04, allowFlipX: true },
    middle: { offsetX: 2.0, offsetY: -18, duration: 1650, swayAmp: 0.03, allowFlipX: true },
    big: { offsetX: 2.8, offsetY: -20, duration: 1950, swayAmp: 0.02, allowFlipX: true },
  },
};

export class BRAccentsFocal {
  private static instanceCounter = 0;
  private static spriteCache = new Map<string, BRFocalSprite>();
  private static _instances: BRFocalInstance[] = [];

  private static readonly SVG_SHAPES: Record<Exclude<BRFocalSymbol, 'tear'>, Record<BRFocalSize, string>> = {
    bloom: {
      small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 3 C-3.6 -1 -2.8 -7.2 0 -10 C2.8 -7.2 3.6 -1 0 3 Z" fill="{{COLOR}}" fill-opacity="0.25" stroke="{{COLOR}}" stroke-width="1"/>
        <circle cx="0" cy="-3" r="1.7" fill="{{COLOR}}" fill-opacity="0.7"/>
      </svg>`,
      middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <g fill="{{COLOR}}" fill-opacity="0.22" stroke="{{COLOR}}" stroke-width="0.9">
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(45)"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(90)"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(135)"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(180)"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(225)"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(270)"/>
          <path d="M0 -1.5 C-2.2 -4.5 -2 -9.5 0 -11.2 C2 -9.5 2.2 -4.5 0 -1.5 Z" transform="rotate(315)"/>
        </g>
        <circle cx="0" cy="0" r="2.6" fill="{{COLOR}}"/>
      </svg>`,
      big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <g fill="{{COLOR}}" fill-opacity="0.18" stroke="{{COLOR}}" stroke-width="0.95">
          <path d="M0 0 C-5.8 -3.5 -6.5 -10.5 -2.2 -13.2 Q0 -14.5 2.2 -13.2 C6.5 -10.5 5.8 -3.5 0 0 Z" transform="rotate(8)"/>
          <path d="M0 0 C-5.8 -3.5 -6.5 -10.5 -2.2 -13.2 Q0 -14.5 2.2 -13.2 C6.5 -10.5 5.8 -3.5 0 0 Z" transform="rotate(68)"/>
          <path d="M0 0 C-5.8 -3.5 -6.5 -10.5 -2.2 -13.2 Q0 -14.5 2.2 -13.2 C6.5 -10.5 5.8 -3.5 0 0 Z" transform="rotate(128)"/>
          <path d="M0 0 C-5.8 -3.5 -6.5 -10.5 -2.2 -13.2 Q0 -14.5 2.2 -13.2 C6.5 -10.5 5.8 -3.5 0 0 Z" transform="rotate(188)"/>
          <path d="M0 0 C-5.8 -3.5 -6.5 -10.5 -2.2 -13.2 Q0 -14.5 2.2 -13.2 C6.5 -10.5 5.8 -3.5 0 0 Z" transform="rotate(248)"/>
          <path d="M0 0 C-5.8 -3.5 -6.5 -10.5 -2.2 -13.2 Q0 -14.5 2.2 -13.2 C6.5 -10.5 5.8 -3.5 0 0 Z" transform="rotate(308)"/>
        </g>
        <g fill="{{COLOR}}" fill-opacity="0.28" stroke="{{COLOR}}" stroke-width="0.9">
          <path d="M0 0 C-4 -2.5 -4.2 -7.2 0 -8.8 C4.2 -7.2 4 -2.5 0 0 Z" transform="rotate(32)"/>
          <path d="M0 0 C-4 -2.5 -4.2 -7.2 0 -8.8 C4.2 -7.2 4 -2.5 0 0 Z" transform="rotate(104)"/>
          <path d="M0 0 C-4 -2.5 -4.2 -7.2 0 -8.8 C4.2 -7.2 4 -2.5 0 0 Z" transform="rotate(176)"/>
          <path d="M0 0 C-4 -2.5 -4.2 -7.2 0 -8.8 C4.2 -7.2 4 -2.5 0 0 Z" transform="rotate(248)"/>
          <path d="M0 0 C-4 -2.5 -4.2 -7.2 0 -8.8 C4.2 -7.2 4 -2.5 0 0 Z" transform="rotate(320)"/>
        </g>
        <circle cx="0" cy="0" r="2.2" fill="none" stroke="{{COLOR}}" stroke-width="1"/>
      </svg>`,
    },
    rose: {
      small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="1.05" stroke-linecap="round">
        <path d="M0 3 C-3.8 0.5 -3.5 -5.5 0 -10.5 C3.5 -5.5 3.8 0.5 0 3 Z" fill="{{COLOR}}" fill-opacity="0.2"/>
        <path d="M-2.6 -1.5 C-0.5 -4.5 1.5 -6.5 0 -10.5 M2.4 -2.5 Q0.2 -5.5 -1.2 -7.8 M0 3 L-4.8 1.5 M0 3 L4.8 1.5 M0 3 L0 6"/>
      </svg>`,
      middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="1.05" stroke-linecap="round">
        <path d="M0 3.5 C-5.2 1.5 -4.8 -5.5 0 -7.8 C4.8 -5.5 5.2 1.5 0 3.5 Z" fill="{{COLOR}}" fill-opacity="0.18"/>
        <ellipse cx="0" cy="-4.8" rx="3.4" ry="1.8"/>
        <path d="M-1.8 -4.8 A1.5 1.5 0 1 1 1.2 -3.9 M-2.2 2.2 C-6.5 1.2 -8.2 -2.8 -7.2 -5.5 C-5 -4.5 -4.2 -2 -3.8 0.2 M2.2 2.2 C6.5 1.2 8.2 -2.8 7.2 -5.5 C5 -4.5 4.2 -2 3.8 0.2 M0 3.5 L-4.5 4.5 M0 3.5 L4.5 4.5"/>
      </svg>`,
      big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="1" stroke-linecap="round">
        <g fill="{{COLOR}}" fill-opacity="0.14">
          <path d="M0 -2.2 C-5.8 -3.5 -8.2 -8.5 -4.6 -12 Q-2.2 -13.6 0 -14.8 Q2.2 -13.6 4.6 -12 C8.2 -8.5 5.8 -3.5 0 -2.2 Z"/>
          <path d="M0 -2.2 C-5.8 -3.5 -8.2 -8.5 -4.6 -12 Q-2.2 -13.6 0 -14.8 Q2.2 -13.6 4.6 -12 C8.2 -8.5 5.8 -3.5 0 -2.2 Z" transform="rotate(60)"/>
          <path d="M0 -2.2 C-5.8 -3.5 -8.2 -8.5 -4.6 -12 Q-2.2 -13.6 0 -14.8 Q2.2 -13.6 4.6 -12 C8.2 -8.5 5.8 -3.5 0 -2.2 Z" transform="rotate(120)"/>
          <path d="M0 -2.2 C-5.8 -3.5 -8.2 -8.5 -4.6 -12 Q-2.2 -13.6 0 -14.8 Q2.2 -13.6 4.6 -12 C8.2 -8.5 5.8 -3.5 0 -2.2 Z" transform="rotate(180)"/>
          <path d="M0 -2.2 C-5.8 -3.5 -8.2 -8.5 -4.6 -12 Q-2.2 -13.6 0 -14.8 Q2.2 -13.6 4.6 -12 C8.2 -8.5 5.8 -3.5 0 -2.2 Z" transform="rotate(240)"/>
          <path d="M0 -2.2 C-5.8 -3.5 -8.2 -8.5 -4.6 -12 Q-2.2 -13.6 0 -14.8 Q2.2 -13.6 4.6 -12 C8.2 -8.5 5.8 -3.5 0 -2.2 Z" transform="rotate(300)"/>
        </g>
        <g fill="{{COLOR}}" fill-opacity="0.2" stroke-width="0.95">
          <path d="M0 -1.5 C-4.5 -2.5 -5.6 -7.2 -2.4 -9.4 L0 -10.4 L2.4 -9.4 C5.6 -7.2 4.5 -2.5 0 -1.5 Z" transform="rotate(20)"/>
          <path d="M0 -1.5 C-4.5 -2.5 -5.6 -7.2 -2.4 -9.4 L0 -10.4 L2.4 -9.4 C5.6 -7.2 4.5 -2.5 0 -1.5 Z" transform="rotate(92)"/>
          <path d="M0 -1.5 C-4.5 -2.5 -5.6 -7.2 -2.4 -9.4 L0 -10.4 L2.4 -9.4 C5.6 -7.2 4.5 -2.5 0 -1.5 Z" transform="rotate(164)"/>
          <path d="M0 -1.5 C-4.5 -2.5 -5.6 -7.2 -2.4 -9.4 L0 -10.4 L2.4 -9.4 C5.6 -7.2 4.5 -2.5 0 -1.5 Z" transform="rotate(236)"/>
          <path d="M0 -1.5 C-4.5 -2.5 -5.6 -7.2 -2.4 -9.4 L0 -10.4 L2.4 -9.4 C5.6 -7.2 4.5 -2.5 0 -1.5 Z" transform="rotate(308)"/>
        </g>
        <path d="M4.2 0 A4.2 4.2 0 1 1 -3.8 1.8 M-2.3 0 A2.3 2.3 0 1 1 1.8 -1.4"/>
      </svg>`,
    },
    star: {
      small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <polygon points="0,-5.2 0.87,-0.5 4.5,2.6 0,1 -4.5,2.6 -0.87,-0.5" fill="{{COLOR}}" fill-opacity="0.42" stroke="{{COLOR}}" stroke-width="0.85"/>
        <circle cx="0" cy="0" r="1.2" fill="{{COLOR}}"/>
      </svg>`,
      middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <polygon points="0,-8 1.3,-1.3 8,0 1.3,1.3 0,8 -1.3,1.3 -8,0 -1.3,-1.3" fill="{{COLOR}}" fill-opacity="0.42" stroke="{{COLOR}}" stroke-width="0.95"/>
        <circle cx="0" cy="0" r="1.7" fill="{{COLOR}}"/>
      </svg>`,
      big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <polygon points="0,-10.5 1.4,-1.9 10,-3.2 2.3,0.7 6.2,8.5 0,2.4 -6.2,8.5 -2.3,0.7 -10,-3.2 -1.4,-1.9" fill="{{COLOR}}" fill-opacity="0.42" stroke="{{COLOR}}" stroke-width="0.95"/>
        <circle cx="0" cy="0" r="2.2" fill="{{COLOR}}"/>
      </svg>`,
    },
    petal: {
      small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 4 C-3.2 0 -2.6 -5.5 0 -8 C2.6 -5.5 3.2 0 0 4 Z" fill="{{COLOR}}" fill-opacity="0.26" stroke="{{COLOR}}" stroke-width="0.95"/>
      </svg>`,
      middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 4 C-3.2 0 -2.6 -5.5 0 -8 C2.6 -5.5 3.2 0 0 4 Z" fill="{{COLOR}}" fill-opacity="0.26" stroke="{{COLOR}}" stroke-width="0.95"/>
      </svg>`,
      big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="1" stroke-linecap="round">
        <path d="M0 4 C-3.8 0.5 -4.2 -4.5 -1.8 -7 L0 -8.5 L1.8 -7 C4.2 -4.5 3.8 0.5 0 4 Z" fill="{{COLOR}}" fill-opacity="0.2"/>
      </svg>`,
    },
    heart: {
      small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 3.0 C-2.1 1.2 -3.6 -0.3 -3.6 -1.9 C-3.6 -3.2 -2.5 -4.1 -1.3 -4.1 C-0.6 -4.1 -0.1 -3.7 0 -3.2 C0.1 -3.7 0.6 -4.1 1.3 -4.1 C2.5 -4.1 3.6 -3.2 3.6 -1.9 C3.6 -0.3 2.1 1.2 0 3.0 Z" fill="{{COLOR}}" fill-opacity="0.28" stroke="{{COLOR}}" stroke-width="0.85" stroke-linejoin="round"/>
      </svg>`,
      middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 4.3 C-3.2 1.7 -5.2 -0.4 -5.2 -2.7 C-5.2 -4.5 -3.7 -5.9 -1.9 -5.9 C-0.9 -5.9 -0.2 -5.3 0 -4.5 C0.2 -5.3 0.9 -5.9 1.9 -5.9 C3.7 -5.9 5.2 -4.5 5.2 -2.7 C5.2 -0.4 3.2 1.7 0 4.3 Z" fill="{{COLOR}}" fill-opacity="0.24" stroke="{{COLOR}}" stroke-width="0.85" stroke-linejoin="round"/>
      </svg>`,
      big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 6.0 C-4.4 2.4 -7.2 -0.5 -7.2 -3.7 C-7.2 -6.3 -5.1 -8.1 -2.7 -8.1 C-1.2 -8.1 -0.3 -7.3 0 -6.3 C0.3 -7.3 1.2 -8.1 2.7 -8.1 C5.1 -8.1 7.2 -6.3 7.2 -3.7 C7.2 -0.5 4.4 2.4 0 6.0 Z" fill="{{COLOR}}" fill-opacity="0.2" stroke="{{COLOR}}" stroke-width="0.9" stroke-linejoin="round"/>
      </svg>`,
    },
  };

  private static isFlower = (symbol: BRFocalSymbol): boolean => symbol === 'bloom' || symbol === 'rose';

  private static getAnchorPos (inst: BRFocalInstance, fontScale: number): { cx: number; cy: number } {
    const preset = SYMBOL_CFG[inst.symbol][inst.size];
    const cx = inst.x + (inst.alignRightEdge ? inst.charWidth + preset.offsetX * fontScale : inst.charWidth * 0.5);
    const cy = inst.y + preset.offsetY * fontScale;

    return { cx, cy };
  }

  private static getFocalSprite (
      symbol: Exclude<BRFocalSymbol, 'tear'>,
      size: BRFocalSize,
      color: string
  ): BRFocalSprite {
    const _CFG = CFG.SPRITE;
    const dpr = brDict['DPR'] || 1;
    const isMobile = BRAccentsBase.isMobileViewport();
    const key = `${ symbol }_${ size }_${ color }_${ dpr }_${ isMobile ? 'm' : 'd' }`;
    const cached = this.spriteCache.get(key);

    if (cached) {
      return cached;
    }

    const pxSize = Math.ceil(SPRITE_SIZE * dpr);
    const canvas = document.createElement('canvas');

    canvas.width = pxSize;
    canvas.height = pxSize;

    const sprite: BRFocalSprite = { canvas, size: SPRITE_SIZE };
    const rawSvg = this.SVG_SHAPES[symbol][size].replace(/{{COLOR}}/g, color);
    const img = new Image();

    this.spriteCache.set(key, sprite);
    img.onload = () => {
      const sCtx = canvas.getContext('2d')!;
      sCtx.scale(dpr, dpr);

      if (symbol !== 'rose' && !(symbol === 'petal' && size === 'big')) {
        const blurRatio = isMobile ? _CFG.mobileBlurRatio : 1;
        const baseBlur = symbol === 'star' && size === 'small' ? _CFG.smallStarBlur : _CFG.defaultBlur;

        sCtx.shadowColor = color;
        sCtx.shadowBlur = baseBlur * blurRatio;
      }

      sCtx.drawImage(img, 0, 0, SPRITE_SIZE, SPRITE_SIZE);
    };
    img.src = `data:image/svg+xml;utf8,${ encodeURIComponent(rawSvg) }`;

    return sprite;
  }

  private static drawPetal (
      ctx: BRContext,
      color: string,
      inst: BRFocalInstance,
      cx: number,
      cy: number,
      sizeMult: number
  ): void {
    const _CFG = CFG.PETALS;
    const petals = inst.petals;
    if (!petals || inst.progress <= _CFG.startRatio) {

      return;
    }
    const petalSize: BRFocalSize = inst.symbol === 'rose' ? 'big' : 'middle';
    const sprite = this.getFocalSprite('petal', petalSize, color);
    const preset = SYMBOL_CFG.petal[inst.size];
    const baseT = (inst.progress - _CFG.startRatio) / (1 - _CFG.startRatio);
    for (let i = 0; i < petals.length; i++) {
      const pt = petals[i];
      const lt = BRAccentsBase.clamp01((baseT - pt.delay) / (1 - pt.delay));
      if (lt <= 0 || lt >= 1) {
        continue;
      }
      const ease = BRAccentsBase.easeOutQuad(lt);
      const swayX = Math.sin(lt * Math.PI * _CFG.swayFreq + pt.swayPhase) * _CFG.swayAmp * lt;
      const px = cx + preset.offsetX + pt.vx * ease + swayX;
      const py = cy + preset.offsetY + pt.vy * ease + _CFG.gravity * lt * lt;
      const alpha = Math.min(1, lt * _CFG.fadeInSpeed) * (1 - lt);
      const scale = pt.scale * sizeMult * (1 - lt * _CFG.scaleShrink);
      if (alpha <= CFG.MIN_ALPHA) {
        continue;
      }
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(pt.rotStart + pt.rotSpeed * lt);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;
      ctx.drawImage(sprite.canvas, -sprite.size * 0.5, -sprite.size * 0.5, sprite.size, sprite.size);
      ctx.restore();
    }
  }

  private static drawTear (ctx: BRContext, cfg: BREngineConfig, inst: BRFocalInstance): void {
    const _CFG = CFG.TEAR;
    const p = inst.progress;
    const fontScale = BRAccentsBase.getFontScale(ctx.font);
    const { cx: anchorX, cy: topY } = this.getAnchorPos(inst, fontScale);
    const bottomLineY = inst.y + _CFG.bottomLineOffsetY * fontScale;
    const dropDist = bottomLineY - topY;
    const isMobile = BRAccentsBase.isMobileViewport();
    const dotBlur = inst.size === 'small'
        ? (isMobile ? _CFG.dotBlur.smallMobile : _CFG.dotBlur.smallDesktop)
        : (isMobile ? _CFG.dotBlur.defaultMobile : _CFG.dotBlur.defaultDesktop);
    const glowDot = BRAccentsBase.getGlowDot(cfg.accentColor, dotBlur);
    const baseRadius = _CFG.radius[inst.size] * fontScale;
    const swellEnd = _CFG.swellEnd[inst.size];
    const fallEnd = _CFG.fallEnd[inst.size];

    ctx.save();
    ctx.strokeStyle = cfg.accentColor;
    ctx.fillStyle = cfg.accentColor;
    ctx.shadowColor = cfg.accentColor;
    ctx.shadowBlur = (inst.size === 'small' ? _CFG.glowBlur.small : _CFG.glowBlur.default) * (isMobile ? _CFG.mobileBlurRatio : 1);

    if (p < swellEnd) {
      const t = p / swellEnd;
      const swell = BRAccentsBase.easeOutCubic(t);
      const sparkAlpha = Math.sin(t * Math.PI * _CFG.swellArcRatio);

      if (inst.size === 'small') {
        this.renderTinySpark(ctx, glowDot, anchorX, topY + _CFG.puddleBaseRx, _CFG.smallSwellBase + swell * _CFG.smallSwellGrow, sparkAlpha);
      } else {
        BRAccentsBase.drawGlowDot(ctx, glowDot, anchorX, topY + _CFG.puddleBaseRx, _CFG.swellDotBase + swell * (baseRadius * _CFG.swellDotScale), sparkAlpha);
      }

      if (inst.size !== 'small' && t > _CFG.dropSpawnThreshold) {
        const dropT = (t - _CFG.dropSpawnThreshold) / (1 - _CFG.dropSpawnThreshold);
        const r = baseRadius * BRAccentsBase.easeOutQuad(dropT);
        const stretch = 1 + dropT * _CFG.dropSwellStretch;
        this.renderHollowTear(ctx, anchorX, topY + r * stretch * _CFG.dropOffsetYFactor, r, stretch, dropT);
      }
    }
    if (p >= swellEnd && p <= fallEnd) {
      const fallT = (p - swellEnd) / (fallEnd - swellEnd);
      const gravity = inst.size === 'big' ? Math.pow(fallT, _CFG.bigGravityPower) : fallT * fallT;
      const curY = topY + _CFG.fallStartOffsetY + gravity * dropDist;
      const alpha = 1 - Math.max(0, (fallT - _CFG.fallFadeStart) / _CFG.fallFadeWindow);

      if (fallT > _CFG.trailMinT) {
        const trailLen = Math.min(_CFG.trailMaxLen, gravity * dropDist * _CFG.trailDistRatio);
        const grad = ctx.createLinearGradient(anchorX, curY - trailLen, anchorX, curY);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(1, cfg.accentColor);
        ctx.save();
        ctx.globalAlpha = alpha * _CFG.trailAlpha[inst.size];
        ctx.strokeStyle = grad;
        ctx.lineWidth = inst.size === 'big' ? _CFG.trailWidth.big : _CFG.trailWidth.default;
        ctx.beginPath();
        ctx.moveTo(anchorX, curY - trailLen);
        ctx.lineTo(anchorX, curY - _CFG.trailEndPadY);
        ctx.stroke();
        ctx.restore();
      }

      if (inst.size === 'small') {
        this.renderTinySpark(ctx, glowDot, anchorX, curY, _CFG.smallFallSize, alpha);
      } else {
        const stretchGrow = inst.size === 'big' ? _CFG.fallStretchGrow.big : _CFG.fallStretchGrow.default;
        const stretch = _CFG.fallBaseStretch + fallT * stretchGrow;
        this.renderHollowTear(ctx, anchorX, curY, baseRadius * (1 - fallT * _CFG.fallRadiusShrink), stretch, alpha);
      }
    }

    const puddleStart = fallEnd - _CFG.puddleOverlap;

    if (p >= puddleStart) {
      const puddleT = BRAccentsBase.clamp01((p - puddleStart) / (1 - puddleStart));
      const ease = BRAccentsBase.easeOutQuad(puddleT);
      const maxRx = _CFG.puddleMaxRx[inst.size] * fontScale;
      const maxRy = _CFG.puddleMaxRy[inst.size] * fontScale;
      ctx.globalAlpha = _CFG.puddleOuterAlpha * (1 - ease);
      ctx.lineWidth = _CFG.puddleLineWidth;
      ctx.beginPath();
      ctx.ellipse(anchorX, bottomLineY + _CFG.puddleOffsetY, _CFG.puddleBaseRx + ease * maxRx, _CFG.puddleBaseRy + ease * maxRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (puddleT > _CFG.puddleInnerDelay) {
        const innerEase = BRAccentsBase.easeOutQuad((puddleT - _CFG.puddleInnerDelay) / (1 - _CFG.puddleInnerDelay));
        ctx.globalAlpha = _CFG.puddleInnerAlpha * (1 - innerEase);
        ctx.beginPath();
        ctx.ellipse(
            anchorX,
            bottomLineY + _CFG.puddleOffsetY,
            _CFG.puddleInnerBaseRx + innerEase * (maxRx * _CFG.puddleInnerScale),
            _CFG.puddleInnerBaseRy + innerEase * (maxRy * _CFG.puddleInnerScale),
            0,
            0,
            Math.PI * 2
        );
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private static renderTinySpark (
      ctx: BRContext,
      glowDot: { canvas: HTMLCanvasElement; size: number },
      cx: number,
      cy: number,
      size: number,
      alpha: number
  ): void {
    const _CFG = CFG.SPARK;
    if (alpha <= CFG.MIN_ALPHA) {
      return;
    }

    BRAccentsBase.drawGlowDot(ctx, glowDot, cx, cy, size * _CFG.dotScale, alpha * _CFG.dotAlpha);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = _CFG.lineWidth;
    ctx.beginPath();
    ctx.moveTo(cx - size * _CFG.armX, cy);
    ctx.lineTo(cx + size * _CFG.armX, cy);
    ctx.moveTo(cx, cy - size * _CFG.armY);
    ctx.lineTo(cx, cy + size * _CFG.armY);
    ctx.stroke();
    ctx.restore();
  }

  private static renderHollowTear (
      ctx: BRContext,
      cx: number,
      bottomY: number,
      radius: number,
      stretch: number,
      alpha: number
  ): void {
    const _CFG = CFG.HOLLOW_TEAR;

    if (radius <= CFG.MIN_RADIUS || alpha <= CFG.MIN_ALPHA) {
      return;
    }

    const topY = bottomY - radius * (_CFG.heightRatio * stretch);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.bezierCurveTo(
        cx + radius * _CFG.neckControlX,
        topY + radius * _CFG.neckControlY * stretch,
        cx + radius,
        bottomY - radius * _CFG.bulbControlY,
        cx,
        bottomY
    );
    ctx.bezierCurveTo(
        cx - radius,
        bottomY - radius * _CFG.bulbControlY,
        cx - radius * _CFG.neckControlX,
        topY + radius * _CFG.neckControlY * stretch,
        cx,
        topY
    );
    ctx.closePath();
    ctx.globalAlpha = alpha * _CFG.fillAlpha;
    ctx.fill();
    ctx.globalAlpha = alpha * _CFG.strokeAlpha;
    ctx.lineWidth = _CFG.strokeWidth;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = _CFG.glintWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, bottomY - radius * _CFG.glintCenterY, radius * _CFG.glintRadius, _CFG.glintStartAngle, _CFG.glintEndAngle);
    ctx.stroke();
    ctx.restore();
  }

  private static drawSprite (
      ctx: BRContext,
      sprite: BRFocalSprite,
      cx: number,
      cy: number,
      angle: number,
      scaleX: number,
      scaleY: number,
      alpha: number
  ): void {
    if (alpha <= CFG.MIN_ALPHA || Math.abs(scaleX) <= CFG.MIN_SCALE) {
      return;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scaleX, scaleY);
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite.canvas, -sprite.size * 0.5, -sprite.size * 0.5, sprite.size, sprite.size);
    ctx.restore();
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================
  public static get hasActive (): boolean {
    return this._instances.length > 0;
  }

  public static reset (cfg: BREngineConfig, prerender: boolean = true): void {
    this._instances = [];

    if (prerender) {
      this.preload(cfg.accentColor);
    }
  }

  public static trigger (
      symbol: BRFocalSymbol,
      size: BRFocalSize,
      x: number,
      y: number,
      charWidth: number,
      alignRightEdge: boolean
  ): void {
    this._instances.push(this.createInstance(symbol, size, x, y, charWidth, alignRightEdge));
  }

  public static updateAndDraw (ctx: BRContext, cfg: BREngineConfig, dt: number): void {
    if (this._instances.length === 0) {
      return;
    }

    ctx.save();
    this._instances = this._instances.filter(inst => {
      if (dt > 0) {
        inst.progress = Math.min(1, inst.progress + dt / inst.duration);
      }
      this.draw(ctx, cfg, inst);
      return inst.progress < 1;
    });
    ctx.restore();
  }

  public static preload (color: string = brDict['ACCENT']): void {
    const symbols: Array<Exclude<BRFocalSymbol, 'tear'>> = ['bloom', 'rose', 'star', 'petal', 'heart'];
    const sizes: BRFocalSize[] = ['small', 'middle', 'big'];

    for (const sym of symbols) {
      for (const sz of sizes) {
        this.getFocalSprite(sym, sz, color);
      }
    }
  }

  public static createInstance (
      symbol: BRFocalSymbol,
      size: BRFocalSize,
      x: number,
      y: number,
      charWidth: number,
      alignRightEdge: boolean
  ): BRFocalInstance {
    const _CFG = CFG.SPAWN;
    const idx = this.instanceCounter++;
    const preset = SYMBOL_CFG[symbol][size];
    const tempoJitter = _CFG.tempoBase + ((idx * _CFG.tempoStepPrime) % _CFG.tempoBuckets) * _CFG.tempoStep;

    return {
      symbol,
      size,
      x,
      y,
      charWidth,
      alignRightEdge,
      progress: 0,
      duration: Math.round((preset.duration ?? CFG.SPRITE.duration) * tempoJitter),
      swayPhase: idx * _CFG.swayPhaseStep,
      baseTilt: _CFG.tiltPattern[idx % _CFG.tiltPattern.length],
      spinDir: idx % 2 === 0 ? 1 : -1,
      flipX: preset.allowFlipX && (idx % 2 === 1) ? -1 : 1,
      flipY: preset.allowFlipY && ((idx >> 1) % 2 === 1) ? -1 : 1,
      petals: BRAccentsFocal.isFlower(symbol) ? this.createPetals(size) : undefined,
    };
  }

  private static createPetals (size: BRFocalSize): BRFocalPetal[] {
    const _CFG = CFG.PETALS;
    const count = _CFG.count[size];
    const petals: BRFocalPetal[] = [];

    for (let i = 0; i < count; i++) {
      const spread = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
      const jitter = (Math.random() - 0.5) * 0.35;

      petals.push({
        vx: (spread + jitter) * _CFG.vxRange,
        vy: -_CFG.vyUpMin - Math.random() * _CFG.vyRange,
        rotStart: (Math.random() - 0.5) * Math.PI,
        rotSpeed: (Math.random() - 0.5) * 2 * _CFG.rotSpeedRange,
        swayPhase: Math.random() * Math.PI * 2,
        scale: _CFG.scaleMin + Math.random() * _CFG.scaleRange,
        delay: Math.random() * _CFG.maxDelay,
      });
    }

    return petals;
  }

  public static draw (ctx: BRContext, cfg: BREngineConfig, inst: BRFocalInstance): void {
    if (inst.symbol === 'tear') {
      this.drawTear(ctx, cfg, inst);
      return;
    }

    const p = inst.progress;
    const fontScale = BRAccentsBase.getFontScale(ctx.font);
    const preset = SYMBOL_CFG[inst.symbol][inst.size];
    const { cx, cy } = this.getAnchorPos(inst, fontScale);
    const isFlower = BRAccentsFocal.isFlower(inst.symbol);
    const isMobileScaled = BRAccentsBase.isMobileViewport() && (isFlower || inst.symbol === 'heart');
    const sizeMult = isMobileScaled ? CFG.SPRITE.mobileFlowerScale : 1;
    let alpha: number;
    let scale: number;
    let angle: number;

    if (inst.symbol === 'star') {
      const _CFG = CFG.STAR_ANIM;
      const pulse = Math.sin(p * Math.PI);
      const twinkle = _CFG.twinkleBase + _CFG.twinkleAmp * Math.sin(p * Math.PI * _CFG.twinkleFreq + inst.swayPhase);

      alpha = pulse;
      scale = (_CFG.scaleMin + _CFG.scaleGrow * BRAccentsBase.easeOutCubic(Math.min(1, p * _CFG.growSpeed))) * twinkle;
      angle = inst.baseTilt + p * _CFG.spinSpeed * inst.spinDir;
    } else if (inst.symbol === 'heart') {
      const _CFG = CFG.HEART_ANIM;
      const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
      const closeT = BRAccentsBase.clamp01((p - _CFG.fadeStart) / _CFG.fadeDur);
      const fadeOut = 1 - BRAccentsBase.easeOutQuad(closeT);

      alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
      scale = openEase * (1 - (1 - _CFG.shrinkEndScale) * BRAccentsBase.easeOutQuad(closeT));
      angle = inst.baseTilt * _CFG.tiltScale + Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * (preset.swayAmp ?? 0) * openEase;
    } else {
      const _CFG = CFG.FLOWER_ANIM;
      const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
      const fadeOut = 1 - BRAccentsBase.easeOutQuad(BRAccentsBase.clamp01((p - _CFG.fadeStart) / _CFG.fadeDur));
      const tiltBase = inst.symbol === 'rose' && inst.size === 'big' ? inst.baseTilt * _CFG.bigRoseTiltScale : inst.baseTilt;

      alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
      scale = openEase * (1 - _CFG.witherShrink * (1 - fadeOut));
      angle = tiltBase + Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * (preset.swayAmp ?? 0) * openEase * openEase;
    }

    const sprite = this.getFocalSprite(inst.symbol, inst.size, cfg.accentColor);
    const baseScaleX = sizeMult * inst.flipX;
    const baseScaleY = sizeMult * inst.flipY;

    this.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);

    if (isFlower) {
      this.drawPetal(ctx, cfg.accentColor, inst, cx, cy, sizeMult);
    }

    if (inst.symbol === 'heart') {
      for (const halo of CFG.HEART_ANIM.halos) {
        const ht = BRAccentsBase.clamp01((p - halo.start) / halo.dur);

        if (ht <= 0 || ht >= 1) {
          continue;
        }

        const haloScale = 1 + BRAccentsBase.easeOutQuad(ht) * halo.expand;
        const haloAlpha = Math.sin(ht * Math.PI) * halo.peak;

        this.drawSprite(ctx, sprite, cx, cy, angle, haloScale * baseScaleX, haloScale * baseScaleY, haloAlpha);
      }
    }
  }
}
