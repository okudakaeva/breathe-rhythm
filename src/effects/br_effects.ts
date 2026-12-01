import { BRContext, BRCtxMetrics, BRDestroyMode, BREffectType, BREngineConfig, BRFocalSize, BRFocalSymbol, BRRGB } from '../types.ts';
import { BRParticle } from './br_particle.ts';
import { BRTags } from '../br_tags.ts';
import { BRAccentsBase, BRRenderSegment } from './br_accents_base.ts';
import { BRAccentsMask, BRTextMaskMode } from './br_accents_mask.ts';
import { BRAccentsParticle, BRParticleEffectMode } from './br_accents_particles.ts';
import { BRAccentsSyllabic } from './br_accents_syllabic.ts';
import { BRAccentsSimple } from './br_accents_simple.ts';
import { BRAccentsFocal } from './br_accents_focal.ts';
import { BRAccentsDestroy } from './br_accents_destroy.ts';
import { BRCaesura } from '../br_caesura.ts';

export {
  BRAccentsBase,
  BRRenderSegment,
  BRMaskParticle,
  BRWindGustParticle,
  BRTextSprite,
} from './br_accents_base.ts';

type BRSegmentDrawer = (
    ctx: BRContext,
    cfg: BREngineConfig,
    segment: BRRenderSegment,
    startX: number,
    y: number,
    rgb: BRRGB,
    baseOpacity: number
) => number;

export class BREffects {
  private static readonly drawers: Record<string, BRSegmentDrawer> = {
    fireflies: (...args) => BRAccentsMask.drawFireflies(...args),
    sand: (...args) => BRAccentsMask.drawSand(...args),
    glitter: (...args) => BRAccentsMask.drawShimmer(...args),
    breeze: (...args) => BRAccentsMask.drawBreeze(...args),
    frost: (...args) => BRAccentsMask.drawFrost(...args),
    constellation: (...args) => BRAccentsMask.drawConstellation(...args),
    wind: (...args) => BRAccentsParticle.drawWind(...args),
    embers: (...args) => BRAccentsParticle.drawEmbers(...args),
    snow: (...args) => BRAccentsParticle.drawSnow(...args),
    sparks: (...args) => BRAccentsParticle.drawSparks(...args),
    dandelion: (...args) => BRAccentsParticle.drawDandelion(...args),
    echo: (...args) => BRAccentsSimple.drawEcho(...args),
    mirror: (...args) => BRAccentsSimple.drawMirror(...args),
    water: (...args) => BRAccentsSimple.drawWater(...args),
    grow: (...args) => BRAccentsSimple.drawGrow(...args),
    fire: (...args) => BRAccentsSyllabic.drawFire(...args),
    pulse: (...args) => BRAccentsSyllabic.drawPulse(...args),
    ripple: (...args) => BRAccentsSyllabic.drawRipple(...args),
    sparkle: (...args) => BRAccentsSyllabic.drawSparkle(...args),
    orbit: (...args) => BRAccentsSyllabic.drawOrbit(...args),
    scatter: (...args) => BRAccentsDestroy.drawSegment(...args),
    fracture: (...args) => BRAccentsDestroy.drawSegment(...args),
    wash: (...args) => BRAccentsDestroy.drawSegment(...args),
    erase: (...args) => BRAccentsDestroy.drawSegment(...args),
    dissolve: (...args) => BRAccentsDestroy.drawSegment(...args),
    burn: (...args) => BRAccentsDestroy.drawSegment(...args),
  };

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public static get hasParticles (): boolean {
    return BRParticle.hasActive || BRAccentsFocal.hasActive;
  }

  public static reset (cfg: BREngineConfig, prerender: boolean = true): void {
    BRParticle.reset();
    BRAccentsFocal.reset(cfg, prerender);
  }

