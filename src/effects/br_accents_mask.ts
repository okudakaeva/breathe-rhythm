import { BRContext, BRCtxMetrics, BREngineConfig, BRRGB } from '../types.ts';
import { BRAccentsBase, BRMaskParticle, BRRenderSegment } from './br_accents_base.ts';
import { brDict } from '../br_dictionary.ts';
import { BRUtils } from '../br_utils';

export type BRTextMaskMode = 'sand' | 'fireflies' | 'glitter' | 'breeze' | 'frost' | 'constellation';

const CFG = {
  ALPHA_THRESHOLD: 110,
  PAD_X: 16,
  PAD_Y_RATIO: 0.7,
  HEIGHT_RATIO: 1.6,
  DOT_BLUR: 8,
  MIN_ALPHA: 0.005,
  MIN_OPACITY: 0.01,
  CONSTELLATION_LINK_DIST: 22,
  CONSTELLATION_LINE_WIDTH: 0.8,
  SAMPLE_STEP: { constellation: 6, fireflies: 3, default: 2 },

  FROST_SEEDS: {
    charsPerSeed: 4,
    minSeeds: 2,
    xMargin: 0.2,
    xJitter: 0.6,
    yBaseRatio: 0.15,
    yJitterRatio: 0.55,
    minSpread: 40,
  },

  SPAWN: {
    frost: {
      sizeMin: 0.7,
      sizeRange: 1.1,
      delaySpread: 0.55,
      delayJitter: 0.08,
      pulseMin: 10,
      pulseRange: 10,
    },
    constellation: {
      jitterRange: 6,
      sizeMin: 1.1,
      sizeRange: 1.3,
      delaySpread: 0.35,
      delayJitter: 0.1,
      pulseMin: 8,
      pulseRange: 8,
    },
    breeze: {
      windDistMin: 140,
      windDistRange: 160,
      yScatter: 42,
      sizeMin: 0.55,
      sizeRange: 1.15,
      zigzagFreqMin: 1.2,
      zigzagFreqRange: 1.6,
      zigzagAmpRange: 18,
      delaySpread: 0.48,
      delayJitter: 0.1,
    },
    glitter: {
      sizeMin: 0.7,
      sizeRange: 1.1,
      delaySpread: 0.65,
      pulseMin: 14,
      pulseRange: 18,
    },
    fireflies: {
      radiusMin: 14,
      radiusRange: 28,
      xBias: -10,
      sizeMin: 1.2,
      sizeRange: 1.6,
      zigzagFreqMin: 0.8,
      zigzagFreqRange: 1.2,
      zigzagAmpRange: 16,
      delaySpread: 0.6,
      delayJitter: 0.06,
      pulseMin: 6,
      pulseRange: 6,
    },
    sand: {
      xScatter: 48,
      xBias: 0.35,
      yScatter: 32,
      sizeMin: 0.8,
      sizeRange: 1.3,
      zigzagFreqMin: 1.5,
      zigzagFreqRange: 2,
      zigzagAmpRange: 14,
      delaySpread: 0.25,
      delayJitter: 0.1,
    },
  },

  FIREFLIES: {
    travelWindow: 0.36,
    settleWindow: 0.25,
    textSpread: 0.55,
    textStart: 0.22,
    textRevealDur: 0.28,
    easePower: 4,
    fadeInSpeed: 3.5,
    pulseBase: 0.75,
    pulseAmp: 0.25,
    blurBase: 10,
    blurPulseBoost: 8,
    sizeStart: 1.1,
    sizeShrink: 0.2,
  },
  SAND: {
    revealStart: 0.45,
    fadeOutStart: 0.65,
    travelBase: 0.75,
    travelDelayWeight: 0.5,
    fadeInSpeed: 3,
    maxAlpha: 0.9,
    blur: 6,
    sizeShrink: 0.25,
  },
  SHIMMER: {
    settleStart: 0.75,
    settleDur: 0.25,
    textSpread: 0.65,
    textRevealDur: 0.25,
    baseTextAlpha: 0.72,
    settleTextBoost: 0.28,
    fadeOutStart: 0.78,
    sparkleThreshold: 0.2,
    sparklePower: 2.2,
    blurBase: 6,
    blurBoost: 10,
    sizeBase: 0.8,
    sizeBoost: 0.6,
  },
  BREEZE: {
    textSpread: 0.45,
    textStart: 0.32,
    textRevealDur: 0.25,
    fadeOutStart: 0.72,
    travelWindow: 0.44,
    easePower: 3.4,
    fadeInSpeed: 4,
    maxAlpha: 0.9,
    blurBase: 3,
    blurMotionBoost: 6,
    sizeStart: 1.15,
    sizeShrink: 0.3,
  },
  FROST: {
    revealStart: 0.45,
    fadeOutStart: 0.72,
    growDur: 0.25,
    fadeInSpeed: 2.5,
    sparkBase: 0.65,
    sparkAmp: 0.35,
    blurBase: 4,
    blurFlashBoost: 12,
    sizeBase: 0.6,
    sizeGrowBoost: 0.4,
    sizeFlashBoost: 0.4,
  },
  CONSTELLATION: {
    revealStart: 0.55,
    fadeOutStart: 0.75,
    lineStart: 0.2,
    lineDur: 0.45,
    lineMaxAlpha: 0.55,
    starAppearDur: 0.22,
    twinkleBase: 0.7,
    twinkleAmp: 0.3,
    blurBase: 8,
    blurTwinkleBoost: 8,
    sizeBase: 0.85,
    sizeTwinkleBoost: 0.25,
  },
} as const;

