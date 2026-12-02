import {
  BR_FOCAL_PARTICLES,
  BR_FOCAL_SIZES,
  BR_FOCAL_TAGS,
  BRContext,
  BREngineConfig,
  BRFocalSize,
  BRFocalSymbol,
  createGuard,
} from '../types.ts';
import { BRAccentsBase } from './br_accents_base.ts';
import { brDict } from '../br_dictionary.ts';
import { BR_FOCAL_CFG, BR_FOCAL_SYM, BR_FOCAL_SYM_CFG } from './br_focal_dict.ts';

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
  flyAngle?: number;
  flyDist?: number;
  flutterAmp?: number;
  flutterFreq?: number;
  hasGrapes?: boolean;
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


const CFG = BR_FOCAL_CFG;
const SPRITE_SIZE = CFG.SVG_VIEWBOX_SIZE + CFG.SPRITE_GLOW_PAD;

export class BRAccentsFocal {
  private static instanceCounter = 0;
  private static spriteCache = new Map<string, BRFocalSprite>();
  private static _instances: BRFocalInstance[] = [];
  private static readonly SVG_SHAPES: Record<Exclude<BRFocalSymbol, 'tear'>, Record<BRFocalSize, string>> = BR_FOCAL_SYM;
  private static isSymbol = createGuard([...BR_FOCAL_TAGS, ...BR_FOCAL_PARTICLES]);

  private static isFlower = (symbol: BRFocalSymbol): boolean =>
      BRAccentsFocal.isSymbol(symbol, 'bloom') ||
      BRAccentsFocal.isSymbol(symbol, 'rose') ||
      BRAccentsFocal.isSymbol(symbol, 'tulip');
  private static isScaled = (symbol: BRFocalSymbol): boolean =>
      BRAccentsFocal.isFlower(symbol) ||
      BRAccentsFocal.isSymbol(symbol, 'heart') ||
      BRAccentsFocal.isSymbol(symbol, 'butterfly') ||
      BRAccentsFocal.isSymbol(symbol, 'maple') ||
      BRAccentsFocal.isSymbol(symbol, 'snowflake');

