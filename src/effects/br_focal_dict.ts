import { BRFocalSize, BRFocalSymbol } from '../types';

interface BRFocalPreset {
  offsetX: number;
  offsetY: number;
  duration?: number;
  swayAmp?: number;
  allowFlipX?: boolean;
  allowFlipY?: boolean;
}
export const BR_FOCAL_SYM_CFG: Record<BRFocalSymbol, Record<BRFocalSize, BRFocalPreset>> = {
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
  tulip: {
    small: { offsetX: 1.5, offsetY: -21, duration: 1350, swayAmp: 0.1, allowFlipX: true },
    middle: { offsetX: 2.5, offsetY: -23, duration: 1600, swayAmp: 0.08, allowFlipX: true },
    big: { offsetX: 3.5, offsetY: -25, duration: 1850, swayAmp: 0.06, allowFlipX: true },
  },
  butterfly: {
    small: { offsetX: 0.5, offsetY: -16, duration: 1500, swayAmp: 0.08, allowFlipX: true },
    middle: { offsetX: 2.0, offsetY: -17, duration: 1800, swayAmp: 0.07, allowFlipX: true },
    big: { offsetX: 2.8, offsetY: -18, duration: 2150, swayAmp: 0.06, allowFlipX: true },
  },
  vine: {
    small: { offsetX: 0, offsetY: -20, duration: 1500, swayAmp: 0.09, allowFlipX: true },
    middle: { offsetX: 0, offsetY: -21, duration: 1750, swayAmp: 0.08, allowFlipX: true },
    big: { offsetX: 0, offsetY: -22, duration: 2050, swayAmp: 0.07, allowFlipX: true },
  },
  leaf: {
    small: { offsetX: 0, offsetY: 0, allowFlipX: true },
    middle: { offsetX: 0, offsetY: 0, allowFlipX: true },
    big: { offsetX: 0, offsetY: 0, allowFlipX: true },
  },
  maple: {
    small: { offsetX: 0.8, offsetY: -17, duration: 1450, swayAmp: 0.14, allowFlipX: true },
    middle: { offsetX: 2.0, offsetY: -18, duration: 1750, swayAmp: 0.12, allowFlipX: true },
    big: { offsetX: 2.8, offsetY: -19, duration: 2050, swayAmp: 0.1, allowFlipX: true },
  },
  snowflake: {
    small: { offsetX: 0.5, offsetY: -16, duration: 1400, swayAmp: 0.05, allowFlipX: true, allowFlipY: true },
    middle: { offsetX: 2.0, offsetY: -17, duration: 1700, swayAmp: 0.04, allowFlipX: true, allowFlipY: true },
    big: { offsetX: 2.8, offsetY: -18, duration: 2050, swayAmp: 0.03, allowFlipX: true, allowFlipY: true },
  },
  melody: {
    small: { offsetX: 1.5, offsetY: -17, duration: 1450, swayAmp: 0.06, allowFlipX: false },
    middle: { offsetX: 2.2, offsetY: -18, duration: 1700, swayAmp: 0.05, allowFlipX: false },
    big: { offsetX: 2.8, offsetY: -19, duration: 1950, swayAmp: 0.04, allowFlipX: false },
  },
};