export class BRAccentsMask {
  private static drawMaskParticles (
      ctx: BRContext,
      cfg: BREngineConfig,
      grains: BRMaskParticle[],
      startX: number,
      y: number,
      baseOpacity: number,
      calcState: (g: BRMaskParticle) => { localT: number; alpha: number; blur: number; size: number; ease: number } | null
  ): void {
    const dot = BRAccentsBase.getGlowDot(cfg.accentColor);

    ctx.save();

    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];
      const state = calcState(g);

      if (!state || state.alpha <= CFG.MIN_ALPHA) {
        continue;
      }

      const dx = g.targetX - g.startX;
      const dy = g.targetY - g.startY;
      const dist = Math.hypot(dx, dy) || 1;
      const wave = Math.sin(state.localT * g.zigzagFreq + g.phase) * g.zigzagAmp * (1 - state.ease);

      const curX = startX + g.startX + dx * state.ease + (-dy / dist) * wave;
      const curY = y + g.startY + dy * state.ease + (dx / dist) * wave;

      BRAccentsBase.drawGlowDot(ctx, dot, curX, curY, state.size, baseOpacity * state.alpha);
    }

    ctx.restore();
  }

  private static createParticleForMode (
      mode: BRTextMaskMode,
      targetX: number,
      targetY: number,
      xNorm: number,
      textWidth: number,
      frostSeeds: Array<{ x: number; y: number }>
  ): BRMaskParticle {
    switch (mode) {
      case 'frost': {
        const _CFG = CFG.SPAWN.frost;
        let minDist = Infinity;

        for (let s = 0; s < frostSeeds.length; s++) {
          const d = Math.hypot(targetX - frostSeeds[s].x, targetY - frostSeeds[s].y);
          if (d < minDist) {
            minDist = d;
          }
        }

        const maxSpread = Math.max(CFG.FROST_SEEDS.minSpread, textWidth / Math.max(1, frostSeeds.length));
        const distRatio = BRAccentsBase.clamp01(minDist / maxSpread);

        return {
          targetX,
          targetY,
          startX: targetX,
          startY: targetY,
          size: Math.random() * _CFG.sizeRange + _CFG.sizeMin,
          zigzagFreq: 0,
          zigzagAmp: 0,
          phase: Math.random() * Math.PI * 2,
          delayRatio: distRatio * _CFG.delaySpread + Math.random() * _CFG.delayJitter,
          pulseSpeed: _CFG.pulseMin + Math.random() * _CFG.pulseRange,
        };
      }
      case 'constellation': {
        const _CFG = CFG.SPAWN.constellation;

        return {
          targetX,
          targetY,
          startX: targetX + (Math.random() - 0.5) * _CFG.jitterRange,
          startY: targetY + (Math.random() - 0.5) * _CFG.jitterRange,
          size: Math.random() * _CFG.sizeRange + _CFG.sizeMin,
          zigzagFreq: 0,
          zigzagAmp: 0,
          phase: Math.random() * Math.PI * 2,
          delayRatio: xNorm * _CFG.delaySpread + Math.random() * _CFG.delayJitter,
          pulseSpeed: _CFG.pulseMin + Math.random() * _CFG.pulseRange,
        };
      }
      case 'breeze': {
        const _CFG = CFG.SPAWN.breeze;
        const windDist = _CFG.windDistMin + Math.random() * _CFG.windDistRange;

        return {
          targetX,
          targetY,
          startX: targetX - windDist,
          startY: targetY + (Math.random() - 0.5) * _CFG.yScatter,
          size: Math.random() * _CFG.sizeRange + _CFG.sizeMin,
          zigzagFreq: (_CFG.zigzagFreqMin + Math.random() * _CFG.zigzagFreqRange) * Math.PI,
          zigzagAmp: (Math.random() - 0.5) * _CFG.zigzagAmpRange,
          phase: Math.random() * Math.PI * 2,
          delayRatio: xNorm * _CFG.delaySpread + Math.random() * _CFG.delayJitter,
          pulseSpeed: 0,
        };
      }
      case 'glitter': {
        const _CFG = CFG.SPAWN.glitter;

        return {
          targetX,
          targetY,
          startX: targetX,
          startY: targetY,
          size: Math.random() * _CFG.sizeRange + _CFG.sizeMin,
          zigzagFreq: 0,
          zigzagAmp: 0,
          phase: Math.random() * Math.PI * 2,
          delayRatio: xNorm * _CFG.delaySpread,
          pulseSpeed: _CFG.pulseMin + Math.random() * _CFG.pulseRange,
        };
      }
      case 'fireflies': {
        const _CFG = CFG.SPAWN.fireflies;
        const angle = Math.random() * Math.PI * 2;
        const radius = _CFG.radiusMin + Math.random() * _CFG.radiusRange;

        return {
          targetX,
          targetY,
          startX: targetX + Math.cos(angle) * radius + _CFG.xBias,
          startY: targetY + Math.sin(angle) * radius,
          size: Math.random() * _CFG.sizeRange + _CFG.sizeMin,
          zigzagFreq: (Math.random() * _CFG.zigzagFreqRange + _CFG.zigzagFreqMin) * Math.PI,
          zigzagAmp: (Math.random() - 0.5) * _CFG.zigzagAmpRange,
          phase: Math.random() * Math.PI * 2,
          delayRatio: xNorm * _CFG.delaySpread + Math.random() * _CFG.delayJitter,
          pulseSpeed: _CFG.pulseMin + Math.random() * _CFG.pulseRange,
        };
      }
      case 'sand':
      default: {
        const _CFG = CFG.SPAWN.sand;

        return {
          targetX,
          targetY,
          startX: targetX + (Math.random() - _CFG.xBias) * _CFG.xScatter,
          startY: targetY + (Math.random() - 0.5) * _CFG.yScatter,
          size: Math.random() * _CFG.sizeRange + _CFG.sizeMin,
          zigzagFreq: (Math.random() * _CFG.zigzagFreqRange + _CFG.zigzagFreqMin) * Math.PI,
          zigzagAmp: (Math.random() - 0.5) * _CFG.zigzagAmpRange,
          phase: Math.random() * Math.PI * 2,
          delayRatio: xNorm * _CFG.delaySpread + Math.random() * _CFG.delayJitter,
          pulseSpeed: 0,
        };
      }
    }
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static buildConstellationLinks (
      grains: BRMaskParticle[],
  ): Array<[number, number]> {
    const links: Array<[number, number]> = [];
    const maxDistSq = CFG.CONSTELLATION_LINK_DIST * CFG.CONSTELLATION_LINK_DIST;

    for (let i = 0; i < grains.length; i++) {
      const a = grains[i];

      for (let j = i + 1; j < grains.length; j++) {

        const b = grains[j];
        const dx = a.targetX - b.targetX;

        if (Math.abs(dx) > CFG.CONSTELLATION_LINK_DIST) {
          continue;
        }

        const dy = a.targetY - b.targetY;

        if (dx * dx + dy * dy <= maxDistSq) {
          links.push([i, j]);
        }
      }
    }

    return links;
  }

  public static sampleTextMask (
      ctx: BRContext,
      metrix: BRCtxMetrics,
      text: string,
      mode: BRTextMaskMode = 'sand',
  ): BRMaskParticle[] {
    ctx.font = metrix.font;
    ctx.letterSpacing = metrix.letterSpacing;

    const textWidth = Math.ceil(ctx.measureText(text).width);
    const fontSize = BRUtils.extractFontSize(metrix.font);
    const padY = Math.ceil(fontSize * CFG.PAD_Y_RATIO);
    const maskW = Math.max(brDict['SPRITE_MIN_SIZE'], textWidth + CFG.PAD_X * 2);
    const maskH = Math.max(brDict['SPRITE_MIN_SIZE'], Math.ceil(fontSize * CFG.HEIGHT_RATIO) + padY * 2);
    const baselineY = padY + fontSize;
    const offscreen = document.createElement('canvas');
    const octx = offscreen.getContext(brDict['CONTEXT']);

    offscreen.width = maskW;
    offscreen.height = maskH;

    if (!octx) {
      return [];
    }

    octx.font = metrix.font;
    octx.letterSpacing = metrix.letterSpacing;
    octx.textAlign = 'left';
    octx.textBaseline = 'alphabetic';
    octx.fillStyle = brDict['WHITE'];
    octx.fillText(text, CFG.PAD_X, baselineY);

    const imgData = octx.getImageData(0, 0, maskW, maskH).data;
    const _CFG = CFG.SAMPLE_STEP;
    const _CFG_SEEDS = CFG.FROST_SEEDS;
    const grains: BRMaskParticle[] = [];
    const baseStep = mode === 'constellation' ? _CFG.constellation : mode === 'fireflies' ? _CFG.fireflies : _CFG.default;
    const step = BRAccentsBase.isMobileViewport() ? baseStep + 1 : baseStep;
    const frostSeedsCount = Math.max(_CFG_SEEDS.minSeeds, Math.ceil(text.length / _CFG_SEEDS.charsPerSeed));
    const frostSeeds: Array<{ x: number; y: number }> = [];

    if (mode === 'frost') {
      for (let s = 0; s < frostSeedsCount; s++) {
        frostSeeds.push({
          x: ((s + _CFG_SEEDS.xMargin + Math.random() * _CFG_SEEDS.xJitter) / frostSeedsCount) * Math.max(1, textWidth),
          y: -fontSize * (_CFG_SEEDS.yBaseRatio + Math.random() * _CFG_SEEDS.yJitterRatio),
        });
      }
    }

    for (let py = 0; py < maskH; py += step) {
      for (let px = 0; px < maskW; px += step) {
        if (imgData[(py * maskW + px) * 4 + 3] <= CFG.ALPHA_THRESHOLD) {
          continue;
        }

        const targetX = px - CFG.PAD_X;
        const targetY = py - baselineY;
        const xNorm = BRAccentsBase.clamp01(targetX / Math.max(1, textWidth));

        grains.push(this.createParticleForMode(mode, targetX, targetY, xNorm, textWidth, frostSeeds));
      }
    }

    return grains;
  }

  public static drawFireflies (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.FIREFLIES;
    return BRAccentsBase.drawMaskOrFallback(
        ctx,
        cfg,
        segment,
        startX,
        y,
        rgb,
        baseOpacity,
        (grains) => {
          BRAccentsBase.drawCharReveal(ctx, cfg, segment, startX, y, rgb, baseOpacity, segment.progress, {
            spreadRatio: _CFG.textSpread,
            startOffset: _CFG.textStart,
            revealDur: _CFG.textRevealDur,
          });

          this.drawMaskParticles(ctx, cfg, grains, startX, y, baseOpacity, (g) => {
            const localT = BRAccentsBase.clamp01((segment.progress - g.delayRatio) / _CFG.travelWindow);

            if (localT <= 0) {
              return null;
            }

            const overtime = Math.max(0, (segment.progress - (g.delayRatio + _CFG.travelWindow)) / _CFG.settleWindow);

            if (overtime >= 1) {
              return null;
            }

            const ease = 1 - Math.pow(1 - localT, _CFG.easePower);
            const pulse = _CFG.pulseBase + _CFG.pulseAmp * Math.sin(segment.progress * g.pulseSpeed + g.phase);

            return {
              localT,
              ease,
              alpha: Math.min(1, localT * _CFG.fadeInSpeed) * (1 - overtime) * pulse,
              blur: _CFG.blurBase + _CFG.blurPulseBoost * pulse,
              size: g.size * (_CFG.sizeStart - ease * _CFG.sizeShrink),
            };
          });
        }
    );
  }

  public static drawSand (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.SAND;

    return BRAccentsBase.drawMaskOrFallback(
        ctx,
        cfg,
        segment,
        startX,
        y,
        rgb,
        baseOpacity,
        (grains) => {
          BRAccentsBase.drawTextReveal(
              ctx,
              cfg,
              segment.text,
              startX,
              y,
              rgb,
              baseOpacity,
              segment.progress,
              _CFG.revealStart,
              false,
          );

          const fadeOut = BRAccentsBase.fadeOutWindow(segment.progress, _CFG.fadeOutStart);

          if (fadeOut > CFG.MIN_OPACITY) {
            this.drawMaskParticles(ctx, cfg, grains, startX, y, baseOpacity, (g) => {
              const localT = BRAccentsBase.clamp01(
                  (segment.progress - g.delayRatio) / (_CFG.travelBase - g.delayRatio * _CFG.travelDelayWeight)
              );
              if (localT <= 0) {
                return null;
              }

              const ease = BRAccentsBase.easeOutCubic(localT);

              return {
                localT,
                ease,
                alpha: Math.min(1, localT * _CFG.fadeInSpeed) * fadeOut * _CFG.maxAlpha,
                blur: _CFG.blur,
                size: g.size * (1 - ease * _CFG.sizeShrink),
              };
            });
          }
        }
    );
  }

  public static drawShimmer (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number
  ): number {
    const _CFG = CFG.SHIMMER;

    return BRAccentsBase.drawMaskOrFallback(
        ctx,
        cfg,
        segment,
        startX,
        y,
        rgb,
        baseOpacity,
        (grains) => {
          const p = BRAccentsBase.clamp01(segment.progress);
          const finalSettle = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(
              (p - _CFG.settleStart) / _CFG.settleDur)
          );
          const fadeOut = BRAccentsBase.fadeOutWindow(p, _CFG.fadeOutStart);

          BRAccentsBase.drawCharReveal(ctx, cfg, segment, startX, y, rgb, baseOpacity, p, {
            spreadRatio: _CFG.textSpread,
            revealDur: _CFG.textRevealDur,
            alphaMod: (ease) =>
                ease * (_CFG.baseTextAlpha + _CFG.settleTextBoost * finalSettle),
          });

          if (fadeOut > CFG.MIN_OPACITY) {
            this.drawMaskParticles(ctx, cfg, grains, startX, y, baseOpacity, (g) => {

              if (p < g.delayRatio) {
                return null;
              }

              const rawWave = Math.sin(p * g.pulseSpeed + g.phase);

              if (rawWave <= _CFG.sparkleThreshold) {
                return null;
              }

              const sparkle = Math.pow(
                  (rawWave - _CFG.sparkleThreshold) / (1 - _CFG.sparkleThreshold), _CFG.sparklePower
              );

              return {
                localT: 1,
                ease: 1,
                alpha: sparkle * fadeOut,
                blur: _CFG.blurBase + sparkle * _CFG.blurBoost,
                size: g.size * (_CFG.sizeBase + sparkle * _CFG.sizeBoost),
              };
            });
          }
        }
    );
  }

  public static drawBreeze (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number
  ): number {
    const _CFG = CFG.BREEZE;

    return BRAccentsBase.drawMaskOrFallback(
        ctx,
        cfg,
        segment,
        startX,
        y,
        rgb,
        baseOpacity,
        (grains) => {
          const p = BRAccentsBase.clamp01(segment.progress);
          const fadeOut = BRAccentsBase.fadeOutWindow(p, _CFG.fadeOutStart);

          BRAccentsBase.drawCharReveal(ctx, cfg, segment, startX, y, rgb, baseOpacity, p, {
            spreadRatio: _CFG.textSpread,
            startOffset: _CFG.textStart,
            revealDur: _CFG.textRevealDur,
          });

          if (fadeOut > CFG.MIN_OPACITY) {
            this.drawMaskParticles(ctx, cfg, grains, startX, y, baseOpacity, (g) => {
              const localT = BRAccentsBase.clamp01((p - g.delayRatio) / _CFG.travelWindow);

              if (localT <= 0) {
                return null;
              }

              const ease = 1 - Math.pow(1 - localT, _CFG.easePower);
              const fadeIn = Math.min(1, localT * _CFG.fadeInSpeed);

              return {
                localT,
                ease,
                alpha: fadeIn * fadeOut * _CFG.maxAlpha,
                blur: (1 - ease) * _CFG.blurMotionBoost + _CFG.blurBase,
                size: g.size * (_CFG.sizeStart - ease * _CFG.sizeShrink),
              };
            });
          }
        }
    );
  }

  public static drawFrost (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number
  ): number {
    const _CFG = CFG.FROST;

    return BRAccentsBase.drawMaskOrFallback(
        ctx,
        cfg,
        segment,
        startX,
        y,
        rgb,
        baseOpacity,
        (grains) => {
          const p = BRAccentsBase.clamp01(segment.progress);
          const fadeOut = BRAccentsBase.fadeOutWindow(p, _CFG.fadeOutStart);

          BRAccentsBase.drawTextReveal(ctx, cfg, segment.text, startX, y, rgb, baseOpacity, p, _CFG.revealStart);

          if (fadeOut > CFG.MIN_OPACITY) {
            this.drawMaskParticles(ctx, cfg, grains, startX, y, baseOpacity, (g) => {
              const growT = BRAccentsBase.clamp01((p - g.delayRatio) / _CFG.growDur);

              if (growT <= 0) {
                return null;
              }

              const flash = Math.sin(growT * Math.PI);
              const crystalSpark = _CFG.sparkBase + _CFG.sparkAmp * Math.sin(p * g.pulseSpeed + g.phase);
              const sizeMult = _CFG.sizeBase + _CFG.sizeGrowBoost * BRAccentsBase.easeOutCubic(growT) + flash * _CFG.sizeFlashBoost;

              return {
                localT: 1,
                ease: 1,
                alpha: Math.min(1, growT * _CFG.fadeInSpeed) * fadeOut * crystalSpark,
                blur: _CFG.blurBase + flash * _CFG.blurFlashBoost,
                size: g.size * sizeMult,
              };
            });
          }
        }
    );
  }

  public static drawConstellation (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const _CFG = CFG.CONSTELLATION;
    const dpr = brDict['DPR'];

    return BRAccentsBase.drawMaskOrFallback(ctx, cfg, segment, startX, y, rgb, baseOpacity, (grains) => {
      const p = BRAccentsBase.clamp01(segment.progress);
      const fadeOut = BRAccentsBase.fadeOutWindow(p, _CFG.fadeOutStart);

      BRAccentsBase.drawTextReveal(ctx, cfg, segment.text, startX, y, rgb, baseOpacity, p, _CFG.revealStart);

      if (fadeOut > CFG.MIN_OPACITY) {
        const linePhase = BRAccentsBase.clamp01((p - _CFG.lineStart) / _CFG.lineDur);
        const links = segment.constellationLinks ?? BRAccentsMask.buildConstellationLinks(grains);

        if (linePhase > CFG.MIN_OPACITY && links.length > 0) {
          ctx.save();
          ctx.strokeStyle = cfg.accentColor;
          ctx.lineWidth = CFG.CONSTELLATION_LINE_WIDTH * dpr;
          ctx.globalAlpha = baseOpacity * linePhase * fadeOut * _CFG.lineMaxAlpha;
          ctx.beginPath();
          for (let k = 0; k < links.length; k++) {
            const [i, j] = links[k];
            const a = grains[i];
            const b = grains[j];
            if (p < a.delayRatio || p < b.delayRatio) {
              continue;
            }
            ctx.moveTo(startX + a.targetX, y + a.targetY);
            ctx.lineTo(startX + b.targetX, y + b.targetY);
          }
          ctx.stroke();
          ctx.restore();
        }

        this.drawMaskParticles(ctx, cfg, grains, startX, y, baseOpacity, (g) => {
          const starAppear = BRAccentsBase.clamp01((p - g.delayRatio) / _CFG.starAppearDur);

          if (starAppear <= 0) {
            return null;
          }

          const twinkle = _CFG.twinkleBase + _CFG.twinkleAmp * Math.sin(p * g.pulseSpeed + g.phase);
          const ease = BRAccentsBase.easeOutCubic(starAppear);

          return {
            localT: starAppear,
            ease,
            alpha: ease * fadeOut * twinkle,
            blur: _CFG.blurBase + twinkle * _CFG.blurTwinkleBoost,
            size: g.size * (_CFG.sizeBase + twinkle * _CFG.sizeTwinkleBoost),
          };
        });
      }
    });
  }
}