  private static getAnchorPos (inst: BRFocalInstance, fontScale: number): { cx: number; cy: number } {
    const preset = BR_FOCAL_SYM_CFG[inst.symbol][inst.size];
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
    const cached = BRAccentsFocal.spriteCache.get(key);

    if (cached) {
      return cached;
    }

    const pxSize = Math.ceil(SPRITE_SIZE * dpr);
    const canvas = document.createElement('canvas');

    canvas.width = pxSize;
    canvas.height = pxSize;

    const sprite: BRFocalSprite = { canvas, size: SPRITE_SIZE };
    const rawSvg = BRAccentsFocal.SVG_SHAPES[symbol][size].replace(/{{COLOR}}/g, color);
    const img = new Image();

    BRAccentsFocal.spriteCache.set(key, sprite);
    img.onload = () => {
      const sCtx = canvas.getContext('2d')!;
      const isBigPetal = BRAccentsFocal.isSymbol(symbol, 'petal') && size === BRFocalSize.big;
      sCtx.scale(dpr, dpr);

      if (!BRAccentsFocal.isSymbol(symbol, 'rose') && !isBigPetal) {
        const blurRatio = isMobile ? _CFG.mobileBlurRatio : 1;
        const baseBlur = symbol === 'star' && size === BRFocalSize.small ? _CFG.smallStarBlur : _CFG.defaultBlur;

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

    const isVine = BRAccentsFocal.isSymbol(inst.symbol, 'vine');
    const isRose = BRAccentsFocal.isSymbol(inst.symbol, 'rose');
    const petalSym = isVine ? 'leaf' : 'petal';
    const petalSize: BRFocalSize = isRose || isVine ? inst.size : BRFocalSize.middle;
    const sprite = BRAccentsFocal.getFocalSprite(petalSym, petalSize, color);
    const preset = BR_FOCAL_SYM_CFG.petal[inst.size];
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
    const { cx: anchorX, cy: topY } = BRAccentsFocal.getAnchorPos(inst, fontScale);
    const bottomLineY = inst.y + _CFG.bottomLineOffsetY * fontScale;
    const dropDist = bottomLineY - topY;
    const isMobile = BRAccentsBase.isMobileViewport();
    const dotBlur = inst.size === BRFocalSize.small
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
    ctx.shadowBlur = (inst.size === BRFocalSize.small ? _CFG.glowBlur.small : _CFG.glowBlur.default) * (isMobile ? _CFG.mobileBlurRatio : 1);

    if (p < swellEnd) {
      const t = p / swellEnd;
      const swell = BRAccentsBase.easeOutCubic(t);
      const sparkAlpha = Math.sin(t * Math.PI * _CFG.swellArcRatio);

      if (inst.size === BRFocalSize.small) {
        BRAccentsFocal.renderTinySpark(ctx, glowDot, anchorX, topY + _CFG.puddleBaseRx, _CFG.smallSwellBase + swell * _CFG.smallSwellGrow, sparkAlpha);
      } else {
        BRAccentsBase.drawGlowDot(ctx, glowDot, anchorX, topY + _CFG.puddleBaseRx, _CFG.swellDotBase + swell * (baseRadius * _CFG.swellDotScale), sparkAlpha);
      }

      if (inst.size !== BRFocalSize.small && t > _CFG.dropSpawnThreshold) {
        const dropT = (t - _CFG.dropSpawnThreshold) / (1 - _CFG.dropSpawnThreshold);
        const r = baseRadius * BRAccentsBase.easeOutQuad(dropT);
        const stretch = 1 + dropT * _CFG.dropSwellStretch;
        BRAccentsFocal.renderHollowTear(ctx, anchorX, topY + r * stretch * _CFG.dropOffsetYFactor, r, stretch, dropT);
      }
    }
    if (p >= swellEnd && p <= fallEnd) {
      const fallT = (p - swellEnd) / (fallEnd - swellEnd);
      const gravity = inst.size === BRFocalSize.big ? Math.pow(fallT, _CFG.bigGravityPower) : fallT * fallT;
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
        ctx.lineWidth = inst.size === BRFocalSize.big ? _CFG.trailWidth.big : _CFG.trailWidth.default;
        ctx.beginPath();
        ctx.moveTo(anchorX, curY - trailLen);
        ctx.lineTo(anchorX, curY - _CFG.trailEndPadY);
        ctx.stroke();
        ctx.restore();
      }

      if (inst.size === BRFocalSize.small) {
        BRAccentsFocal.renderTinySpark(ctx, glowDot, anchorX, curY, _CFG.smallFallSize, alpha);
      } else {
        const stretchGrow = inst.size === BRFocalSize.big ? _CFG.fallStretchGrow.big : _CFG.fallStretchGrow.default;
        const stretch = _CFG.fallBaseStretch + fallT * stretchGrow;
        BRAccentsFocal.renderHollowTear(ctx, anchorX, curY, baseRadius * (1 - fallT * _CFG.fallRadiusShrink), stretch, alpha);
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
    return BRAccentsFocal._instances.length > 0;
  }

  public static reset (cfg: BREngineConfig, prerender: boolean = true): void {
    BRAccentsFocal._instances = [];

    if (prerender) {
      BRAccentsFocal.preload(cfg.accentColor);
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
    BRAccentsFocal._instances.push(BRAccentsFocal.createInstance(symbol, size, x, y, charWidth, alignRightEdge));
  }

  public static updateAndDraw (ctx: BRContext, cfg: BREngineConfig, dt: number): void {
    if (BRAccentsFocal._instances.length === 0) {
      return;
    }

    ctx.save();
    BRAccentsFocal._instances = BRAccentsFocal._instances.filter(inst => {
      if (dt > 0) {
        inst.progress = Math.min(1, inst.progress + dt / inst.duration);
      }
      BRAccentsFocal.draw(ctx, cfg, inst);
      return inst.progress < 1;
    });
    ctx.restore();
  }

  public static preload (color: string = brDict['ACCENT']): void {
    const symbols = [...BR_FOCAL_TAGS, ...BR_FOCAL_PARTICLES].filter(
        (s): s is Exclude<BRFocalSymbol, 'tear'> => s !== 'tear'
    );
    const sizes: BRFocalSize[] = [...BR_FOCAL_SIZES];

    for (const sym of symbols) {
      for (const sz of sizes) {
        BRAccentsFocal.getFocalSprite(sym, sz, color);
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
    const idx = BRAccentsFocal.instanceCounter++;
    const preset = BR_FOCAL_SYM_CFG[symbol][size];
    const tempoJitter = _CFG.tempoBase + ((idx * _CFG.tempoStepPrime) % _CFG.tempoBuckets) * _CFG.tempoStep;
    const _BCFG = CFG.BUTTERFLY_ANIM;
    const isButterfly = BRAccentsFocal.isSymbol(symbol, 'butterfly');
    const flyAngle = isButterfly ? -Math.PI * (0.2 + Math.random() * 0.6) : undefined;
    const flyDist = isButterfly ? _BCFG.flyDistMin + Math.random() * _BCFG.flyDistRange : undefined;
    const flutterAmp = isButterfly ? _BCFG.flutterAmpMin + Math.random() * _BCFG.flutterAmpRange : undefined;
    const flutterFreq = isButterfly ? _BCFG.flutterFreqMin + Math.random() * _BCFG.flutterFreqRange : undefined;
    const hasPetals = BRAccentsFocal.isFlower(symbol) || BRAccentsFocal.isSymbol(symbol, 'vine');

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
      petals: hasPetals ? BRAccentsFocal.createPetals(size) : undefined,
      flyAngle,
      flyDist,
      flutterAmp,
      flutterFreq,
      hasGrapes: size === BRFocalSize.big || (size === BRFocalSize.middle && Math.random() < CFG.VINE_ANIM.grapeChance)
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
    if (BRAccentsFocal.isSymbol(inst.symbol, 'tear')) {
      BRAccentsFocal.drawTear(ctx, cfg, inst);
      return;
    }

    const p = inst.progress;
    const fontScale = BRAccentsBase.getFontScale(ctx.font);
    const preset = BR_FOCAL_SYM_CFG[inst.symbol][inst.size];
    const { cx, cy } = BRAccentsFocal.getAnchorPos(inst, fontScale);
    const isMobileScaled = BRAccentsBase.isMobileViewport() && BRAccentsFocal.isScaled(inst.symbol);
    const sizeMult = isMobileScaled ? CFG.SPRITE.mobileScale : 1;
    const sprite = BRAccentsFocal.getFocalSprite(inst.symbol, inst.size, cfg.accentColor);
    const baseScaleX = sizeMult * inst.flipX;
    const baseScaleY = sizeMult * inst.flipY;

    switch (inst.symbol) {
      case 'star': {
        const _CFG = CFG.STAR_ANIM;
        const alpha = Math.sin(p * Math.PI);
        const twinkle = _CFG.twinkleBase + _CFG.twinkleAmp * Math.sin(p * Math.PI * _CFG.twinkleFreq + inst.swayPhase);
        const scale = (_CFG.scaleMin + _CFG.scaleGrow * BRAccentsBase.easeOutCubic(Math.min(1, p * _CFG.growSpeed))) * twinkle;
        const angle = inst.baseTilt + p * _CFG.spinSpeed * inst.spinDir;

        BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);
        break;
      }
      case 'heart': {
        const _CFG = CFG.HEART_ANIM;
        const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
        const closeT = BRAccentsBase.clamp01((p - _CFG.fadeStart) / _CFG.fadeDur);
        const fadeOut = 1 - BRAccentsBase.easeOutQuad(closeT);
        const alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
        const scale = openEase * (1 - (1 - _CFG.shrinkEndScale) * BRAccentsBase.easeOutQuad(closeT));
        const angle = inst.baseTilt * _CFG.tiltScale + Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * (preset.swayAmp ?? 0) * openEase;

        BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);

        for (const halo of _CFG.halos) {
          const ht = BRAccentsBase.clamp01((p - halo.start) / halo.dur);

          if (ht <= 0 || ht >= 1) {
            continue;
          }

          const haloScale = 1 + BRAccentsBase.easeOutQuad(ht) * halo.expand;
          const haloAlpha = Math.sin(ht * Math.PI) * halo.peak;

          BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, haloScale * baseScaleX, haloScale * baseScaleY, haloAlpha);
        }
        break;
      }
      case 'butterfly': {
        const _CFG = CFG.BUTTERFLY_ANIM;
        const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
        const departT = BRAccentsBase.clamp01((p - _CFG.departStart) / _CFG.departDur);
        const departEase = BRAccentsBase.easeOutQuad(departT);
        const flapWave = Math.abs(Math.cos(p * Math.PI * _CFG.flapFreq + inst.swayPhase));
        const flapX = _CFG.flapMinScale + (1 - _CFG.flapMinScale) * flapWave;
        const amp = (inst.flutterAmp ?? _CFG.flutterAmpMin) * fontScale;
        const freq = inst.flutterFreq ?? _CFG.flutterFreqMin;
        const flutterX = Math.sin(p * Math.PI * freq + inst.swayPhase) * amp;
        const flutterY = Math.cos(p * Math.PI * freq * 1.3 + inst.swayPhase) * amp * 0.65;
        const flyAngle = inst.flyAngle ?? -Math.PI * 0.5;
        const flyDist = (inst.flyDist ?? _CFG.flyDistMin) * fontScale * departEase;
        const drawX = cx + flutterX + Math.cos(flyAngle) * flyDist;
        const drawY = cy + flutterY + Math.sin(flyAngle) * flyDist;
        const alpha = Math.min(1, p * _CFG.fadeInSpeed) * (1 - departEase);
        const angle = inst.baseTilt * 0.5 + Math.sin(p * Math.PI * freq + inst.swayPhase) * _CFG.tiltAmp;

        BRAccentsFocal.drawSprite(ctx, sprite, drawX, drawY, angle, openEase * flapX * baseScaleX, openEase * baseScaleY, alpha);
        break;
      }
      case 'vine': {
        const _CFG = CFG.VINE_ANIM;
        const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
        const fadeOut = 1 - BRAccentsBase.easeOutQuad(BRAccentsBase.clamp01((p - _CFG.fadeStart) / _CFG.fadeDur));
        const alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
        const scale = openEase * (1 - _CFG.witherShrink * (1 - fadeOut));
        const rustle = Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase)
            + 0.4 * Math.sin(p * Math.PI * _CFG.swayFreq * 2.1 + inst.swayPhase);
        const angle = rustle * _CFG.swayAmp * openEase;

        BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);

        if (inst.hasGrapes && alpha > CFG.MIN_ALPHA) {
          const gx = cx + 3.2 * fontScale * inst.flipX;
          const gy = cy + 2.4 * fontScale;
          const r = 1.15 * fontScale * scale * sizeMult;
          const berries = [
            [-r * 1.05, 0], [r * 1.05, 0],
            [-r * 0.6, r * 1.65], [r * 0.6, r * 1.65],
            [0, r * 3.15],
          ];

          ctx.save();
          ctx.strokeStyle = cfg.accentColor;
          ctx.fillStyle = cfg.accentColor;
          ctx.lineWidth = 0.7 * fontScale;
          for (const [bx, by] of berries) {
            ctx.beginPath();
            ctx.arc(gx + bx, gy + by, r, 0, Math.PI * 2);
            ctx.globalAlpha = alpha * 0.26;
            ctx.fill();
            ctx.globalAlpha = alpha * 0.85;
            ctx.stroke();
          }
          ctx.restore();
        }

        BRAccentsFocal.drawPetal(ctx, cfg.accentColor, inst, cx, cy, sizeMult);
        break;
      }
      case 'snowflake': {
        const _CFG = CFG.STAR_ANIM;
        const alpha = Math.sin(p * Math.PI);
        const scale = _CFG.scaleMin + _CFG.scaleGrow * BRAccentsBase.easeOutCubic(Math.min(1, p * _CFG.growSpeed));
        const angle = inst.baseTilt + p * _CFG.spinSpeed * inst.spinDir;

        BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);
        break;
      }
      case 'maple': {
        const _CFG = CFG.FLOWER_ANIM;
        const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
        const fadeOut = 1 - BRAccentsBase.easeOutQuad(BRAccentsBase.clamp01((p - _CFG.fadeStart) / _CFG.fadeDur));
        const alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
        const scale = openEase * (1 - _CFG.witherShrink * (1 - fadeOut));
        const angle = inst.baseTilt + Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * (preset.swayAmp ?? 0) * openEase;

        BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);
        break;
      }
      case 'melody': {
        const _CFG = CFG.MELODY_ANIM;
        const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
        const bounceT = BRAccentsBase.clamp01(p / _CFG.bounceDur);
        const bounceY = Math.sin(bounceT * Math.PI) * _CFG.bounceLiftY * fontScale;
        const flyT = BRAccentsBase.clamp01((p - _CFG.flyStart) / _CFG.flyDur);
        const flyEase = BRAccentsBase.easeOutQuad(flyT);
        const fadeOut = 1 - flyEase;
        const alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
        const beatPulse = 1 + Math.sin(p * Math.PI * _CFG.pulseFreq) * _CFG.pulseAmp * openEase * fadeOut;
        const scale = openEase * beatPulse;
        const driftDir = inst.spinDir;
        const swayX = Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * _CFG.swayXAmp * fontScale;
        const drawX = cx + swayX + flyEase * _CFG.flyDriftX * fontScale * driftDir;
        const drawY = cy - bounceY - flyEase * _CFG.flyLiftY * fontScale;
        const angle = inst.baseTilt * 0.25 + Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * _CFG.tiltAmp * openEase;

        BRAccentsFocal.drawSprite(ctx, sprite, drawX, drawY, angle, scale * baseScaleX, scale * baseScaleY, alpha);

        for (const halo of _CFG.halos) {
          const ht = BRAccentsBase.clamp01((p - halo.start) / halo.dur);

          if (ht <= 0 || ht >= 1) {
            continue;
          }

          const haloScale = 1 + BRAccentsBase.easeOutQuad(ht) * halo.expand;
          const haloAlpha = Math.sin(ht * Math.PI) * halo.peak * fadeOut;

          BRAccentsFocal.drawSprite(ctx, sprite, drawX, drawY, angle, haloScale * baseScaleX, haloScale * baseScaleY, haloAlpha);
        }
        break;
      }
      default: {
        const _CFG = CFG.FLOWER_ANIM;
        const openEase = BRAccentsBase.easeOutCubic(BRAccentsBase.clamp01(p / _CFG.openEnd));
        const fadeOut = 1 - BRAccentsBase.easeOutQuad(BRAccentsBase.clamp01((p - _CFG.fadeStart) / _CFG.fadeDur));
        const tiltBase = BRAccentsFocal.isSymbol(inst.symbol, 'rose') && inst.size === BRFocalSize.big ? inst.baseTilt * _CFG.bigRoseTiltScale : inst.baseTilt;
        const alpha = Math.min(1, p * _CFG.fadeInSpeed) * fadeOut;
        const scale = openEase * (1 - _CFG.witherShrink * (1 - fadeOut));
        const angle = tiltBase + Math.sin(p * Math.PI * _CFG.swayFreq + inst.swayPhase) * (preset.swayAmp ?? 0) * openEase * openEase;

        BRAccentsFocal.drawSprite(ctx, sprite, cx, cy, angle, scale * baseScaleX, scale * baseScaleY, alpha);
        BRAccentsFocal.drawPetal(ctx, cfg.accentColor, inst, cx, cy, sizeMult);
        break;
      }
    }
  }
}
