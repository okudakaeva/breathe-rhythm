import { BRContext, BREngineConfig, BRRGB } from '../types.ts';
import { BRTags } from '../br_tags.ts';
import { BRAccentsBase, BRRenderSegment } from './br_accents_base.ts';
import { brDict } from '../br_dictionary.ts';
import { BRUtils } from '../br_utils';

interface BRSyllableSliceContext {
  index: number;
  localT: number;
  srcX: number;
  srcW: number;
  sliceLogicalW: number;
  drawBaseX: number;
  drawBaseY: number;
}

interface BRPulseRenderState {
  activeX: number;
  activeW: number;
  activeStep: number;
  stepPhase: number;
  isIgnited: boolean;
  ignitionFlash: number;
}

interface BRPulseStyleOptions {
  smolderAlpha?: number;
  pauseWeight?: number;
  accentWeight?: number;
  useBounce?: boolean;
}

const CFG = {
  DOT_BLUR: 14,
  MIN_ALPHA: 0.005,
  MIN_OPACITY: 0.01,
  PIVOT_Y_OFFSET: 8,
  SLICE_BLEED: 4,

  SINGLE_SYLLABLE: {
    glowBlurMax: 20,
    minScale: 0.85,
    bounceAmp: 0.04,
  },

  PULSE_BASE: {
    defaultSmolderAlpha: 0.42,
    defaultPauseWeight: 1.3,
    defaultAccentWeight: 1.35,
    postStepWeight: 0.9,
    preStepMinAlpha: 0.25,
    preStepGlowBounce: 14,
    preStepGlowPlain: 10,
    preStepMinScale: 0.8,
    preStepBounceAmp: 0.05,
    pauseFadeDrop: 0.1,
    pauseGlowBlur: 8,
    pauseDipAmp: 0.02,
    ignitionPreGlow: 12,
    accentBaseGlow: 8,
    accentPeakGlow: 16,
    accentMinScale: 0.74,
    accentBounceAmp: 0.09,
  },

  FIRE: {
    flameWaves: 2,
    flameLiftY: 16,
    smolderAlpha: 0.42,
    spreadRatio: 0.72,
    tailCompress: 0.75,
    waveDelayStep: 0.14,
    waveEasePower: 2.2,
    waveReachStep: 0.35,
    waveScaleBoost: 0.05,
    waveFadePower: 2.0,
    waveMaxAlpha: 0.45,
    waveDriftX: 8,
    waveScalePivotX: 0.2,
    waveHeightOffsetRatio: 0.35,
  },

  PULSE: {
    smolderAlpha: 0.45,
    pauseWeight: 1.4,
    accentWeight: 1.35,
  },

  RIPPLE: {
    ringsCount: 3,
    waveWidth: 48,
    minTravelDist: 40,
    travelPad: 30,
    waveSpeedMult: 1.25,
    ringDelayStep: 0.14,
    ringScaleXBoost: 0.08,
    ringScaleYBoost: 0.22,
    ringReachStep: 0.3,
    ringFadePower: 1.6,
    ringMaxAlpha: 0.45,
    ringAlphaStep: 0.25,
    textRevealDur: 0.35,
    backCrestRatio: 0.3,
    crestFadeRatio: 0.65,
    crestLiftY: 7,
    crestScaleBoost: 0.16,
    crestGlowBlur: 16,
  },

  SPARKLE: {
    defaultCount: 14,
    minZoneWidth: 12,
    ignitedCountMult: 2,
    fadeOutSpeed: 1.4,
    seedStepPrimary: 73.13,
    seedStepSecondary: 19.37,
    seedFreqX: 1.7,
    seedFreqY: 2.3,
    seedPhaseMult: 3.1,
    blinkThreshold: 0.15,
    blinkPower: 1.8,
    yBaseRatio: 0.05,
    ySpreadRatio: 0.72,
    radiusBase: 0.9,
    radiusVariants: 3,
    radiusStep: 0.45,
    radiusScaleMin: 0.7,
    radiusScaleBoost: 0.5,
  },

  ORBIT: {
    defaultCount: 7,
    minMobileCount: 4,
    centerYRatio: 0.35,
    fadeOutSpeed: 1.2,
    orbitPadX: 12,
    orbitPadY: 7,
    orbitYRatio: 0.48,
    orbitExpandStart: 1.15,
    orbitExpandShrink: 0.25,
    seedStepPrimary: 41.7,
    seedStepSecondary: 17.3,
    angleSpeedBase: 0.65,
    angleSpeedAlt: 0.2,
    driftFreqX: 1.2,
    driftAmpX: 3.5,
    driftFreqY: 1.3,
    driftAmpY: 3,
    pulseBase: 0.55,
    pulseAmp: 0.45,
    pulseFreq: 6,
    lifeSpeed: 1.05,
    maxAlpha: 0.9,
    radiusBase: 1.35,
    radiusVariants: 3,
    radiusStep: 0.4,
  },
} as const;

