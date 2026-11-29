import { BRContext, BREngineConfig, BRFocalSize, BRFocalSymbol } from '../types.ts';
import { BRAccentsBase } from './br_accents_base.ts';
import { brDict } from '../br_dictionary.ts';

export interface BRFocalPreset {
  offsetX: number;
  offsetY: number;
  duration: number;
  swayAmp: number;
  allowFlipX?: boolean;
  allowFlipY?: boolean;
}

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
}

export interface BRFocalSprite {
  canvas: HTMLCanvasElement;
  size: number;
}

export const FOCAL_CONFIG: Record<BRFocalSymbol, Record<BRFocalSize, BRFocalPreset>> = {
  bloom: {
    small: { offsetX: 1.5, offsetY: -21, duration: 1750, swayAmp: 0.11, allowFlipX: true },
    middle: { offsetX: 3.0, offsetY: -23, duration: 2050, swayAmp: 0.09, allowFlipX: true },
    big: { offsetX: 4.0, offsetY: -25, duration: 2450, swayAmp: 0.07, allowFlipX: true },
  },
  rose: {
    small: { offsetX: 1.5, offsetY: -21, duration: 1850, swayAmp: 0.08, allowFlipX: true },
    middle: { offsetX: 2.5, offsetY: -23, duration: 2150, swayAmp: 0.06, allowFlipX: true },
    big: { offsetX: 4.0, offsetY: -25, duration: 2550, swayAmp: 0.04, allowFlipX: true },
  },
  star: {
    small: { offsetX: -0.5, offsetY: -14, duration: 1200, swayAmp: 0.05, allowFlipX: true, allowFlipY: true },
    middle: { offsetX: 2.2, offsetY: -16, duration: 1550, swayAmp: 0.04, allowFlipX: true, allowFlipY: true },
    big: { offsetX: 2.5, offsetY: -17, duration: 1950, swayAmp: 0.03, allowFlipX: true },
  },
  tear: {
    small: { offsetX: 1.5, offsetY: -14, duration: 1250, swayAmp: 0 },
    middle: { offsetX: 1.5, offsetY: -14, duration: 1750, swayAmp: 0 },
    big: { offsetX: 1.5, offsetY: -14, duration: 2650, swayAmp: 0 },
  },
};

