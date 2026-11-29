import { BRColor, BRContext, BRCtxMetrics, BREffectType, BREngineConfig, BRRGB } from '../types.ts';
import { brDict } from '../br_dictionary.ts';
import { BRUtils } from '../br_utils';

export interface BRFlowParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  waveAmp: number;
  waveFreq: number;
  phase: number;
  delayRatio: number;
  lifeWindow: number;
  alphaMax: number;
}

export interface BRMaskParticle {
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
  size: number;
  zigzagFreq: number;
  zigzagAmp: number;
  phase: number;
  delayRatio: number;
  pulseSpeed: number;
}

export interface BRWindGustParticle {
  startX: number;
  endX: number;
  baseY: number;
  size: number;
  waveAmp: number;
  waveFreq: number;
  phase: number;
  delayRatio: number;
  speedMulti: number;
  alphaMax: number;
}

export interface BRTextSprite {
  canvas: HTMLCanvasElement;
  glowCanvas: HTMLCanvasElement;
  padX: number;
  baselineY: number;
  width: number;
  height: number;
}

export interface BRRenderSegment {
  text: string;
  tag?: string;
  param?: string;
  type?: BREffectType;
  progress: number;
  duration: number;
  finishedAt?: number;
  totalWidth?: number;
  charWidths?: number[];
  syllableWidths?: number[];
  grains?: BRMaskParticle[];
  constellationLinks?: Array<[number, number]>;
  gusts?: BRWindGustParticle[];
  syllables?: string[];
  sprite?: BRTextSprite;
  flowParticles?: BRFlowParticle[];
}

export interface BRTextDrawOptions {
  x: number;
  y: number;
  rgb: BRRGB;
  alpha: number;
  glowColor?: BRColor;
  glowBlur?: number;
  scale?: number;
  pivotX?: number;
  pivotY?: number;
}

const CFG = {
  CORE_RADIUS: 4,
  DEFAULT_PIVOT_Y_OFFSET: 8,
  SPRITE_PAD_Y_RATIO: 0.9,
  MIN_OPACITY: 0.01,
  MIN_ALPHA: 0.005,
  DEFAULT_DOT_BLUR: 14,
  CHAR_REVEAL: {
    spreadRatio: 0.65,
    startOffset: 0,
    revealDur: 0.25,
  },
} as const;

export class BRAccentsBase {
  private static glowDotCache: Map<string, { canvas: HTMLCanvasElement; size: number }> = new Map();

  public static clamp01 (v: number): number {
    return Math.max(0, Math.min(1, v));
  }