export class BRAccentsSyllabic {
  private static getSyllables (segment: BRRenderSegment): string[] {
    return segment.syllables?.length ? segment.syllables : BRTags.splitIntoSyllables(segment.text);
  }

  private static parseSyllableParam (param: string | undefined, totalSyllables: number): number | null {
    if (!param) {
      return null;
    }

    const parsed = parseInt(param, 10);

    if (!Number.isFinite(parsed) || parsed < 1) {
      return null;
    }

    return Math.min(totalSyllables, parsed) - 1;
  }

  private static drawSingleSyllable (
      ctx: BRContext,
      cfg: BREngineConfig,
      text: string,
      textWidth: number,
      p: number,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      minScale: number,
      bounceAmp: number
  ): number {
    const dpr = brDict['DPR']
    const ease = BRAccentsBase.easeOutCubic(p);
    const scale = minScale + (1 - minScale) * ease + Math.sin(p * Math.PI) * bounceAmp;
    const fontScale = BRAccentsBase.getFontScale(ctx.font);

    BRAccentsBase.drawStyledText(ctx, cfg, text, {
      x: startX,
      y,
      rgb,
      alpha: baseOpacity * ease,
      glowColor: cfg.accentColor,
      glowBlur: Math.sin(p * Math.PI) * CFG.SINGLE_SYLLABLE.glowBlurMax * dpr,
      scale,
      pivotX: startX + textWidth / 2,
      pivotY: y - CFG.PIVOT_Y_OFFSET * fontScale,
    });

    return textWidth;
  }

  private static forEachSyllableSlice (
      ctx: BRContext,
      segment: BRRenderSegment,
      parts: string[],
      startX: number,
      y: number,
      progress: number,
      spreadRatio: number,
      tailCompress: number,
      onSlice: (slice: BRSyllableSliceContext) => void
  ): void {
    const dpr = brDict['DPR'];
    const count = parts.length;
    const bleed = CFG.SLICE_BLEED;
    let cursorX = startX;
    let logicalOffset = 0;

    for (let i = 0; i < count; i++) {
      const partW = segment.syllableWidths?.[i] ?? ctx.measureText(parts[i]).width;
      const startThreshold = count > 1 ? (i / count) * spreadRatio : 0;
      const localT = BRAccentsBase.clamp01((progress - startThreshold) / (1 - startThreshold * tailCompress));

      if (localT > CFG.MIN_ALPHA) {
        const sprite = segment.sprite;
        const glyphStart = sprite!.padX + logicalOffset;
        const sliceLeft = Math.max(0, glyphStart - bleed);
        const sliceRight = Math.min(sprite!.width, glyphStart + partW + bleed);
        const sliceLogicalW = Math.max(1, sliceRight - sliceLeft);

        onSlice({
          index: i,
          localT,
          srcX: Math.round(sliceLeft * dpr),
          srcW: Math.round(sliceLogicalW * dpr),
          sliceLogicalW,
          drawBaseX: cursorX - (glyphStart - sliceLeft),
          drawBaseY: y - sprite!.baselineY,
        });
      }

      cursorX += partW;
      logicalOffset += partW;
    }
  }