export class BRAccentsFocal {
  private static instanceCounter = 0;
  private static spriteCache = new Map<string, BRFocalSprite>();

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
  };

  public static preload (color: string = '#ffe8a3'): void {
    const symbols: Array<Exclude<BRFocalSymbol, 'tear'>> = ['bloom', 'rose', 'star'];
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
    const idx = this.instanceCounter++;
    const preset = FOCAL_CONFIG[symbol][size];

    const tempoJitter = 0.88 + ((idx * 37) % 10) * 0.032;
    const tiltPattern = [-0.22, 0.18, -0.12, 0.26, -0.05];
    const baseTilt = tiltPattern[idx % tiltPattern.length];
    const flipX = preset.allowFlipX && (idx % 2 === 1) ? -1 : 1;
    const flipY = preset.allowFlipY && ((idx >> 1) % 2 === 1) ? -1 : 1;
    return {
      symbol,
      size,
      x,
      y,
      charWidth,
      alignRightEdge,
      progress: 0,
      duration: Math.round(preset.duration * tempoJitter),
      swayPhase: idx * 1.35,
      baseTilt,
      spinDir: idx % 2 === 0 ? 1 : -1,
      flipX,
      flipY,
    };
  }

  private static getAnchorPos (inst: BRFocalInstance): { cx: number; cy: number } {
    const preset = FOCAL_CONFIG[inst.symbol][inst.size];
    const cx = inst.x + (inst.alignRightEdge ? inst.charWidth + preset.offsetX : inst.charWidth * 0.5);
    const cy = inst.y + preset.offsetY;
    return { cx, cy };
  }

  private static getFocalSprite (
      symbol: Exclude<BRFocalSymbol, 'tear'>,
      size: BRFocalSize,
      color: string
  ): BRFocalSprite {
    const dpr = brDict['DPR'] || 1;
    const key = `${ symbol }_${ size }_${ color }_${ dpr }`;
    const cached = this.spriteCache.get(key);
    if (cached) {
      return cached;
    }
    const logicalSize = 54;
    const pxSize = Math.ceil(logicalSize * dpr);
    const canvas = document.createElement('canvas');
    canvas.width = pxSize;
    canvas.height = pxSize;
    const sprite: BRFocalSprite = { canvas, size: logicalSize };
    this.spriteCache.set(key, sprite);
    const rawSvg = this.SVG_SHAPES[symbol][size].replace(/{{COLOR}}/g, color);
    const img = new Image();
    img.onload = () => {
      const sCtx = canvas.getContext('2d')!;
      sCtx.scale(dpr, dpr);
      if (symbol !== 'rose') {
        sCtx.shadowColor = color;
        sCtx.shadowBlur = symbol === 'star' && size === 'small' ? 6 : 8;
      }
      sCtx.drawImage(img, 0, 0, logicalSize, logicalSize);
    };
    img.src = `data:image/svg+xml;utf8,${ encodeURIComponent(rawSvg) }`;
    return sprite;
  }

  private static drawTear (ctx: BRContext, color: string, inst: BRFocalInstance): void {
    const p = inst.progress;
    const { cx: anchorX, cy: topY } = this.getAnchorPos(inst);
    const bottomLineY = inst.y + 8;
    const dropDist = bottomLineY - topY;
    const glowDot = BRAccentsBase.getGlowDot(color, inst.size === 'small' ? 7 : 10);
    const baseRadius = inst.size === 'big' ? 4.2 : inst.size === 'middle' ? 3.2 : 1.3;
    const swellEnd = inst.size === 'big' ? 0.36 : inst.size === 'middle' ? 0.26 : 0.2;
    const fallEnd = inst.size === 'big' ? 0.82 : inst.size === 'middle' ? 0.72 : 0.62;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = inst.size === 'small' ? 5 : 8;
    if (p < swellEnd) {
      const t = p / swellEnd;
      const swell = BRAccentsBase.easeOutCubic(t);
      const sparkAlpha = Math.sin(t * Math.PI * 0.85);
      if (inst.size === 'small') {
        this.renderTinySpark(ctx, glowDot, anchorX, topY + 2, 1.1 + swell * 1.4, sparkAlpha);
      } else {
        BRAccentsBase.drawGlowDot(ctx, glowDot, anchorX, topY + 2, 1.2 + swell * (baseRadius * 0.55), sparkAlpha);
      }
      if (inst.size !== 'small' && t > 0.25) {
        const dropT = (t - 0.25) / 0.75;
        const r = baseRadius * BRAccentsBase.easeOutQuad(dropT);
        const stretch = 1 + dropT * 0.4;
        this.renderHollowTear(ctx, anchorX, topY + r * stretch * 1.35, r, stretch, dropT);
      }
    }
    if (p >= swellEnd && p <= fallEnd) {
      const fallT = (p - swellEnd) / (fallEnd - swellEnd);
      const gravity = inst.size === 'big' ? Math.pow(fallT, 1.65) : fallT * fallT;
      const curY = topY + 4 + gravity * dropDist;
      const alpha = 1 - Math.max(0, (fallT - 0.78) / 0.22);
      if (fallT > 0.1) {
        const trailLen = Math.min(18, gravity * dropDist * 0.55);
        const grad = ctx.createLinearGradient(anchorX, curY - trailLen, anchorX, curY);
        grad.addColorStop(0, 'transparent');
        grad.addColorStop(1, color);
        ctx.save();
        ctx.globalAlpha = alpha * (inst.size === 'big' ? 0.42 : inst.size === 'middle' ? 0.25 : 0.18);
        ctx.strokeStyle = grad;
        ctx.lineWidth = inst.size === 'big' ? 1.5 : 0.9;
        ctx.beginPath();
        ctx.moveTo(anchorX, curY - trailLen);
        ctx.lineTo(anchorX, curY - 2);
        ctx.stroke();
        ctx.restore();
      }
      if (inst.size === 'small') {
        this.renderTinySpark(ctx, glowDot, anchorX, curY, 1.8, alpha);
      } else {
        const stretch = 1.4 + fallT * (inst.size === 'big' ? 0.65 : 0.9);
        this.renderHollowTear(ctx, anchorX, curY, baseRadius * (1 - fallT * 0.15), stretch, alpha);
      }
    }
    const puddleStart = fallEnd - 0.05;
    if (p >= puddleStart) {
      const puddleT = BRAccentsBase.clamp01((p - puddleStart) / (1 - puddleStart));
      const ease = BRAccentsBase.easeOutQuad(puddleT);
      const maxRx = inst.size === 'big' ? 14 : inst.size === 'middle' ? 11 : 7.5;
      const maxRy = inst.size === 'big' ? 2.6 : inst.size === 'middle' ? 2.0 : 1.4;
      ctx.globalAlpha = 0.78 * (1 - ease);
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.ellipse(anchorX, bottomLineY + 4, 2 + ease * maxRx, 0.7 + ease * maxRy, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (puddleT > 0.22) {
        const innerEase = BRAccentsBase.easeOutQuad((puddleT - 0.22) / 0.78);
        ctx.globalAlpha = 0.48 * (1 - innerEase);
        ctx.beginPath();
        ctx.ellipse(anchorX, bottomLineY + 4, 1 + innerEase * (maxRx * 0.58), 0.4 + innerEase * (maxRy * 0.58), 0, 0, Math.PI * 2);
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
    if (alpha <= 0.01) {
      return;
    }
    BRAccentsBase.drawGlowDot(ctx, glowDot, cx, cy, size * 0.75, alpha * 0.85);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(cx - size * 1.4, cy);
    ctx.lineTo(cx + size * 1.4, cy);
    ctx.moveTo(cx, cy - size * 1.6);
    ctx.lineTo(cx, cy + size * 1.6);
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
    if (radius <= 0.2 || alpha <= 0.01) {
      return;
    }
    const topY = bottomY - radius * (1.85 * stretch);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.bezierCurveTo(cx + radius * 0.35, topY + radius * 0.8 * stretch, cx + radius, bottomY - radius * 0.9, cx, bottomY);
    ctx.bezierCurveTo(cx - radius, bottomY - radius * 0.9, cx - radius * 0.35, topY + radius * 0.8 * stretch, cx, topY);
    ctx.closePath();
    ctx.globalAlpha = alpha * 0.14;
    ctx.fill();
    ctx.globalAlpha = alpha * 0.95;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 1.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, bottomY - radius * 0.92, radius * 0.54, -0.25, 1.05);
    ctx.stroke();
    ctx.restore();
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static draw (ctx: BRContext, config: BREngineConfig, inst: BRFocalInstance): void {
    const color = config.accentColor || '#ffe8a3';
    if (inst.symbol === 'tear') {
      this.drawTear(ctx, color, inst);
      return;
    }
    const p = inst.progress;
    const preset = FOCAL_CONFIG[inst.symbol][inst.size];
    const { cx, cy } = this.getAnchorPos(inst);
    let alpha: number;
    let scale: number;
    let angle: number;
    if (inst.symbol === 'star') {
      const pulse = Math.sin(p * Math.PI);
      const twinkle = 0.88 + 0.12 * Math.sin(p * Math.PI * 5 + inst.swayPhase);
      alpha = pulse;
      scale = (0.35 + 0.65 * BRAccentsBase.easeOutCubic(Math.min(1, p * 2.5))) * twinkle;
      angle = inst.baseTilt + p * 0.32 * inst.spinDir;
    } else {
      const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / 0.45));
      const fadeOut = 1 - BRAccentsBase.easeOutQuad(BRAccentsBase.clamp01((p - 0.72) / 0.28));
      alpha = Math.min(1, p * 4) * fadeOut;
      scale = openEase * (1 - 0.22 * (1 - fadeOut));
      const tiltBase = inst.symbol === 'rose' && inst.size === 'big' ? inst.baseTilt * 0.45 : inst.baseTilt;
      angle = tiltBase + Math.sin(p * Math.PI * 2.4 + inst.swayPhase) * preset.swayAmp * openEase;
    }
    if (alpha <= 0.01 || scale <= 0.02) {
      return;
    }
    const sprite = this.getFocalSprite(inst.symbol, inst.size, color);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.scale(scale * inst.flipX, scale * inst.flipY);
    ctx.globalAlpha = alpha;
    ctx.drawImage(sprite.canvas, -sprite.size * 0.5, -sprite.size * 0.5, sprite.size, sprite.size);
    ctx.restore();
  }
}
