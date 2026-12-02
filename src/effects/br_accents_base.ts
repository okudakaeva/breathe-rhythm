import { BRColor, BRContext, BRCtxMetrics, BREffectType, BREngineConfig, BRRGB, BRDestroyMode } from '../types.ts';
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

export interface BRDestroyState {
  mode: BRDestroyMode;
  font: string;
  letterSpacing: string;
  fullWidth: number;
  charWidths: number[];
  fontSize: number;
  fontScale: number;
  outlineSprite: BRTextSprite;
  workCanvas: HTMLCanvasElement;
  workCtx: BRContext | null;
  detailCanvas: HTMLCanvasElement;
  detailCtx: BRContext | null;
  gusts: BRWindGustParticle[];
  grains?: BRMaskParticle[];
  constellationLinks?: Array<[number, number]>;
  eraseBrush?: HTMLCanvasElement;
  chars: string[];
  ashList: BRFlowParticle[];
  isBurnBaked?: boolean;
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
  destroyState?: BRDestroyState;
  fadeFactor?: number;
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

export interface BRGlyphPoint {
  x: number;
  y: number;
  xNorm: number;
}

export interface BRWindSpawnConfig {
  waves: number;
  minTextWidth: number;
  desktop: { density: number; maxCount: number; minCount: number };
  mobile: { density: number; maxCount: number; minCount: number };
  startXBase: number;
  startXRange: number;
  endXPad: number;
  endXRange: number;
  baseYOffsetRatio: number;
  baseYSpreadRatio: number;
  sizeMin: number;
  sizeRange: number;
  waveAmpMin: number;
  waveAmpRange: number;
  waveFreqMin: number;
  waveFreqRange: number;
  waveDelayStep: number;
  delayJitter: number;
  speedMin: number;
  speedRange: number;
  alphaMin: number;
  alphaRange: number;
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
  GLYPH_SAMPLE: {
    alphaThreshold: 110,
    padX: 16,
    padYRatio: 0.7,
    heightRatio: 1.6,
  },
} as const;

export class BRAccentsBase {
  private static glowDotCache: Map<string, { canvas: HTMLCanvasElement; size: number }> = new Map();

  private static createLayer (
      metrix: BRCtxMetrics,
      width: number,
      height: number,
      paint: (octx: BRContext) => void
  ): HTMLCanvasElement {
    const dpr = brDict['DPR'];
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
      paint(octx);
    }

    return canvas;
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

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

    const textWidth = Math.ceil(ctx.measureText(text).width);
    const fontSize = BRUtils.extractFontSize(metrix.font);

    const padX = brDict['SPRITE_PAD_X'];
    const padY = Math.ceil(fontSize * CFG.SPRITE_PAD_Y_RATIO);
    const width = Math.max(brDict['SPRITE_MIN_SIZE'], textWidth + padX * 2);
    const height = Math.max(brDict['SPRITE_MIN_SIZE'], Math.ceil(fontSize * brDict['SPRITE_LINE_RATIO']) + padY * 2);
    const baselineY = padY + fontSize;

    const canvas = this.createLayer(metrix, width, height, (octx) => {
      octx.fillStyle = cfg.textColor;
      octx.fillText(text, padX, baselineY);
    });

    const glowCanvas = this.createLayer(metrix, width, height, (octx) => {
      octx.fillStyle = cfg.accentColor;
      octx.shadowColor = cfg.accentColor;
      octx.shadowBlur = glowBlur;
      octx.fillText(text, padX, baselineY);
    });

