import { BRContext, BREngineConfig, BRRGB } from '../types.ts';
import { BRAccentsBase, BRRenderSegment, BRTextSprite } from './br_accents_base.ts';
import { brDict } from '../br_dictionary';
import { BRUtils } from '../br_utils';
import { BRCaesura } from '../br_caesura.ts';

const CFG = {
  MIN_ALPHA: 0.005,
  MIN_OPACITY: 0.01,
  SLICE_BLEED: 4,
  PIVOT_Y_OFFSET: 8,

  SWEEP: {
    feather: 36,
    minClipWidth: 1,
  },

  ECHO: {
    pulses: [
      { start: 0.0, dur: 0.22, peakAlpha: 1.0, expand: 0.14 },
      { start: 0.36, dur: 0.24, peakAlpha: 0.65, expand: 0.24 },
      { start: 0.72, dur: 0.28, peakAlpha: 0.35, expand: 0.34 },
    ],
    spreadRatio: 0.52,
    tailCompress: 0.55,
    revealDur: 0.16,
    baseAlpha: 0.25,
    attackRatio: 0.2,
    decayPower: 2.0,
    ringsCount: 2,
    innerRingScaleMult: 0.5,
    innerRingAlpha: 0.95,
    outerRingAlpha: 0.6,
  },

  MIRROR: {
    spreadRatio: 0.65,
    tailCompress: 0.65,
    revealDur: 0.25,
    baseAlpha: 0.25,
    fadeOutStart: 0.7,
    rippleFreq: 4,
    rippleCharPhase: 0.45,
    rippleAmp: 1.5,
    rippleDamping: 0.4,
    offsetY: 20,
    scaleY: 0.72,
    reflectionAlpha: 0.34,
  },

  WATER: {
    maxTrails: 6,
    minTrails: 2,
    maxDriftX: 30,
    convergeStart: 0.55,
    convergeDur: 0.45,
    trailLagStep: 0.22,
    driftProgressDamping: 0.35,
    waveFreq: 3,
    waveTrailPhase: 1.3,
    waveBaseAmp: 1.5,
    waveRatioAmp: 3.5,
    trailBaseAlpha: 0.52,
    trailRatioFade: 0.32,
    trailConvergeFade: 0.85,
    mainRevealDur: 0.85,
    mainWaveFreq: 2,
    mainWaveAmp: 1.5,
    mainBaseAlpha: 0.35,
    glowSettleThreshold: 0.99,
    glowOverlayAlpha: 0.85,
  },

  GROW: {
    minScale: 0.45,
    overshoot: 0.08,
    spreadRatio: 0.68,
    tailCompress: 0.65,
  },
} as const;

export class BRAccentsSimple {
  private static drawSweepSprite (
      ctx: BRContext,
      sprite: BRTextSprite,
      fullTextWidth: number,
      startX: number,
      y: number,
      progress: number,
      offsetX: number,
      offsetY: number,
      alpha: number,
      useGlow: boolean,
  ): void {
    if (progress <= 0 || alpha <= CFG.MIN_OPACITY) {
      return;
    }

    const _CFG = CFG.SWEEP;
    const easeSweep = BRAccentsBase.easeOutQuad(progress);
    const revealRight = startX - _CFG.feather + (fullTextWidth + _CFG.feather * 2) * easeSweep;
    const clipW = Math.max(0, Math.min(sprite.width, (revealRight - startX) + sprite.padX));

    if (clipW <= _CFG.minClipWidth) {
      return;
    }

    const dpr = brDict['DPR'];
    const srcW = Math.round(clipW * dpr);
    const drawX = startX + offsetX - sprite.padX;
    const drawY = (y + offsetY) - sprite.baselineY;
    const source = useGlow ? sprite.glowCanvas : sprite.canvas;

    ctx.globalAlpha = alpha;
    ctx.drawImage(source, 0, 0, srcW, sprite.canvas.height, drawX, drawY, clipW, sprite.height);
  }