  public static easeOutCubic (t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  public static easeOutQuad (t: number): number {
    return 1 - Math.pow(1 - t, 2);
  }

  public static fallbackText (
      ctx: BRContext,
      cfg: BREngineConfig,
      text: string,
      startX: number,
      y: number,
      rgb: BRRGB,
      alpha: number
  ): number {
    const width = ctx.measureText(text).width;

    this.drawStyledText(ctx, cfg, text, { x: startX, y, rgb, alpha });

    return width;
  }

  public static drawStyledText (ctx: BRContext, cfg: BREngineConfig, text: string, opts: BRTextDrawOptions): void {
    ctx.save();

    if (opts.scale !== undefined && opts.scale !== 1) {
      const px = opts.pivotX ?? opts.x;
      const py = opts.pivotY ?? opts.y - CFG.DEFAULT_PIVOT_Y_OFFSET;
      ctx.translate(px, py);
      ctx.scale(opts.scale, opts.scale);
      ctx.translate(-px, -py);
    }

    const [r, g, b] = opts.rgb;
    ctx.fillStyle = `rgba(${ r }, ${ g }, ${ b }, ${ opts.alpha })`;

    if (opts.glowBlur && opts.glowBlur > 0) {
      ctx.shadowColor = cfg.accentColor;
      ctx.shadowBlur = opts.glowBlur;
    } else {
      ctx.shadowBlur = 0;
    }

    ctx.fillText(text, opts.x, opts.y);
    ctx.restore();
  }

  public static createTextSprite (
      ctx: BRContext,
      cfg: BREngineConfig,
      metrix: BRCtxMetrics,
      text: string,
      glowBlur: number = brDict['SPRITE_GLOW_BLUR']
  ): BRTextSprite {
    ctx.font = metrix.font;
    ctx.letterSpacing = metrix.letterSpacing;

    const dpr = brDict['DPR'];
    const textWidth = Math.ceil(ctx.measureText(text).width);
    const fontSize = BRUtils.extractFontSize(metrix.font);

    const padX = brDict['SPRITE_PAD_X'];
    const padY = Math.ceil(fontSize * CFG.SPRITE_PAD_Y_RATIO);
    const width = Math.max(brDict['SPRITE_MIN_SIZE'], textWidth + padX * 2);
    const height = Math.max(brDict['SPRITE_MIN_SIZE'], Math.ceil(fontSize * brDict['SPRITE_LINE_RATIO']) + padY * 2);
    const baselineY = padY + fontSize;

    const buildLayer = (withGlow: boolean): HTMLCanvasElement => {
      const canvas = document.createElement('canvas');
      const octx = canvas.getContext(brDict['CONTEXT']);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      if (octx) {
        octx.scale(dpr, dpr);
        octx.font = metrix.font;
        octx.letterSpacing = metrix.letterSpacing;
        octx.textAlign = 'left';
        octx.textBaseline = 'alphabetic';
        octx.fillStyle = withGlow ? cfg.accentColor : cfg.textColor;
        if (withGlow) {
          octx.shadowColor = cfg.accentColor;
          octx.shadowBlur = glowBlur;
        }
        octx.fillText(text, padX, baselineY);
      }

      return canvas;
    };

    return {
      canvas: buildLayer(false),
      glowCanvas: buildLayer(true),
      padX,
      baselineY,
      width,
      height,
    };
  }

  public static disposeTextSprite (sprite?: BRTextSprite): void {
    if (!sprite) {
      return;
    }

    sprite.canvas.width = 0;
    sprite.canvas.height = 0;
    sprite.glowCanvas.width = 0;
    sprite.glowCanvas.height = 0;
  }

  public static getSegmentWidth (ctx: BRContext, segment: BRRenderSegment): number {
    segment.totalWidth ??= ctx.measureText(segment.text).width;
    return segment.totalWidth;
  }

  public static fadeOutWindow (progress: number, start: number): number {
    return 1 - this.clamp01((progress - start) / (1 - start));
  }

  public static drawTextReveal (
      ctx: BRContext,
      cfg: BREngineConfig,
      text: string,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      progress: number,
      revealStart: number,
      useCubic: boolean = true
  ): void {
    const reveal = this.clamp01((progress - revealStart) / (1 - revealStart));

    if (reveal <= CFG.MIN_OPACITY) {
      return;
    }

    const ease = useCubic ? this.easeOutCubic(reveal) : this.easeOutQuad(reveal);

    this.drawStyledText(ctx, cfg, text, {
      x: startX,
      y,
      rgb,
      alpha: baseOpacity * ease,
    });
  }

  public static drawCharReveal (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      progress: number,
      opts: {
        spreadRatio?: number;
        startOffset?: number;
        revealDur?: number;
        alphaMod?: (ease: number) => number;
      } = {}
  ): void {
    const _CFG = CFG.CHAR_REVEAL;
    const spreadRatio = opts.spreadRatio ?? _CFG.spreadRatio;
    const startOffset = opts.startOffset ?? _CFG.startOffset;
    const revealDur = opts.revealDur ?? _CFG.revealDur;

    const chars = Array.from(segment.text);
    const total = Math.max(1, chars.length);
    let cursorX = startX;

    for (let c = 0; c < chars.length; c++) {
      const ch = chars[c];
      const chW = segment.charWidths?.[c] ?? ctx.measureText(ch).width;
      const charStart = (total > 1 ? (c / total) * spreadRatio : 0) + startOffset;
      const charReveal = this.clamp01((progress - charStart) / revealDur);

      if (charReveal > CFG.MIN_OPACITY) {
        const ease = this.easeOutQuad(charReveal);
        const alpha = opts.alphaMod ? opts.alphaMod(ease) : ease;
        this.drawStyledText(ctx, cfg, ch, {
          x: cursorX,
          y,
          rgb,
          alpha: baseOpacity * alpha,
        });
      }

      cursorX += chW;
    }
  }

  public static drawMaskOrFallback (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      render: (grains: BRMaskParticle[], textWidth: number) => void
  ): number {
    const textWidth = this.getSegmentWidth(ctx, segment);
    const grains = segment.grains;

    if (!grains || grains.length === 0) {
      return this.fallbackText(ctx, cfg, segment.text, startX, y, rgb, baseOpacity * segment.progress);
    }

    render(grains, textWidth);

    return textWidth;
  }

  public static isMobileViewport (): boolean {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.innerWidth < brDict['MOBILE_BREAKPOINT'] || navigator.maxTouchPoints > 0;
  }

  public static getGlowDot (
      color: string = brDict['ACCENT'],
      blur: number = CFG.DEFAULT_DOT_BLUR
  ): { canvas: HTMLCanvasElement; size: number } {
    const key = `${ color }_${ blur }`;
    const cached = this.glowDotCache.get(key);

    if (cached) {
      return cached;
    }

    const dpr = brDict['DPR'];
    const size = Math.ceil((CFG.CORE_RADIUS + blur) * 2);
    const canvas = document.createElement('canvas');
    const octx = canvas.getContext(brDict['CONTEXT']);

    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);

    if (octx) {
      octx.scale(dpr, dpr);
      octx.fillStyle = color;
      octx.shadowColor = color;
      octx.shadowBlur = blur;
      octx.beginPath();
      octx.arc(size / 2, size / 2, CFG.CORE_RADIUS, 0, Math.PI * 2);
      octx.fill();
    }

    const entry = { canvas, size };

    this.glowDotCache.set(key, entry);

    return entry;
  }

  public static drawGlowDot (
      ctx: BRContext,
      dot: { canvas: HTMLCanvasElement; size: number },
      x: number,
      y: number,
      radius: number,
      alpha: number
  ): void {
    if (alpha <= CFG.MIN_ALPHA) {
      return;
    }

    const drawSize = dot.size * (radius / CFG.CORE_RADIUS);

    ctx.globalAlpha = alpha;
    ctx.drawImage(dot.canvas, x - drawSize / 2, y - drawSize / 2, drawSize, drawSize);
  }

  public static getFontScale (font: string): number {
    return BRUtils.extractFontSize(font) / brDict['BASE_FONT_SIZE'];
  }
}