  public static createSegment (
      ctx: BRContext,
      cfg: BREngineConfig,
      metrix: BRCtxMetrics,
      tag: string,
      text: string,
      duration: number,
      param?: string,
  ): BRRenderSegment {
    ctx.font = metrix.font;
    ctx.letterSpacing = metrix.letterSpacing;

    const type = BRTags.getType(tag);
    const chars = Array.from(text);
    const charWidths = chars.map(ch => ctx.measureText(ch).width);
    const totalWidth = ctx.measureText(text).width;

    const segment: BRRenderSegment = {
      text,
      tag,
      type,
      param,
      progress: 0,
      duration,
      totalWidth,
      charWidths,
    };

    switch (type) {
      case 'mask': {
        segment.grains = BRAccentsMask.sampleTextMask(ctx, metrix, text, tag as BRTextMaskMode);
        if (tag === 'constellation' && segment.grains.length > 0) {
          segment.constellationLinks = BRAccentsMask.buildConstellationLinks(segment.grains);
        }
        break;
      }
      case 'particles': {
        if (tag === 'wind') {
          segment.gusts = BRAccentsParticle.createWindGusts(ctx, metrix, text);
        } else {
          segment.flowParticles = BRAccentsParticle.createFlowParticles(
              ctx,
              metrix,
              segment,
              tag as Exclude<BRParticleEffectMode, 'wind'>
          );
        }
        break;
      }
      case 'syllabic': {
        segment.sprite = BRAccentsBase.createTextSprite(ctx, cfg, metrix, text);
        const syllables = BRCaesura.splitIntoSyllables(text);
        segment.syllables = syllables;
        segment.syllableWidths = syllables.map(s => ctx.measureText(s).width);
        break;
      }
      case 'simple': {
        segment.sprite = BRAccentsBase.createTextSprite(ctx, cfg, metrix, text);
        break;
      }
      case 'destroy': {
        segment.sprite = BRAccentsBase.createTextSprite(ctx, cfg, metrix, text, 0);
        segment.destroyState = BRAccentsDestroy.createState(ctx, cfg, metrix, tag as BRDestroyMode, text);
        break;
      }
    }

    return segment;
  }

  public static disposeSegment (segment: BRRenderSegment, forceSprite: boolean = false): void {
    if (segment.sprite && forceSprite) {
      BRAccentsBase.disposeTextSprite(segment.sprite);
      segment.sprite = undefined;
    }

    if (segment.destroyState && forceSprite) {
      BRAccentsDestroy.disposeState(segment.destroyState);
      segment.destroyState = undefined;
    }

    segment.grains = undefined;
    segment.constellationLinks = undefined;
    segment.gusts = undefined;
    segment.flowParticles = undefined;
    segment.syllables = undefined;
    segment.charWidths = undefined;
    segment.syllableWidths = undefined;
  }

  public static drawSegment (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
  ): number {
    const drawer = segment.tag ? this.drawers[segment.tag] : undefined;

    if (drawer) {
      return drawer(ctx, cfg, segment, startX, y, rgb, baseOpacity);
    }

    return BRAccentsBase.fallbackText(ctx, cfg, segment.text, startX, y, rgb, baseOpacity * segment.progress);
  }

  public static triggerFlash (
      ctx: BRContext,
      cfg: BREngineConfig,
      centerX: number,
      centerY: number,
      spreadX: number,
      count: number = 60
  ): void {
    BRAccentsParticle.createFlashParticles(ctx, cfg, centerX, centerY, spreadX, count);
  }

  public static drawParticles (ctx: BRContext): void {
    BRParticle.updateAndDraw(ctx);
  }

  public static triggerFocal (
      symbol: BRFocalSymbol,
      size: BRFocalSize,
      x: number,
      y: number,
      charWidth: number,
      alignRightEdge: boolean
  ): void {
    BRAccentsFocal.trigger(symbol, size, x, y, charWidth, alignRightEdge);
  }

  public static drawFocals (ctx: BRContext, cfg: BREngineConfig, dt: number): void {
    BRAccentsFocal.updateAndDraw(ctx, cfg, dt);
  }

  public static rebuildSegmentSprite (
      ctx: BRContext,
      cfg: BREngineConfig,
      metrix: BRCtxMetrics,
      segment: BRRenderSegment
  ): void {
    if (segment.type === BREffectType.destroy && segment.tag) {
      BRAccentsBase.disposeTextSprite(segment.sprite);
      BRAccentsDestroy.disposeState(segment.destroyState);
      segment.sprite = BRAccentsBase.createTextSprite(ctx, cfg, metrix, segment.text, 0);
      segment.destroyState = BRAccentsDestroy.createState(
          ctx,
          cfg,
          metrix,
          segment.tag as BRDestroyMode,
          segment.text
      );
      return;
    }

    if (!segment.sprite) {
      return;
    }

    if (segment.progress < 1) {
      BRAccentsBase.disposeTextSprite(segment.sprite);
      segment.sprite = BRAccentsBase.createTextSprite(
          ctx,
          cfg,
          metrix,
          segment.text,
      );
    }
  }
}