  private static renderSyllabicPulseBase (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      opts: BRPulseStyleOptions = {}
  ): BRPulseRenderState {
    const _CFG = CFG.PULSE_BASE;
    const dpr = brDict['DPR'];
    const smolderAlpha = opts.smolderAlpha ?? _CFG.defaultSmolderAlpha;
    const pauseWeight = opts.pauseWeight ?? _CFG.defaultPauseWeight;
    const accentWeight = opts.accentWeight ?? _CFG.defaultAccentWeight;
    const useBounce = opts.useBounce ?? false;

    const parts = this.getSyllables(segment);
    const count = parts.length;
    const p = BRAccentsBase.clamp01(segment.progress);

    const parsedParam = this.parseSyllableParam(segment.param, count);
    const hasCustomAccent = parsedParam !== null;
    const accentIdx = parsedParam ?? (count - 1);

    const preCount = accentIdx;
    const postCount = count - 1 - accentIdx;
    const actualPauseWeight = hasCustomAccent && preCount > 0 ? pauseWeight : 0;
    const totalWeight = preCount + actualPauseWeight + accentWeight + postCount * _CFG.postStepWeight;

    const preEnd = preCount / totalWeight;
    const pauseEnd = (preCount + actualPauseWeight) / totalWeight;
    const accentEnd = (preCount + actualPauseWeight + accentWeight) / totalWeight;

    let cursorX = startX;
    let activeX = startX;
    let activeW = 0;
    let activeStep;
    let stepPhase;
    let isIgnited = false;
    let ignitionFlash = 0;

    if (p < preEnd && preCount > 0) {
      const stepFloat = (p / preEnd) * preCount;
      activeStep = Math.floor(stepFloat);
      stepPhase = stepFloat - activeStep;

      for (let i = 0; i <= activeStep; i++) {
        const part = parts[i];
        const partW = segment.syllableWidths?.[i] ?? ctx.measureText(part).width;

        if (i === activeStep) {
          activeX = cursorX;
          activeW = partW;

          const ease = BRAccentsBase.easeOutCubic(stepPhase);
          const pulse = Math.sin(stepPhase * Math.PI);

          BRAccentsBase.drawStyledText(ctx, cfg, part, {
            x: cursorX,
            y,
            rgb,
            alpha: baseOpacity * (_CFG.preStepMinAlpha + (1 - _CFG.preStepMinAlpha) * ease),
            glowColor: cfg.accentColor,
            glowBlur: pulse * (useBounce ? _CFG.preStepGlowBounce : _CFG.preStepGlowPlain) * dpr,
            scale: useBounce ? _CFG.preStepMinScale + (1 - _CFG.preStepMinScale) * ease + pulse * _CFG.preStepBounceAmp : 1,
            pivotX: cursorX + partW / 2,
          });
        } else {
          BRAccentsBase.drawStyledText(ctx, cfg, part, {
            x: cursorX,
            y,
            rgb,
            alpha: baseOpacity * smolderAlpha,
          });
        }

        cursorX += partW;
      }
    } else if (p < pauseEnd && actualPauseWeight > 0) {
      const pauseT = (p - preEnd) / (pauseEnd - preEnd);
      const preText = parts.slice(0, preCount).join('');
      const preW = ctx.measureText(preText).width;

      activeStep = Math.max(0, preCount - 1);
      stepPhase = 1;
      activeW = ctx.measureText(parts[activeStep]).width;
      activeX = startX + preW - activeW;

      BRAccentsBase.drawStyledText(ctx, cfg, preText, {
        x: startX,
        y,
        rgb,
        alpha: baseOpacity * (smolderAlpha - (useBounce ? pauseT * _CFG.pauseFadeDrop : 0)),
        glowColor: cfg.textColor,
        glowBlur: useBounce ? _CFG.pauseGlowBlur * dpr : 0,
        scale: useBounce ? 1 - Math.sin(pauseT * Math.PI) * _CFG.pauseDipAmp : 1,
        pivotX: startX + preW / 2,
      });
    } else if (p < accentEnd) {
      const accentT = (p - pauseEnd) / (accentEnd - pauseEnd);
      const ease = BRAccentsBase.easeOutCubic(accentT);

      ignitionFlash = Math.sin(accentT * Math.PI);
      isIgnited = true;
      activeStep = accentIdx;
      stepPhase = accentT;

      if (preCount > 0) {
        const preText = parts.slice(0, preCount).join('');
        const preW = ctx.measureText(preText).width;
        BRAccentsBase.drawStyledText(ctx, cfg, preText, {
          x: startX,
          y,
          rgb,
          alpha: baseOpacity * (smolderAlpha + (1 - smolderAlpha) * ease),
          glowColor: cfg.textColor,
          glowBlur: ignitionFlash * _CFG.ignitionPreGlow * dpr,
        });
        cursorX += preW;
      }

      const accentPart = parts[accentIdx];

      activeX = cursorX;
      activeW = segment.syllableWidths?.[accentIdx] ?? ctx.measureText(accentPart).width;

      BRAccentsBase.drawStyledText(ctx, cfg, accentPart, {
        x: cursorX,
        y,
        rgb,
        alpha: baseOpacity * ease,
        glowColor: cfg.textColor,
        glowBlur: (_CFG.accentBaseGlow + ignitionFlash * _CFG.accentPeakGlow) * dpr,
        scale: useBounce ? _CFG.accentMinScale + (1 - _CFG.accentMinScale) * ease + ignitionFlash * _CFG.accentBounceAmp : 1,
        pivotX: cursorX + activeW / 2,
      });
    } else {
      isIgnited = true;

      const beforePostText = parts.slice(0, accentIdx + 1).join('');

      BRAccentsBase.drawStyledText(ctx, cfg, beforePostText, {
        x: startX,
        y,
        rgb,
        alpha: baseOpacity,
      });

      cursorX += ctx.measureText(beforePostText).width;
      activeStep = accentIdx;
      stepPhase = 1;

      if (postCount > 0) {
        const postP = (p - accentEnd) / (1 - accentEnd);
        const stepFloat = postP * postCount;
        const activePostStep = Math.floor(stepFloat);

        stepPhase = stepFloat - activePostStep;
        activeStep = accentIdx + 1 + activePostStep;

        for (let k = 0; k <= activePostStep && k < postCount; k++) {
          const idx = accentIdx + 1 + k;
          const part = parts[idx];
          const partW = segment.syllableWidths?.[idx] ?? ctx.measureText(part).width;

          if (k === activePostStep) {
            activeX = cursorX;
            activeW = partW;
          }

          const ease = k === activePostStep ? BRAccentsBase.easeOutCubic(stepPhase) : 1;

          BRAccentsBase.drawStyledText(ctx, cfg, part, {
            x: cursorX,
            y,
            rgb,
            alpha: baseOpacity * ease,
          });

          cursorX += partW;
        }
      }
    }

    return { activeX, activeW, activeStep, stepPhase, isIgnited, ignitionFlash };
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================
  public static drawFire (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.FIRE;
    const fullTextWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const sprite = segment.sprite;
    const p = BRAccentsBase.clamp01(segment.progress);

    if (!sprite) {
      return BRAccentsBase.fallbackText(ctx, cfg, segment.text, startX, y, rgb, baseOpacity * p);
    }

    const parts = this.getSyllables(segment);
    const fontSize = BRUtils.extractFontSize(ctx.font);
    const fontScale = BRAccentsBase.getFontScale(ctx.font);

    ctx.save();
    this.forEachSyllableSlice(
        ctx,
        segment,
        parts,
        startX,
        y,
        p,
        _CFG.spreadRatio,
        _CFG.tailCompress,
        (s) => {
          for (let w = 0; w < _CFG.flameWaves; w++) {
            const waveDelay = w * _CFG.waveDelayStep;
            const waveT = BRAccentsBase.clamp01((s.localT - waveDelay) / (1 - waveDelay));
            if (waveT <= 0 || waveT >= 1) {
              continue;
            }
            const easeWave = 1 - Math.pow(1 - waveT, _CFG.waveEasePower);
            const reachMult = 1 + w * _CFG.waveReachStep;
            const scale = 1 + easeWave * _CFG.waveScaleBoost * reachMult;
            const waveAlpha = Math.pow(1 - waveT, _CFG.waveFadePower) * (_CFG.waveMaxAlpha / (1 + w * _CFG.waveReachStep));
            if (waveAlpha > CFG.MIN_OPACITY) {
              const waveX = s.drawBaseX + easeWave * _CFG.waveDriftX * reachMult - (s.sliceLogicalW * (scale - 1)) * _CFG.waveScalePivotX;
              const waveY = s.drawBaseY - fontSize * _CFG.waveHeightOffsetRatio - easeWave * _CFG.flameLiftY * fontScale * reachMult - (sprite.height * (scale - 1)) * 0.5;
              ctx.globalAlpha = baseOpacity * waveAlpha;
              ctx.drawImage(sprite.glowCanvas, s.srcX, 0, s.srcW, sprite.canvas.height, waveX, waveY, s.sliceLogicalW * scale, sprite.height * scale);
            }
          }
        }
    );
    ctx.restore();
    ctx.save();
    this.renderSyllabicPulseBase(ctx, cfg, segment, startX, y, rgb, baseOpacity, { smolderAlpha: _CFG.smolderAlpha });
    ctx.restore();

    return fullTextWidth;
  }

  public static drawPulse (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.PULSE;
    const textWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const parts = this.getSyllables(segment);
    const p = BRAccentsBase.clamp01(segment.progress);

    if (parts.length === 1) {
      const _cfg = CFG.SINGLE_SYLLABLE;
      return this.drawSingleSyllable(
          ctx,
          cfg,
          segment.text,
          textWidth,
          p,
          startX,
          y,
          rgb,
          baseOpacity,
          _cfg.minScale,
          _cfg.bounceAmp
      );
    }

    ctx.save();
    this.renderSyllabicPulseBase(ctx, cfg, segment, startX, y, rgb, baseOpacity, {
      smolderAlpha: _CFG.smolderAlpha,
      pauseWeight: _CFG.pauseWeight,
      accentWeight: _CFG.accentWeight,
      useBounce: true,
    });
    ctx.restore();

    return textWidth;
  }

  public static drawRipple (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.RIPPLE;
    const dpr = brDict['DPR'];
    const fullTextWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const parts = this.getSyllables(segment);
    const sprite = segment.sprite;
    const p = BRAccentsBase.clamp01(segment.progress);
    const epicentreIdx = this.parseSyllableParam(segment.param, parts.length);
    let epicentreX = 0;
    const fontScale = BRAccentsBase.getFontScale(ctx.font);

    if (epicentreIdx !== null) {
      let accW = 0;

      for (let i = 0; i < epicentreIdx; i++) {
        accW += segment.syllableWidths?.[i] ?? ctx.measureText(parts[i]).width;
      }

      epicentreX = accW + (segment.syllableWidths?.[epicentreIdx] ?? ctx.measureText(parts[epicentreIdx]).width) / 2;
    }

    const travelDistance = Math.max(fullTextWidth - epicentreX, _CFG.minTravelDist) + _CFG.travelPad;
    const waveRadius = p * travelDistance * _CFG.waveSpeedMult;
    ctx.save();

    if (sprite) {
      for (let ring = 0; ring < _CFG.ringsCount; ring++) {
        const ringDelay = ring * _CFG.ringDelayStep;
        const ringT = BRAccentsBase.clamp01((p - ringDelay) / (1 - ringDelay));

        if (ringT <= 0 || ringT >= 1) {
          continue;
        }

        const easeRing = BRAccentsBase.easeOutQuad(ringT);
        const scaleX = 1 + easeRing * _CFG.ringScaleXBoost * (1 + ring * _CFG.ringReachStep);
        const scaleY = 1 + easeRing * _CFG.ringScaleYBoost * (1 + ring * _CFG.ringReachStep);
        const ringAlpha = Math.pow(1 - ringT, _CFG.ringFadePower) * (_CFG.ringMaxAlpha / (1 + ring * _CFG.ringAlphaStep));

        if (ringAlpha > CFG.MIN_OPACITY) {
          const pivotX = startX + epicentreX;
          const pivotY = y - CFG.PIVOT_Y_OFFSET * fontScale;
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

    const chars = Array.from(segment.text);
    const baseReveal = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.textRevealDur));
    let cursorX = startX;

    for (let c = 0; c < chars.length; c++) {
      const ch = chars[c];
      const chW = segment.charWidths?.[c] ?? ctx.measureText(ch).width;
      const charCenterRel = (cursorX - startX) + chW / 2;
      const distForward = charCenterRel - epicentreX;
      let crestFactor = 0;

      if (distForward >= -_CFG.waveWidth * _CFG.backCrestRatio) {
        const crestDelta = Math.abs(distForward - waveRadius);

        if (crestDelta < _CFG.waveWidth) {
          crestFactor = Math.cos((crestDelta / _CFG.waveWidth) * (Math.PI / 2)) * (1 - p * _CFG.crestFadeRatio);
        }
      }
      const liftY = -crestFactor * _CFG.crestLiftY * fontScale;
      const scale = 1 + crestFactor * _CFG.crestScaleBoost;

      BRAccentsBase.drawStyledText(ctx, cfg, ch, {
        x: cursorX,
        y: y + liftY,
        rgb,
        alpha: baseOpacity * baseReveal,
        glowColor: cfg.accentColor,
        glowBlur: crestFactor * _CFG.crestGlowBlur * dpr,
        scale,
        pivotX: cursorX + chW / 2,
        pivotY: y - CFG.PIVOT_Y_OFFSET * fontScale + liftY,
      });
      cursorX += chW;
    }

    ctx.restore();

    return fullTextWidth;
  }

  public static drawSparkle (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.SPARKLE;
    const fullTextWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const fontSize = BRUtils.extractFontSize(ctx.font);

    ctx.save();

    const state = this.renderSyllabicPulseBase(ctx, cfg, segment, startX, y, rgb, baseOpacity);
    const zoneX = state.isIgnited ? startX : state.activeX;
    const zoneW = state.isIgnited ? fullTextWidth : Math.max(_CFG.minZoneWidth, state.activeW);
    const baseCount = BRAccentsBase.isMobileViewport() ? Math.round(_CFG.defaultCount * brDict['MOBILE_PARTICLE_RATIO']) : _CFG.defaultCount;
    const count = state.isIgnited ? baseCount * _CFG.ignitedCountMult : baseCount;
    const fadeOut = state.isIgnited ? Math.max(0, 1 - state.stepPhase * _CFG.fadeOutSpeed) : 1;

    if (fadeOut > CFG.MIN_OPACITY && zoneW > 0) {
      const dot = BRAccentsBase.getGlowDot(cfg.accentColor);

      for (let i = 0; i < count; i++) {
        const seed = (state.activeStep + 1) * _CFG.seedStepPrimary + i * _CFG.seedStepSecondary;
        const rx = Math.abs(Math.sin(seed * _CFG.seedFreqX));
        const ry = Math.abs(Math.cos(seed * _CFG.seedFreqY));
        const phase = (seed * _CFG.seedPhaseMult) % (Math.PI * 2);
        const blink = Math.sin(state.stepPhase * Math.PI * 2 + phase);

        if (blink <= _CFG.blinkThreshold) {
          continue;
        }

        const sparkleAlpha = Math.pow((blink - _CFG.blinkThreshold) / (1 - _CFG.blinkThreshold), _CFG.blinkPower) * fadeOut;
        const px = zoneX + rx * zoneW;
        const py = y - fontSize * (_CFG.yBaseRatio + ry * _CFG.ySpreadRatio);
        const radius = (_CFG.radiusBase + (i % _CFG.radiusVariants) * _CFG.radiusStep) * (_CFG.radiusScaleMin + sparkleAlpha * _CFG.radiusScaleBoost);
        BRAccentsBase.drawGlowDot(ctx, dot, px, py, radius, baseOpacity * sparkleAlpha);
      }
    }

    ctx.restore();

    return fullTextWidth;
  }

  public static drawOrbit (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.ORBIT;
    const fullTextWidth = BRAccentsBase.getSegmentWidth(ctx, segment);
    const fontSize = BRUtils.extractFontSize(ctx.font);
    const fontScale = BRAccentsBase.getFontScale(ctx.font);

    ctx.save();

    const state = this.renderSyllabicPulseBase(ctx, cfg, segment, startX, y, rgb, baseOpacity);
    const centerX = state.activeX + state.activeW / 2;
    const centerY = y - fontSize * _CFG.centerYRatio;
    const fadeOut = state.isIgnited ? Math.max(0, 1 - state.stepPhase * _CFG.fadeOutSpeed) : 1;
    const actualCount = BRAccentsBase.isMobileViewport() ? Math.max(_CFG.minMobileCount, Math.round(_CFG.defaultCount * brDict['MOBILE_PARTICLE_RATIO'])) : _CFG.defaultCount;

    if (fadeOut > CFG.MIN_OPACITY && state.activeW > 0) {
      const dot = BRAccentsBase.getGlowDot(cfg.accentColor);
      const easeIn = BRAccentsBase.easeOutCubic(state.stepPhase);
      const orbitRadiusX = (state.activeW * 0.5 + _CFG.orbitPadX * fontScale) * (_CFG.orbitExpandStart - _CFG.orbitExpandShrink * easeIn);
      const orbitRadiusY = (fontSize * _CFG.orbitYRatio + _CFG.orbitPadY * fontScale) * (_CFG.orbitExpandStart - _CFG.orbitExpandShrink * easeIn);

      for (let i = 0; i < actualCount; i++) {
        const seed = (state.activeStep + 1) * _CFG.seedStepPrimary + i * _CFG.seedStepSecondary;
        const slowAngle = (i / actualCount) * Math.PI * 2 + state.stepPhase * (_CFG.angleSpeedBase + (i % 2) * _CFG.angleSpeedAlt);
        const driftX = Math.sin(state.stepPhase * _CFG.driftFreqX + seed) * _CFG.driftAmpX;
        const driftY = Math.cos(state.stepPhase + seed * _CFG.driftFreqY) * _CFG.driftAmpY;
        const px = centerX + Math.cos(slowAngle) * orbitRadiusX + driftX;
        const py = centerY + Math.sin(slowAngle) * orbitRadiusY + driftY;
        const glowPulse = _CFG.pulseBase + _CFG.pulseAmp * Math.sin(segment.progress * _CFG.pulseFreq + seed);
        const lifeAlpha = Math.sin(Math.min(1, state.stepPhase * _CFG.lifeSpeed) * Math.PI);
        const particleAlpha = lifeAlpha * fadeOut * glowPulse * _CFG.maxAlpha;

        if (particleAlpha <= CFG.MIN_OPACITY) {
          continue;
        }

        BRAccentsBase.drawGlowDot(ctx, dot, px, py, _CFG.radiusBase + (i % _CFG.radiusVariants) * _CFG.radiusStep, baseOpacity * particleAlpha);
      }
    }

    ctx.restore();

    return fullTextWidth;
  }
}