    return {
      canvas,
      glowCanvas,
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

    if (sprite.glowCanvas) {
      sprite.glowCanvas.width = 0;
      sprite.glowCanvas.height = 0;
    }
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

  public static sampleTextPoints (
      ctx: BRContext,
      metrix: BRCtxMetrics,
      text: string,
      baseStep: number = 2
  ): { points: BRGlyphPoint[]; textWidth: number; fontSize: number } {
    ctx.font = metrix.font;
    ctx.letterSpacing = metrix.letterSpacing;

    const _CFG = CFG.GLYPH_SAMPLE;
    const textWidth = Math.ceil(ctx.measureText(text).width);
    const fontSize = BRUtils.extractFontSize(metrix.font);
    const padY = Math.ceil(fontSize * _CFG.padYRatio);
    const maskW = Math.max(brDict['SPRITE_MIN_SIZE'], textWidth + _CFG.padX * 2);
    const maskH = Math.max(brDict['SPRITE_MIN_SIZE'], Math.ceil(fontSize * _CFG.heightRatio) + padY * 2);
    const baselineY = padY + fontSize;
    const offscreen = document.createElement('canvas');
    const octx = offscreen.getContext(brDict['CONTEXT']);

    offscreen.width = maskW;
    offscreen.height = maskH;

    if (!octx) {
      return { points: [], textWidth, fontSize };
    }

    octx.font = metrix.font;
    octx.letterSpacing = metrix.letterSpacing;
    octx.textAlign = 'left';
    octx.textBaseline = 'alphabetic';
    octx.fillStyle = brDict['WHITE'];
    octx.fillText(text, _CFG.padX, baselineY);

    const imgData = octx.getImageData(0, 0, maskW, maskH).data;
    const step = this.isMobileViewport() ? baseStep + 1 : baseStep;
    const points: BRGlyphPoint[] = [];

    for (let py = 0; py < maskH; py += step) {
      for (let px = 0; px < maskW; px += step) {
        if (imgData[(py * maskW + px) * 4 + 3] <= _CFG.alphaThreshold) {
          continue;
        }

        const x = px - _CFG.padX;
        const y = py - baselineY;
        const xNorm = this.clamp01(x / Math.max(1, textWidth));

        points.push({ x, y, xNorm });
      }
    }

    return { points, textWidth, fontSize };
  }

  public static drawWindGusts (
      ctx: BRContext,
      cfg: BREngineConfig,
      gusts: BRWindGustParticle[],
      startX: number,
      y: number,
      baseOpacity: number,
      p: number,
      options: {
        travelWindow: number;
        easePower: number;
        radiusXRatio: number;
        radiusYRatio: number;
      }
  ): void {
    if (gusts.length === 0) {
      return;
    }

    ctx.save();
    ctx.fillStyle = cfg.accentColor;

    for (let i = 0; i < gusts.length; i++) {
      const g = gusts[i];
      const localT = ((p - g.delayRatio) * g.speedMulti) / options.travelWindow;
      if (localT <= 0 || localT >= 1) {
        continue;
      }

      const ease = 1 - Math.pow(1 - localT, options.easePower);
      const curX = startX + g.startX + (g.endX - g.startX) * ease;
      const curY = y + g.baseY + Math.sin(localT * g.waveFreq + g.phase) * g.waveAmp;

      ctx.globalAlpha = baseOpacity * g.alphaMax * Math.sin(localT * Math.PI);
      ctx.beginPath();
      ctx.ellipse(
          curX,
          curY,
          g.size * options.radiusXRatio,
          g.size * options.radiusYRatio,
          0,
          0,
          Math.PI * 2
      );
      ctx.fill();
    }

    ctx.restore();
  }

  public static drawRippleWave (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      chars: string[],
      fullTextWidth: number,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      p: number,
      options: {
        epicentreX: number;
        ringsCount: number;
        waveWidth: number;
        minTravelDist: number;
        travelPad: number;
        waveSpeedMult: number;
        ringDelayStep: number;
        ringScaleXBoost: number;
        ringScaleYBoost: number;
        ringReachStep: number;
        ringFadePower: number;
        ringMaxAlpha: number;
        ringAlphaStep: number;
        backCrestRatio: number;
        crestFadeRatio: number;
        crestLiftY: number;
        crestScaleBoost: number;
        crestGlowBlur: number;
        textRevealDur?: number;
        passLeadRatio?: number;
        passSpanRatio?: number;
        washOut?: boolean;
      }
  ): void {
    const dpr = brDict['DPR'];
    const sprite = segment.sprite;
    const fontScale = this.getFontScale(ctx.font);
    const maxSpan = fullTextWidth - options.epicentreX;
    const travelDistance = Math.max(maxSpan, options.minTravelDist) + options.travelPad * fontScale;
    const waveRadius = p * travelDistance * options.waveSpeedMult;

    ctx.save();

    if (sprite) {
      const pivotX = startX + options.epicentreX;
      const pivotY = y - CFG.DEFAULT_PIVOT_Y_OFFSET * fontScale;

      for (let ring = 0; ring < options.ringsCount; ring++) {
        const ringDelay = ring * options.ringDelayStep;
        const ringT = this.clamp01((p - ringDelay) / (1 - ringDelay));

        if (ringT <= 0 || ringT >= 1) {
          continue;
        }

        const easeRing = this.easeOutQuad(ringT);
        const reachMult = 1 + ring * options.ringReachStep;
        const scaleX = 1 + easeRing * options.ringScaleXBoost * reachMult;
        const scaleY = 1 + easeRing * options.ringScaleYBoost * reachMult;
        const ringAlpha = Math.pow(1 - ringT, options.ringFadePower) * (options.ringMaxAlpha / (1 + ring * options.ringAlphaStep));

        if (ringAlpha > CFG.MIN_ALPHA) {
          ctx.save();
          ctx.translate(pivotX, pivotY);
          ctx.scale(scaleX, scaleY);
          ctx.translate(-pivotX, -pivotY);
          ctx.globalAlpha = baseOpacity * ringAlpha;
          ctx.drawImage(sprite.glowCanvas, startX - sprite.padX, y - sprite.baselineY, sprite.width, sprite.height);
          ctx.restore();
        }
      }
    }

    const waveWidth = options.waveWidth * fontScale;
    const baseReveal = options.textRevealDur
        ? this.easeOutCubic(this.clamp01(p / options.textRevealDur))
        : 1;
    let cursorX = startX;

    for (let c = 0; c < chars.length; c++) {
      const ch = chars[c];
      const chW = segment.charWidths?.[c] ?? ctx.measureText(ch).width;
      const charCenterRel = (cursorX - startX) + chW * 0.5;
      const dist = charCenterRel - options.epicentreX;

      let charAlpha = baseOpacity * baseReveal;

      if (options.washOut) {
        const lead = options.passLeadRatio ?? 0.4;
        const span = options.passSpanRatio ?? 1.4;
        const passT = this.clamp01((waveRadius - dist + waveWidth * lead) / (waveWidth * span));
        charAlpha = baseOpacity * (1 - this.easeOutCubic(passT));
      }

      if (charAlpha > CFG.MIN_ALPHA) {
        let crestFactor = 0;

        if (dist >= -waveWidth * options.backCrestRatio) {
          const crestDelta = Math.abs(dist - waveRadius);

          if (crestDelta < waveWidth) {
            crestFactor = Math.cos((crestDelta / waveWidth) * (Math.PI * 0.5)) * (1 - p * options.crestFadeRatio);
          }
        }

        const liftY = -crestFactor * options.crestLiftY * fontScale;
        const scale = 1 + crestFactor * options.crestScaleBoost;

        this.drawStyledText(ctx, cfg, ch, {
          x: cursorX,
          y: y + liftY,
          rgb,
          alpha: charAlpha,
          glowColor: cfg.accentColor,
          glowBlur: crestFactor * options.crestGlowBlur * dpr,
          scale,
          pivotX: cursorX + chW * 0.5,
          pivotY: y - CFG.DEFAULT_PIVOT_Y_OFFSET * fontScale + liftY,
        });
      }

      cursorX += chW;
    }

    ctx.restore();
  }

  public static createWindGusts (
      ctx: BRContext,
      metrix: BRCtxMetrics,
      text: string,
      spawnCfg: BRWindSpawnConfig
  ): BRWindGustParticle[] {
    ctx.font = metrix.font;
    ctx.letterSpacing = metrix.letterSpacing;

    const textWidth = Math.max(spawnCfg.minTextWidth, Math.ceil(ctx.measureText(text).width));
    const fontSize = BRUtils.extractFontSize(metrix.font);
    const fontScale = this.getFontScale(metrix.font);
    const budget = this.isMobileViewport() ? spawnCfg.mobile : spawnCfg.desktop;
    const count = Math.min(budget.maxCount, Math.max(budget.minCount, Math.round(textWidth * budget.density)));
    const gusts: BRWindGustParticle[] = [];

    for (let i = 0; i < count; i++) {
      const waveIndex = i % Math.max(1, spawnCfg.waves);

      gusts.push({
        startX: (spawnCfg.startXBase - Math.random() * spawnCfg.startXRange) * fontScale,
        endX: textWidth + (spawnCfg.endXPad + Math.random() * spawnCfg.endXRange) * fontScale,
        baseY: -fontSize * spawnCfg.baseYOffsetRatio + (Math.random() - 0.5) * (fontSize * spawnCfg.baseYSpreadRatio),
        size: (spawnCfg.sizeMin + Math.random() * spawnCfg.sizeRange) * fontScale,
        waveAmp: (spawnCfg.waveAmpMin + Math.random() * spawnCfg.waveAmpRange) * fontScale,
        waveFreq: (spawnCfg.waveFreqMin + Math.random() * spawnCfg.waveFreqRange) * Math.PI,
        phase: Math.random() * Math.PI * 2,
        delayRatio: waveIndex * spawnCfg.waveDelayStep + Math.random() * spawnCfg.delayJitter,
        speedMulti: spawnCfg.speedMin + Math.random() * spawnCfg.speedRange,
        alphaMax: spawnCfg.alphaMin + Math.random() * spawnCfg.alphaRange,
      });
    }

    return gusts;
  }
}