  private static forEachCharStep (
      ctx: BRContext,
      segment: BRRenderSegment,
      startX: number,
      progress: number,
      spreadRatio: number,
      tailCompress: number,
      onChar: (step: { index: number; ch: string; chW: number; cursorX: number; logicalOffset: number; localT: number }) => void
  ): number {
    const fullTextWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const chars = Array.from(segment.text);
    const count = Math.max(1, chars.length);

    ctx.save();
    let cursorX = startX;
    let logicalOffset = 0;

    for (let i = 0; i < count; i++) {
      const ch = chars[i];
      const chW = segment.charWidths?.[i] ?? ctx.measureText(ch).width;
      const startThreshold = count > 1 ? (i / count) * spreadRatio : 0;
      const localT = BRAccentsBase.clamp01((progress - startThreshold) / (1 - startThreshold * tailCompress));

      if (localT > CFG.MIN_ALPHA) {
        onChar({ index: i, ch, chW, cursorX, logicalOffset, localT });
      }

      cursorX += chW;
      logicalOffset += chW;
    }

    ctx.restore();
    return fullTextWidth;
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static drawEcho (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.ECHO;
    const sprite = segment.sprite;
    const dpr = brDict['DPR'];
    const p = BRAccentsBase.clamp01(segment.progress);

    if (!sprite) {
      return BRAccentsBase.fallbackText(ctx, cfg, segment.text, startX, y, rgb, baseOpacity * p);
    }

    return this.forEachCharStep(ctx, segment, startX, p, _CFG.spreadRatio, _CFG.tailCompress, ({
                                                                                                 chW,
                                                                                                 cursorX,
                                                                                                 logicalOffset,
                                                                                                 localT
                                                                                               }) => {
      const glyphStart = sprite.padX + logicalOffset;
      const sliceLeft = Math.max(0, glyphStart - CFG.SLICE_BLEED);
      const sliceRight = Math.min(sprite.width, glyphStart + chW + CFG.SLICE_BLEED);
      const sliceLogicalW = Math.max(1, sliceRight - sliceLeft);

      const srcX = Math.round(sliceLeft * dpr);
      const srcW = Math.round(sliceLogicalW * dpr);
      const drawBaseX = cursorX - (glyphStart - sliceLeft);
      const drawBaseY = y - sprite.baselineY;
      const mainReveal = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(localT / _CFG.revealDur));

      ctx.globalAlpha = baseOpacity * (_CFG.baseAlpha + (1 - _CFG.baseAlpha) * mainReveal);
      ctx.drawImage(sprite.canvas, srcX, 0, srcW, sprite.canvas.height, drawBaseX, drawBaseY, sliceLogicalW, sprite.height);

      for (let e = 0; e < _CFG.pulses.length; e++) {
        const echo = _CFG.pulses[e];
        const echoT = BRAccentsBase.clamp01((localT - echo.start) / echo.dur);
        if (echoT <= 0 || echoT >= 1) {
          continue;
        }

        const wave = echoT < _CFG.attackRatio
            ? echoT / _CFG.attackRatio
            : Math.pow(1 - (echoT - _CFG.attackRatio) / (1 - _CFG.attackRatio), _CFG.decayPower);
        const expandProgress = BRAccentsBase.easeOutQuad(echoT);

        for (let ring = 0; ring < _CFG.ringsCount; ring++) {
          const ringMult = ring === 0 ? _CFG.innerRingScaleMult : 1.0;
          const scale = 1 + expandProgress * echo.expand * ringMult;
          const drawX = drawBaseX - (sliceLogicalW * (scale - 1)) * 0.5;
          const drawY = drawBaseY - (sprite.height * (scale - 1)) * 0.5;

          ctx.globalAlpha = baseOpacity * echo.peakAlpha * wave * (ring === 0 ? _CFG.innerRingAlpha : _CFG.outerRingAlpha);
          ctx.drawImage(sprite.glowCanvas, srcX, 0, srcW, sprite.canvas.height, drawX, drawY, sliceLogicalW * scale, sprite.height * scale);
        }
      }
    });
  }