export const  BR_FOCAL_SYM: Record<Exclude<BRFocalSymbol, 'tear'>, Record<BRFocalSize, string>> = {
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
  tulip: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="1.05" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 3.2 C-3.2 1.2 -3.4 -4.5 0 -10.5 C3.4 -4.5 3.2 1.2 0 3.2 Z" fill="{{COLOR}}" fill-opacity="0.24"/>
        <path d="M-1.5 1.8 C-1.8 -2.8 -0.8 -6.8 0 -10.5 C0.8 -6.8 1.8 -2.8 1.5 1.8"/>
        <path d="M0 3.2 L0 6.2"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="1.0" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 3.5 C-4.8 1.8 -5.4 -4.2 -3.4 -9.4 C-1.8 -7.8 -0.9 -6.2 0 -10.6 C0.9 -6.2 1.8 -7.8 3.4 -9.4 C5.4 -4.2 4.8 1.8 0 3.5 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
        <path d="M-1.8 2.6 C-2.4 -2.2 -1.2 -6.6 0 -10.6 C1.2 -6.6 2.4 -2.2 1.8 2.6"/>
        <path d="M0 3.5 L0 6.5"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 3.8 C-5.8 2.4 -8.2 -3.2 -6.6 -9.6 C-4.4 -8.4 -3.2 -6.5 -2.2 -3.2 C-2.8 -6.8 -1.6 -9.4 0 -11.8 C1.6 -9.4 2.8 -6.8 2.2 -3.2 C3.2 -6.5 4.4 -8.4 6.6 -9.6 C8.2 -3.2 5.8 2.4 0 3.8 Z" fill="{{COLOR}}" fill-opacity="0.2"/>
        <path d="M0 3.8 C-3.2 1.8 -3.4 -4.6 0 -11.8 C3.4 -4.6 3.2 1.8 0 3.8 Z" fill="{{COLOR}}" fill-opacity="0.16"/>
        <path d="M0 3.8 L0 7"/>
      </svg>`,
  },
  butterfly: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.85" stroke-linejoin="round">
        <path d="M0 -0.6 C-1.6 -3.8 -5.2 -4.8 -5.6 -2.2 C-5.9 -0.4 -3.2 0.4 -0.6 0.4 C-2.8 0.8 -4.4 2.2 -3.4 3.8 C-2.5 5.0 -0.8 3.2 0 1.2 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
        <path d="M0 -0.6 C1.6 -3.8 5.2 -4.8 5.6 -2.2 C5.9 -0.4 3.2 0.4 0.6 0.4 C2.8 0.8 4.4 2.2 3.4 3.8 C2.5 5.0 0.8 3.2 0 1.2 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
        <line x1="0" y1="-2.2" x2="0" y2="2.6" stroke-linecap="round"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.9" stroke-linejoin="round">
        <path d="M0 -0.8 C-2.4 -5.4 -7.6 -6.8 -8.2 -3.1 C-8.6 -0.5 -4.6 0.6 -0.8 0.6 C-4.0 1.1 -6.2 3.2 -4.8 5.4 C-3.5 7.2 -1.1 4.6 0 1.8 Z" fill="{{COLOR}}" fill-opacity="0.2"/>
        <path d="M0 -0.8 C2.4 -5.4 7.6 -6.8 8.2 -3.1 C8.6 -0.5 4.6 0.6 0.8 0.6 C4.0 1.1 6.2 3.2 4.8 5.4 C3.5 7.2 1.1 4.6 0 1.8 Z" fill="{{COLOR}}" fill-opacity="0.2"/>
        <line x1="0" y1="-3.0" x2="0" y2="3.6" stroke-linecap="round"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linejoin="round">
        <path d="M0 -1.0 C-3.2 -7.2 -10.2 -9.0 -11.0 -4.0 C-11.5 -0.6 -6.0 0.8 -1.0 0.8 C-5.2 1.4 -8.2 4.2 -6.4 7.2 C-4.6 9.5 -1.4 6.0 0 2.4 Z" fill="{{COLOR}}" fill-opacity="0.18"/>
        <path d="M0 -1.0 C3.2 -7.2 10.2 -9.0 11.0 -4.0 C11.5 -0.6 6.0 0.8 1.0 0.8 C5.2 1.4 8.2 4.2 6.4 7.2 C4.6 9.5 1.4 6.0 0 2.4 Z" fill="{{COLOR}}" fill-opacity="0.18"/>
        <circle cx="-5.6" cy="-3.2" r="1.05" fill="{{COLOR}}" fill-opacity="0.55" stroke="none"/>
        <circle cx="5.6" cy="-3.2" r="1.05" fill="{{COLOR}}" fill-opacity="0.55" stroke="none"/>
        <line x1="0" y1="-4.0" x2="0" y2="4.8" stroke-linecap="round"/>
      </svg>`,
  },
  leaf: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 3.2 C-2.6 0.6 -2.4 -4.2 0 -6.4 C2.4 -4.2 2.6 0.6 0 3.2 Z" fill="{{COLOR}}" fill-opacity="0.28" stroke="{{COLOR}}" stroke-width="0.9"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48">
        <path d="M0 3.8 C-3.2 0.8 -3.0 -5.0 0 -7.6 C3.0 -5.0 3.2 0.8 0 3.8 Z" fill="{{COLOR}}" fill-opacity="0.26" stroke="{{COLOR}}" stroke-width="0.9"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.9" stroke-linejoin="round">
        <path d="M0 4.0 L-3.6 2.2 L-2.4 0.2 L-5.2 -1.6 L-2.6 -3.2 L-3.2 -5.6 L0 -4.4 L3.2 -5.6 L2.6 -3.2 L5.2 -1.6 L2.4 0.2 L3.6 2.2 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
      </svg>`,
  },
  vine: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-9 1.5 Q-1 -2.2 9 1.2"/>
        <path d="M-3.5 0.0 C-6.8 -0.6 -8.6 -3.8 -6.6 -5.8 C-4.0 -5.0 -3.0 -2.4 -3.5 0.0 Z" fill="{{COLOR}}" fill-opacity="0.26"/>
        <path d="M3.2 -0.2 C6.4 -1.2 8.8 0.8 7.6 3.4 C5.0 3.2 3.4 1.6 3.2 -0.2 Z" fill="{{COLOR}}" fill-opacity="0.26"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-12 1.8 Q-4 -2.5 3 0.2 T13 -1.0"/>
        <path d="M10.5 -0.8 C12.4 -2.8 14.2 -1.6 13.0 0.2" stroke-width="0.8"/>
        <path d="M-7.2 0.2 C-10.6 -0.2 -12.4 -3.2 -10.6 -5.4 C-8.0 -4.8 -6.8 -2.2 -7.2 0.2 Z" fill="{{COLOR}}" fill-opacity="0.24"/>
        <path d="M-0.5 -0.8 C1.6 -3.6 5.2 -4.6 6.8 -2.4 C4.8 -0.4 1.8 -0.2 -0.5 -0.8 Z" fill="{{COLOR}}" fill-opacity="0.28"/>
        <path d="M5.6 -0.2 C4.6 2.6 6.4 5.2 9.0 4.4 C9.2 1.8 7.6 0.2 5.6 -0.2 Z" fill="{{COLOR}}" fill-opacity="0.24"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <path d="M-15 2.4 C-8 -2.6 -2 1.8 5 -1.8 C10 -4.2 13 -1.2 16 1.6"/>
        <path d="M-13.5 1.6 C-15.4 0.2 -16.6 1.8 -15.2 3.0" stroke-width="0.8"/>
        <path d="M-7.5 -0.4 L-11.2 -2.0 L-10.0 -4.0 L-12.6 -5.8 L-9.8 -7.2 L-10.2 -9.6 L-7.4 -8.2 L-4.8 -9.4 L-5.2 -7.0 L-2.8 -5.4 L-5.2 -3.8 L-4.2 -1.8 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
        <path d="M5.8 -1.4 L2.4 -2.8 L3.4 -4.8 L1.0 -6.4 L3.6 -7.8 L3.2 -10.0 L5.8 -8.8 L8.4 -10.0 L8.0 -7.8 L10.6 -6.4 L8.2 -4.8 L9.2 -2.8 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
      </svg>`,
  },
  maple: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 3.0 L-3.6 2.2 L-2.8 0.4 L-5.6 -1.0 L-3.2 -2.4 L-3.8 -4.4 L-1.4 -3.6 L0 -6.4 L1.4 -3.6 L3.8 -4.4 L3.2 -2.4 L5.6 -1.0 L2.8 0.4 L3.6 2.2 Z" fill="{{COLOR}}" fill-opacity="0.26"/>
        <path d="M0 3.0 L0 5.4"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 4.0 L-5.0 3.0 L-3.8 0.6 L-7.8 -1.4 L-4.5 -3.2 L-5.2 -6.0 L-2.0 -4.8 L0 -8.8 L2.0 -4.8 L5.2 -6.0 L4.5 -3.2 L7.8 -1.4 L3.8 0.6 L5.0 3.0 Z" fill="{{COLOR}}" fill-opacity="0.22"/>
        <path d="M0 4.0 L0 7.2 M0 2.5 L-3.4 -1.2 M0 2.5 L3.4 -1.2" stroke-width="0.8"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <path d="M0 5.2 L-6.6 3.8 L-5.0 0.8 L-10.2 -1.8 L-5.8 -4.2 L-6.8 -7.8 L-2.6 -6.2 L0 -11.4 L2.6 -6.2 L6.8 -7.8 L5.8 -4.2 L10.2 -1.8 L5.0 0.8 L6.6 3.8 Z" fill="{{COLOR}}" fill-opacity="0.2"/>
        <path d="M0 5.2 L0 9.2 M0 3.4 L0 -7.2 M0 3.4 L-5.2 -1.6 M0 3.4 L5.2 -1.6" stroke-width="0.8"/>
      </svg>`,
  },
  snowflake: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.85" stroke-linecap="round">
        <path d="M0 -5.6 L0 5.6 M-4.85 -2.8 L4.85 2.8 M-4.85 2.8 L4.85 -2.8"/>
        <circle cx="0" cy="0" r="1.1" fill="{{COLOR}}"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.9" stroke-linecap="round">
        <path d="M0 -8.2 L0 8.2 M-7.1 -4.1 L7.1 4.1 M-7.1 4.1 L7.1 -4.1"/>
        <path d="M-1.8 -5.4 L0 -3.8 L1.8 -5.4 M-1.8 5.4 L0 3.8 L1.8 5.4 M-5.6 -1.1 L-3.3 -1.9 L-3.8 -4.2 M5.6 1.1 L3.3 1.9 L3.8 4.2 M-3.8 4.2 L-3.3 1.9 L-5.6 1.1 M3.8 -4.2 L3.3 -1.9 L5.6 -1.1" stroke-width="0.8"/>
        <circle cx="0" cy="0" r="1.4" fill="{{COLOR}}"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round">
        <path d="M0 -10.6 L0 10.6 M-9.2 -5.3 L9.2 5.3 M-9.2 5.3 L9.2 -5.3"/>
        <path d="M-2.2 -7.2 L0 -5.2 L2.2 -7.2 M-2.2 7.2 L0 5.2 L2.2 7.2 M-7.4 -1.6 L-4.5 -2.6 L-5.2 -5.6 M7.4 1.6 L4.5 2.6 L5.2 5.6 M-5.2 5.6 L-4.5 2.6 L-7.4 1.6 M5.2 -5.6 L4.5 -2.6 L7.4 -1.6" stroke-width="0.85"/>
        <polygon points="0,-2.4 2.1,-1.2 2.1,1.2 0,2.4 -2.1,1.2 -2.1,-1.2" fill="{{COLOR}}" fill-opacity="0.28"/>
      </svg>`,
  },
  melody: {
    small: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="-2.4" cy="2.6" rx="1.65" ry="1.15" transform="rotate(-18 -2.4 2.6)" fill="{{COLOR}}" fill-opacity="0.14"/>
        <line x1="-0.9" y1="2.2" x2="-0.9" y2="-4.6"/>
        <ellipse cx="2.6" cy="0.6" rx="1.65" ry="1.15" transform="rotate(-18 2.6 0.6)" fill="{{COLOR}}"/>
        <line x1="4.1" y1="0.2" x2="4.1" y2="-6.6"/>
      </svg>`,
    middle: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="-3.0" cy="3.2" rx="1.85" ry="1.3" transform="rotate(-18 -3.0 3.2)" fill="{{COLOR}}" fill-opacity="0.14"/>
        <path d="M-1.3 2.8 L-1.3 -5.4 C0.4 -4.6 1.2 -3.2 0.8 -1.6"/>
        <ellipse cx="3.0" cy="0.8" rx="1.85" ry="1.3" transform="rotate(-18 3.0 0.8)" fill="{{COLOR}}"/>
        <path d="M4.7 0.4 L4.7 -7.8 C6.4 -7.0 7.2 -5.6 6.8 -4.0"/>
      </svg>`,
    big: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -24 48 48" fill="none" stroke="{{COLOR}}" stroke-width="0.95" stroke-linecap="round" stroke-linejoin="round">
        <ellipse cx="-3.6" cy="3.6" rx="2.05" ry="1.4" transform="rotate(-18 -3.6 3.6)" fill="{{COLOR}}" fill-opacity="0.14"/>
        <ellipse cx="3.6" cy="1.0" rx="2.05" ry="1.4" transform="rotate(-18 3.6 1.0)" fill="{{COLOR}}"/>
        <path d="M-1.7 3.2 L-1.7 -6.4 L5.5 -8.8 L5.5 0.6"/>
        <line x1="-1.7" y1="-4.4" x2="5.5" y2="-6.8" stroke-width="0.85"/>
      </svg>`,
  },
};

export const BR_FOCAL_CFG = {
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
    mobileScale: 0.7,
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

  BUTTERFLY_ANIM: {
    openEnd: 0.2,
    fadeInSpeed: 5,
    departStart: 0.56,
    departDur: 0.44,
    flapFreq: 11,
    flapMinScale: 0.28,
    flyDistMin: 18,
    flyDistRange: 20,
    flutterAmpMin: 2.5,
    flutterAmpRange: 3.5,
    flutterFreqMin: 2.5,
    flutterFreqRange: 2.0,
    tiltAmp: 0.14,
  },
  VINE_ANIM: {
    openEnd: 0.3,
    fadeStart: 0.56,
    fadeDur: 0.26,
    fadeInSpeed: 4.5,
    witherShrink: 0.08,
    swayFreq: 3.2,
    swayAmp: 0.025,
    grapeChance: 0.22,
  },

  MELODY_ANIM: {
    openEnd: 0.22,
    flyStart: 0.50,
    flyDur: 0.50,
    fadeInSpeed: 5.0,
    bounceLiftY: 4.5,
    bounceDur: 0.32,
    pulseAmp: 0.08,
    pulseFreq: 4.0,
    flyLiftY: 26,
    flyDriftX: 11,
    swayFreq: 3.2,
    swayXAmp: 3.2,
    tiltAmp: 0.12,
    halos: [
      { start: 0.16, dur: 0.30, expand: 0.58, peak: 0.62 },
      { start: 0.34, dur: 0.32, expand: 1.08, peak: 0.40 },
    ] as const,
  },
} as const;