  public static drawMirror (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number
  ): number {
    const _CFG = CFG.MIRROR;
    const p = BRAccentsBase.clamp01(segment.progress);
    const fontScale = BRAccentsBase.getFontScale(ctx.font);
    const accentRgb = BRUtils.parseColorRgb(cfg.accentColor);

    return this.forEachCharStep(
        ctx,
        segment,
        startX,
        p,
        _CFG.spreadRatio,
        _CFG.tailCompress,
        ({ index, ch, cursorX, localT }) => {
          const charReveal = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(localT / _CFG.revealDur));

          BRAccentsBase.drawStyledText(ctx, cfg, ch, {
            x: cursorX,
            y,
            rgb,
            alpha: baseOpacity * (_CFG.baseAlpha + (1 - _CFG.baseAlpha) * charReveal),
          });

          const reflectionLife = localT < _CFG.fadeOutStart
              ? BRAccentsBase.easeOutCubic(localT / _CFG.fadeOutStart)
              : 1 - BRAccentsBase.easeOutQuad((localT - _CFG.fadeOutStart) / (1 - _CFG.fadeOutStart));

          if (reflectionLife > CFG.MIN_OPACITY) {
            const rippleOffsetY = Math.sin(
                p * Math.PI * _CFG.rippleFreq + index * _CFG.rippleCharPhase
            ) * (_CFG.rippleAmp * fontScale) * (1 - localT * _CFG.rippleDamping);
            const reflectionY = y + _CFG.offsetY * fontScale + rippleOffsetY;

            ctx.save();
            ctx.translate(0, reflectionY);
            ctx.scale(1, _CFG.scaleY);

            BRAccentsBase.drawStyledText(ctx, cfg, ch, {
              x: cursorX,
              y: 0,
              rgb: accentRgb,
              alpha: baseOpacity * _CFG.reflectionAlpha * reflectionLife,
            });

            ctx.restore();
          }
        });
  }

  public static drawWater (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.WATER;
    const fullTextWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const sprite = segment.sprite;
    const p = BRAccentsBase.clamp01(segment.progress);

    if (!sprite) {
      return BRAccentsBase.fallbackText(
          ctx,
          cfg,
          segment.text,
          startX,
          y,
          rgb,
          baseOpacity * p,
      );
    }

    ctx.save();

    const syllablesCount = segment.syllables?.length ?? BRCaesura.splitIntoSyllables(segment.text).length;
    const trailCount = Math.min(_CFG.maxTrails, Math.max(_CFG.minTrails, syllablesCount));
    const converge = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01((p - _CFG.convergeStart) / _CFG.convergeDur));
    const trailDamping = 1 - converge;

    for (let t = trailCount - 1; t >= 0; t--) {
      const ratio = (t + 1) / trailCount;
      const lag = ratio * _CFG.trailLagStep;
      const trailP = BRAccentsBase.clamp01((p - lag) / (1 - lag));

      if (trailP <= 0) {
        continue;
      }

      const curOffsetX = (ratio * _CFG.maxDriftX) * trailDamping * (1 - trailP * _CFG.driftProgressDamping);
      const curOffsetY = Math.sin(
          p * Math.PI * _CFG.waveFreq + t * _CFG.waveTrailPhase) * (_CFG.waveBaseAmp + ratio * _CFG.waveRatioAmp
      ) * trailDamping;
      const curAlpha = baseOpacity * (_CFG.trailBaseAlpha - ratio * _CFG.trailRatioFade) * (1 - converge * _CFG.trailConvergeFade);
      this.drawSweepSprite(
          ctx,
          sprite,
          fullTextWidth,
          startX,
          y,
          trailP,
          curOffsetX,
          curOffsetY,
          curAlpha,
          true,
      );
    }
    const mainP = BRAccentsBase.clamp01(p / _CFG.mainRevealDur);
    const mainEase = BRAccentsBase.easeOutCubic(mainP);
    const mainWaveY = Math.sin(p * Math.PI * _CFG.mainWaveFreq) * _CFG.mainWaveAmp * (1 - mainEase);

    this.drawSweepSprite(
        ctx,
        sprite,
        fullTextWidth,
        startX,
        y,
        mainP,
        0,
        mainWaveY,
        baseOpacity * (_CFG.mainBaseAlpha + (1 - _CFG.mainBaseAlpha) * mainEase),
        false,
    );

    if (mainEase < _CFG.glowSettleThreshold) {
      this.drawSweepSprite(
          ctx,
          sprite,
          fullTextWidth,
          startX,
          y,
          mainP,
          0,
          mainWaveY,
          baseOpacity * (1 - mainEase) * _CFG.glowOverlayAlpha,
          true,
      );
    }

    ctx.restore();

    return fullTextWidth;
  }

  public static drawGrow (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.GROW;
    const p = BRAccentsBase.clamp01(segment.progress);
    const fontScale = BRAccentsBase.getFontScale(ctx.font);

    return this.forEachCharStep(
        ctx,
        segment,
        startX,
        p,
        _CFG.spreadRatio,
        _CFG.tailCompress,
        ({ ch, chW, cursorX, localT }) => {
          const ease = BRAccentsBase.easeOutCubic(localT);
          const bounce = Math.sin(localT * Math.PI) * _CFG.overshoot;
          const scale = _CFG.minScale + (1 - _CFG.minScale) * ease + bounce;

          BRAccentsBase.drawStyledText(ctx, cfg, ch, {
            x: cursorX,
            y,
            rgb,
            alpha: baseOpacity * ease,
            scale,
            pivotX: cursorX + chW / 2,
            pivotY: y - CFG.PIVOT_Y_OFFSET * fontScale,
          });
        }
    );
  }
}
