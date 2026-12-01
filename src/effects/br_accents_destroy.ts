import { BRContext, BRCtxMetrics, BRDestroyMode, BREngineConfig, BRRGB } from '../types.ts';
import {
  BRAccentsBase,
  BRDestroyState,
  BRFlowParticle,
  BRMaskParticle,
  BRRenderSegment,
  BRTextSprite,
  BRWindGustParticle,
} from './br_accents_base.ts';
import { BRAccentsMask } from './br_accents_mask.ts';
import { BRUtils } from '../br_utils.ts';
import { brDict } from '../br_dictionary.ts';

const CFG = {
  MIN_ALPHA: 0.005,
  PIVOT_Y_OFFSET: 8,
  ARCHIVE_FADE_THRESHOLD: 0.99,
  ARCHIVE_FADE_POWER: 2,

  GHOST: {
    alpha: 0.5,
    outlineWidth: 1.2,
    blur: 1,
    innerBlurRatio: 0.6,
    miterLimit: 2,
  },

  SCATTER: {
    waves: 3,
    minTextWidth: 40,
    desktop: { density: 0.55, maxCount: 210, minCount: 75 },
    mobile: { density: 0.34, maxCount: 120, minCount: 45 },
    startXPad: 50,
    startXRange: 120,
    endXBase: -60,
    endXRange: 140,
    baseYOffsetRatio: 0.35,
    baseYSpreadRatio: 1.15,
    sizeMin: 0.35,
    sizeRange: 0.9,
    waveAmpMin: 3,
    waveAmpRange: 7,
    waveFreqMin: 1.5,
    waveFreqRange: 2,
    waveDelayStep: 0.13,
    delayJitter: 0.15,
    speedMin: 0.85,
    speedRange: 0.35,
    alphaMin: 0.38,
    alphaRange: 0.45,
    gustTravelWindow: 0.65,
    gustEasePower: 2.2,
    gustRadiusXRatio: 2.2,
    gustRadiusYRatio: 0.75,
    charStartSpread: 0.42,
    charStartOffset: 0.08,
    charFadeDur: 0.48,
  },

  CRUMBLE: {
    charSeedMult: 19.37,
    textFadeStart: 0.15,
    textSpread: 0.65,
    textFadeDur: 0.48,
    grainDelayMult: 0.5,
    sparkleThreshold: 0.18,
    sparklePower: 2.0,
    sizeBase: 0.85,
    sizeBoost: 0.65,
  },

  WASH: {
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
    passLeadRatio: 0.4,
    passSpanRatio: 1.4,
    backCrestRatio: 0.3,
    crestFadeRatio: 0.65,
    crestLiftY: 7,
    crestScaleBoost: 0.16,
    crestGlowBlur: 16,
  },

  ERASE: {
    minBrushSize: 12,
    minBrushRadius: 8,
    brushRadiusRatio: 0.65,
    minStepX: 5,
    passSpacingRatio: 0.45,
    minPasses: 6,
    endPad: 0.9,
    topYRatio: -0.85,
    botYRatio: 0.18,
    diagShiftRatio: 0.48,
    jitterYRatio: 0.16,
    jitterFreq1: 2.7,
    jitterFreq2: 3.9,
    stampStepRatio: 0.2,
    minStamps: 3,
    cleanStart: 0.85,
    fadeOutStart: 0.88,
    brushCoreAlpha: 0.72,
    brushMidStop: 0.5,
    brushMidAlpha: 0.42,
  },

  SHATTER: {
    rimMaxProgress: 0.9,
    lineRevealEnd: 0.75,
    lineBaseWidth: 0.8,
    lineGrowWidth: 3.2,
    rimLineBaseWidth: 1.6,
    rimLineGrowWidth: 3.8,
    rimLineAlpha: 0.85,
    rimFadeStart: 0.65,
    edgeDelayMult: 0.6,
    holeDelayMult: 0.65,
    holeFadeDur: 0.58,
    minHoleRadius: 0.8,
    maxHoleRadius: 7.5,
    rimGlowWidth: 2.2,
    rimFillAlpha: 0.9,
    rimFillFadeRatio: 0.6,
    cleanStart: 0.82,
    sparkDotBlur: 9,
    sparkDur: 0.42,
    sparkMaxAlpha: 0.85,
    sparkShrinkRatio: 0.35,
  },

  BURN: {
    sampleStep: 3,
    burnFrontSpread: 0.65,
    burnDelayJitter: 0.1,
    glowFeather: 22,
    burnFeather: 16,
    glowMaxAlpha: 0.95,
    cleanStart: 0.88,
    emberDotBlur: 6,
    emberChance: 0.45,
    emberSizeMult: 0.75,
    ashDriftMin: 5,
    ashDriftRange: 18,
    ashRiseMin: 22,
    ashRiseRange: 34,
    ashSizeMin: 0.45,
    ashSizeRange: 0.45,
    ashLifeMin: 0.45,
    ashLifeRange: 0.3,
    ashSpinSpeed: 3.5,
    ashWobbleFreq: 7,
    ashWobbleAmp: 3,
    ashMaxAlpha: 0.92,
    ashPlateAlphaRatio: 0.7,
    ashPlateHalfW: 0.8,
    ashPlateHalfH: 0.4,
  },
} as const;

export class BRAccentsDestroy {
  private static eraserBrushCache: Map<number, HTMLCanvasElement> = new Map();

  private static beginOffscreenLayer (
      targetCtx: BRContext,
      targetCanvas: HTMLCanvasElement,
      sprite: BRTextSprite,
      compositeOp: GlobalCompositeOperation
  ): void {
    const dpr = brDict['DPR'];

    targetCtx.save();
    targetCtx.setTransform(1, 0, 0, 1, 0, 0);
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);

    targetCtx.globalCompositeOperation = 'source-over';
    targetCtx.globalAlpha = 1;
    targetCtx.drawImage(sprite.canvas, 0, 0);

    targetCtx.scale(dpr, dpr);
    targetCtx.translate(sprite.padX, sprite.baselineY);
    targetCtx.globalCompositeOperation = compositeOp;
  }

  private static blitLayer (
      ctx: BRContext,
      sourceCanvas: HTMLCanvasElement,
      sprite: BRTextSprite,
      startX: number,
      y: number,
      alpha: number
  ): void {
    if (alpha <= CFG.MIN_ALPHA) {
      return;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(
        sourceCanvas,
        startX - sprite.padX,
        y - sprite.baselineY,
        sprite.width,
        sprite.height
    );
    ctx.restore();
  }

  private static applyFinalClean (
      wctx: BRContext,
      sprite: BRTextSprite,
      p: number,
      cleanStart: number
  ): void {
    if (p <= cleanStart) {
      return;
    }

    wctx.globalAlpha = BRAccentsBase.clamp01((p - cleanStart) / (1 - cleanStart));
    wctx.fillStyle = '#000';
    wctx.fillRect(-sprite.padX, -sprite.baselineY, sprite.width, sprite.height);
  }

  private static createGhostSprite (
      ctx: BRContext,
      cfg: BREngineConfig,
      metrix: BRCtxMetrics,
      text: string,
      fontScale: number
  ): BRTextSprite {
    const _CFG = CFG.GHOST;
    const base = BRAccentsBase.createTextSprite(ctx, cfg, metrix, text, 0);
    const octx = base.canvas.getContext(brDict['CONTEXT']);

    if (!octx) {
      return base;
    }

    const dpr = brDict['DPR'];
    const blurPx = _CFG.blur * fontScale * dpr;

    octx.save();
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, base.canvas.width, base.canvas.height);

    octx.scale(dpr, dpr);
    octx.translate(base.padX, base.baselineY);
    octx.font = metrix.font;
    octx.letterSpacing = metrix.letterSpacing;
    octx.lineJoin = 'round';
    octx.lineCap = 'round';
    octx.miterLimit = _CFG.miterLimit;

    octx.globalCompositeOperation = 'source-over';
    octx.filter = `blur(${ blurPx }px)`;
    octx.lineWidth = _CFG.outlineWidth * fontScale;
    octx.strokeStyle = cfg.fadeColor;
    octx.strokeText(text, 0, 0);

    octx.globalCompositeOperation = 'destination-out';
    octx.filter = `blur(${ blurPx * _CFG.innerBlurRatio }px)`;
    octx.fillStyle = '#000';
    octx.fillText(text, 0, 0);

    octx.filter = 'none';
    octx.restore();

    return base;
  }

  private static getBlurredEraserBrush (radiusPx: number): HTMLCanvasElement {
    const _CFG = CFG.ERASE;
    const size = Math.max(_CFG.minBrushSize, Math.ceil(radiusPx * 2));
    const cached = this.eraserBrushCache.get(size);

    if (cached) {
      return cached;
    }

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const bctx = canvas.getContext(brDict['CONTEXT']);

    if (bctx) {
      const c = size * 0.5;
      const grad = bctx.createRadialGradient(c, c, 0, c, c, c);
      grad.addColorStop(0, `rgba(0, 0, 0, ${ _CFG.brushCoreAlpha })`);
      grad.addColorStop(_CFG.brushMidStop, `rgba(0, 0, 0, ${ _CFG.brushMidAlpha })`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, size, size);
    }

    this.eraserBrushCache.set(size, canvas);

    return canvas;
  }

  private static createReverseWindGusts (metrix: BRCtxMetrics, fullWidth: number): BRWindGustParticle[] {
    const _CFG = CFG.SCATTER;
    const textWidth = Math.max(_CFG.minTextWidth, Math.ceil(fullWidth));
    const fontSize = BRUtils.extractFontSize(metrix.font);
    const fontScale = BRAccentsBase.getFontScale(metrix.font);
    const budget = BRAccentsBase.isMobileViewport() ? _CFG.mobile : _CFG.desktop;
    const count = Math.min(budget.maxCount, Math.max(budget.minCount, Math.round(textWidth * budget.density)));
    const gusts: BRWindGustParticle[] = [];

    for (let i = 0; i < count; i++) {
      const waveIndex = i % _CFG.waves;
      gusts.push({
        startX: textWidth + (_CFG.startXPad + Math.random() * _CFG.startXRange) * fontScale,
        endX: (_CFG.endXBase - Math.random() * _CFG.endXRange) * fontScale,
        baseY: -fontSize * _CFG.baseYOffsetRatio + (Math.random() - 0.5) * (fontSize * _CFG.baseYSpreadRatio),
        size: (_CFG.sizeMin + Math.random() * _CFG.sizeRange) * fontScale,
        waveAmp: (_CFG.waveAmpMin + Math.random() * _CFG.waveAmpRange) * fontScale,
        waveFreq: (_CFG.waveFreqMin + Math.random() * _CFG.waveFreqRange) * Math.PI,
        phase: Math.random() * Math.PI * 2,
        delayRatio: waveIndex * _CFG.waveDelayStep + Math.random() * _CFG.delayJitter,
        speedMulti: _CFG.speedMin + Math.random() * _CFG.speedRange,
        alphaMax: _CFG.alphaMin + Math.random() * _CFG.alphaRange,
      });
    }

    return gusts;
  }

  private static createBurnList (
      ctx: BRContext,
      metrix: BRCtxMetrics,
      text: string,
      fontScale: number
  ): BRFlowParticle[] {
    if (text.trim().length === 0) {
      return [];
    }

    const _CFG = CFG.BURN;
    const step = BRAccentsBase.isMobileViewport() ? _CFG.sampleStep + 1 : _CFG.sampleStep;
    const { points } = BRAccentsBase.sampleTextPoints(ctx, metrix, text, step);
    const list: BRFlowParticle[] = [];

    for (const pt of points) {
      list.push({
        x: pt.x,
        y: pt.y,
        vx: -(_CFG.ashDriftMin + Math.random() * _CFG.ashDriftRange) * fontScale,
        vy: -(_CFG.ashRiseMin + Math.random() * _CFG.ashRiseRange) * fontScale,
        size: (_CFG.ashSizeMin + Math.random() * _CFG.ashSizeRange) * fontScale,
        waveAmp: _CFG.ashWobbleAmp * fontScale,
        waveFreq: _CFG.ashWobbleFreq,
        phase: Math.random() * Math.PI * 2,
        delayRatio: (1 - pt.xNorm) * _CFG.burnFrontSpread + Math.random() * _CFG.burnDelayJitter,
        lifeWindow: _CFG.ashLifeMin + Math.random() * _CFG.ashLifeRange,
        alphaMax: Math.random() > _CFG.emberChance ? _CFG.ashMaxAlpha : -_CFG.ashMaxAlpha,
      });
    }

    return list;
  }

  private static drawScatter (
      ctx: BRContext,
      cfg: BREngineConfig,
      st: BRDestroyState,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      p: number
  ): void {
    const _CFG = CFG.SCATTER;
    const chars = st.chars;
    const total = Math.max(1, chars.length);
    let cursorX = startX;

    for (let idx = 0; idx < chars.length; idx++) {
      const ch = chars[idx];
      const charWidth = st.charWidths[idx] ?? ctx.measureText(ch).width;
      const revNorm = total > 1 ? (total - 1 - idx) / (total - 1) : 0;
      const startThreshold = revNorm * _CFG.charStartSpread + _CFG.charStartOffset;
      const t = BRAccentsBase.clamp01((p - startThreshold) / _CFG.charFadeDur);
      const remain = 1 - BRAccentsBase.easeOutCubic(t);

      if (remain > CFG.MIN_ALPHA) {
        BRAccentsBase.drawStyledText(ctx, cfg, ch, {
          x: cursorX,
          y,
          rgb,
          alpha: baseOpacity * remain,
        });
      }
      cursorX += charWidth;
    }

    BRAccentsBase.drawWindGusts(ctx, cfg, st.gusts, startX, y, baseOpacity, p, {
      travelWindow: _CFG.gustTravelWindow,
      easePower: _CFG.gustEasePower,
      radiusXRatio: _CFG.gustRadiusXRatio,
      radiusYRatio: _CFG.gustRadiusYRatio,
    });
  }

  private static drawCrumble (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      st: BRDestroyState,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      p: number
  ): void {
    const _CFG = CFG.CRUMBLE;
    const grains = st.grains;

    if (!grains || grains.length === 0) {
      BRAccentsBase.fallbackText(ctx, cfg, segment.text, startX, y, rgb, baseOpacity * (1 - p));
      return;
    }

    const chars = st.chars;
    let cursorX = startX;

    for (let c = 0; c < chars.length; c++) {
      const ch = chars[c];
      const chW = st.charWidths[c] ?? ctx.measureText(ch).width;
      const jitterSeed = Math.abs(Math.sin((c + 1) * _CFG.charSeedMult));
      const charStart = _CFG.textFadeStart + jitterSeed * _CFG.textSpread;
      const charFade = BRAccentsBase.clamp01((p - charStart) / _CFG.textFadeDur);
      const remain = 1 - BRAccentsBase.easeOutQuad(charFade);

      if (remain > CFG.MIN_ALPHA) {
        BRAccentsBase.drawStyledText(ctx, cfg, ch, {
          x: cursorX,
          y,
          rgb,
          alpha: baseOpacity * remain,
        });
      }
      cursorX += chW;
    }

    const envelope = Math.sin(p * Math.PI);

    if (envelope <= CFG.MIN_ALPHA) {
      return;
    }

    const dot = BRAccentsBase.getGlowDot(cfg.accentColor);

    ctx.save();

    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];

      if (p < g.delayRatio * _CFG.grainDelayMult) {
        continue;
      }

      const rawWave = Math.sin(p * g.pulseSpeed + g.phase);

      if (rawWave <= _CFG.sparkleThreshold) {
        continue;
      }

      const sparkle = Math.pow(
          (rawWave - _CFG.sparkleThreshold) / (1 - _CFG.sparkleThreshold),
          _CFG.sparklePower
      );
      const size = g.size * st.fontScale * (_CFG.sizeBase + sparkle * _CFG.sizeBoost);

      BRAccentsBase.drawGlowDot(
          ctx,
          dot,
          startX + g.targetX,
          y + g.targetY,
          size,
          baseOpacity * sparkle * envelope
      );
    }

    ctx.restore();
  }

  private static drawWash (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      st: BRDestroyState,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number,
      p: number
  ): void {
    BRAccentsBase.drawRippleWave(ctx, cfg, segment, st.chars, st.fullWidth, startX, y, rgb, baseOpacity, p, {
      ...CFG.WASH,
      epicentreX: st.fullWidth,
      reverse: true,
    });
  }

  private static drawErase (
      ctx: BRContext,
      segment: BRRenderSegment,
      st: BRDestroyState,
      startX: number,
      y: number,
      baseOpacity: number,
      p: number
  ): void {
    const _CFG = CFG.ERASE;
    const sprite = segment.sprite;
    const wctx = st.workCtx;
    const brush = st.eraseBrush;

    if (!sprite || !wctx || !brush) {
      return;
    }

    const brushR = Math.max(_CFG.minBrushRadius * st.fontScale, st.fontSize * _CFG.brushRadiusRatio);
    const stepX = Math.max(_CFG.minStepX * st.fontScale, brushR * _CFG.passSpacingRatio);
    const passes = Math.max(_CFG.minPasses, Math.ceil((st.fullWidth + brushR * 2) / stepX));
    const sweepP = BRAccentsBase.clamp01(p / _CFG.endPad);
    const exactPass = sweepP * passes;
    const activePass = Math.min(passes - 1, Math.floor(exactPass));
    const passFrac = exactPass - activePass;
    this.beginOffscreenLayer(wctx, st.workCanvas, sprite, 'destination-out');
    const topY = st.fontSize * _CFG.topYRatio;
    const botY = st.fontSize * _CFG.botYRatio;
    const diagShift = st.fontSize * _CFG.diagShiftRatio;
    const jitterAmp = st.fontSize * _CFG.jitterYRatio;
    const brushDiam = brushR * 2;
    const stampStroke = (passIdx: number, tMax: number) => {
      const baseX = st.fullWidth + brushR * 0.5 - passIdx * stepX;
      const down = passIdx % 2 === 0;
      const jitter1 = Math.sin(passIdx * _CFG.jitterFreq1) * jitterAmp;
      const jitter2 = Math.cos(passIdx * _CFG.jitterFreq2) * jitterAmp;
      const x1 = down ? baseX + diagShift * 0.5 : baseX - diagShift * 0.5;
      const y1 = (down ? topY : botY) + jitter1;
      const x2 = down ? baseX - diagShift * 0.5 : baseX + diagShift * 0.5;
      const y2 = (down ? botY : topY) + jitter2;
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const stamps = Math.max(_CFG.minStamps, Math.ceil(dist / (brushR * _CFG.stampStepRatio)));
      const maxStep = Math.ceil(stamps * tMax);

      for (let s = 0; s <= maxStep; s++) {
        const t = s / stamps;
        const bx = x1 + (x2 - x1) * t;
        const by = y1 + (y2 - y1) * t;
        wctx.drawImage(brush, bx - brushR, by - brushR, brushDiam, brushDiam);
      }
    };

    for (let i = 0; i < activePass; i++) {
      stampStroke(i, 1);
    }

    if (sweepP < 1) {
      stampStroke(activePass, passFrac);
    }

    this.applyFinalClean(wctx, sprite, p, _CFG.cleanStart);
    wctx.restore();

    const tailFade = 1 - BRAccentsBase.clamp01((p - _CFG.fadeOutStart) / (1 - _CFG.fadeOutStart));

    this.blitLayer(ctx, st.workCanvas, sprite, startX, y, baseOpacity * tailFade);
  }

  private static drawConstellationGeometry (
      targetCtx: BRContext,
      grains: BRMaskParticle[],
      links: Array<[number, number]>,
      fontScale: number,
      p: number,
      options: {
        lineWidthBase: number;
        lineWidthGrow: number;
        lineAlpha: number;
        radiusExtra: number;
        fillAlphaFn: (holeT: number) => number;
      }
  ): void {
    const _CFG = CFG.SHATTER;
    const lineP = BRAccentsBase.clamp01(p / _CFG.lineRevealEnd);

    if (lineP > 0 && links.length > 0 && options.lineAlpha > CFG.MIN_ALPHA) {
      targetCtx.lineCap = 'round';
      targetCtx.lineWidth = (options.lineWidthBase + lineP * options.lineWidthGrow) * fontScale;
      targetCtx.globalAlpha = options.lineAlpha;
      targetCtx.beginPath();

      for (let k = 0; k < links.length; k++) {
        const [i, j] = links[k];
        const a = grains[i];
        const b = grains[j];

        if (p < Math.min(a.delayRatio, b.delayRatio) * _CFG.edgeDelayMult) {
          continue;
        }

        targetCtx.moveTo(a.targetX, a.targetY);
        targetCtx.lineTo(b.targetX, b.targetY);
      }

      targetCtx.stroke();
    }

    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];
      const holeT = BRAccentsBase.clamp01((p - g.delayRatio * _CFG.holeDelayMult) / _CFG.holeFadeDur);

      if (holeT <= 0) {
        continue;
      }

      const ease = BRAccentsBase.easeOutQuad(holeT);
      const radius = (_CFG.minHoleRadius + ease * _CFG.maxHoleRadius + options.radiusExtra) * fontScale;

      targetCtx.globalAlpha = options.fillAlphaFn(holeT);
      targetCtx.beginPath();
      targetCtx.arc(g.targetX, g.targetY, radius, 0, Math.PI * 2);
      targetCtx.fill();
    }
  }

  private static drawShatter (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      st: BRDestroyState,
      startX: number,
      y: number,
      _rgb: BRRGB,
      baseOpacity: number,
      p: number
  ): void {
    const _CFG = CFG.SHATTER;
    const sprite = segment.sprite;
    const wctx = st.workCtx;
    const dctx = st.detailCtx;
    const grains = st.grains;
    const links = st.constellationLinks ?? [];

    if (!sprite || !wctx) {
      return;
    }

    if (dctx && grains && grains.length > 0 && p < _CFG.rimMaxProgress) {
      this.beginOffscreenLayer(dctx, st.detailCanvas, sprite, 'source-in');
      dctx.strokeStyle = cfg.accentColor;
      dctx.fillStyle = cfg.accentColor;

      const rimFade = 1 - BRAccentsBase.clamp01((p - _CFG.rimFadeStart) / (_CFG.rimMaxProgress - _CFG.rimFadeStart));

      this.drawConstellationGeometry(dctx, grains, links, st.fontScale, p, {
        lineWidthBase: _CFG.rimLineBaseWidth,
        lineWidthGrow: _CFG.rimLineGrowWidth,
        lineAlpha: _CFG.rimLineAlpha * rimFade,
        radiusExtra: _CFG.rimGlowWidth,
        fillAlphaFn: holeT => (1 - holeT * _CFG.rimFillFadeRatio) * _CFG.rimFillAlpha,
      });
      dctx.restore();
      this.blitLayer(ctx, st.detailCanvas, sprite, startX, y, baseOpacity);
    }

    this.beginOffscreenLayer(wctx, st.workCanvas, sprite, 'destination-out');
    wctx.strokeStyle = '#000';
    wctx.fillStyle = '#000';

    if (grains && grains.length > 0) {
      this.drawConstellationGeometry(wctx, grains, links, st.fontScale, p, {
        lineWidthBase: _CFG.lineBaseWidth,
        lineWidthGrow: _CFG.lineGrowWidth,
        lineAlpha: 1,
        radiusExtra: 0,
        fillAlphaFn: () => 1,
      });
    }

    this.applyFinalClean(wctx, sprite, p, _CFG.cleanStart);
    wctx.restore();
    this.blitLayer(ctx, st.workCanvas, sprite, startX, y, baseOpacity);

    if (!grains || grains.length === 0) {
      return;
    }

    const dot = BRAccentsBase.getGlowDot(cfg.accentColor, _CFG.sparkDotBlur);

    ctx.save();

    for (let i = 0; i < grains.length; i++) {
      const g = grains[i];
      const sparkT = (p - g.delayRatio * _CFG.holeDelayMult) / _CFG.sparkDur;

      if (sparkT <= 0 || sparkT >= 1) {
        continue;
      }

      const alpha = Math.sin(sparkT * Math.PI) * _CFG.sparkMaxAlpha * baseOpacity;

      if (alpha > CFG.MIN_ALPHA) {
        BRAccentsBase.drawGlowDot(
            ctx,
            dot,
            startX + g.targetX,
            y + g.targetY,
            g.size * st.fontScale * (1 - sparkT * _CFG.sparkShrinkRatio),
            alpha
        );
      }
    }

    ctx.restore();
  }

  private static drawBurn (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      st: BRDestroyState,
      startX: number,
      y: number,
      baseOpacity: number,
      p: number
  ): void {
    const _CFG = CFG.BURN;
    const sprite = segment.sprite;
    const wctx = st.workCtx;
    const dctx = st.detailCtx;

    if (!sprite || !wctx) {
      return;
    }

    if (dctx && st.detailCanvas.width > 0 && !st.isBurnBaked) {
      dctx.drawImage(sprite.canvas, 0, 0);
      dctx.globalCompositeOperation = 'source-in';
      dctx.fillStyle = cfg.accentColor;
      dctx.fillRect(0, 0, st.detailCanvas.width, st.detailCanvas.height);
      dctx.globalCompositeOperation = 'source-over';
      st.isBurnBaked = true;
    }

    const ease = BRAccentsBase.easeOutQuad(p);
    const burnFrontX = st.fullWidth * (1 - ease);
    const glowFeather = _CFG.glowFeather * st.fontScale;
    const burnFeather = _CFG.burnFeather * st.fontScale;

    this.beginOffscreenLayer(wctx, st.workCanvas, sprite, 'destination-out');

    const eraseGrad = wctx.createLinearGradient(burnFrontX - burnFeather, 0, burnFrontX + burnFeather * 0.5, 0);
    eraseGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    eraseGrad.addColorStop(1, 'rgba(0, 0, 0, 1)');

    wctx.fillStyle = eraseGrad;
    wctx.fillRect(-sprite.padX, -sprite.baselineY, sprite.width, sprite.height);

    this.applyFinalClean(wctx, sprite, p, _CFG.cleanStart);
    wctx.restore();
    this.blitLayer(ctx, st.workCanvas, sprite, startX, y, baseOpacity);

    if (dctx && p < _CFG.cleanStart) {
      const glowAlpha = Math.sin(p * Math.PI) * baseOpacity * _CFG.glowMaxAlpha;
      const clipLeft = Math.max(0, sprite.padX + burnFrontX - glowFeather);
      const clipRight = Math.min(sprite.width, sprite.padX + burnFrontX + glowFeather * 0.6);
      const clipW = clipRight - clipLeft;

      if (glowAlpha > CFG.MIN_ALPHA && clipW > 1) {
        const dpr = brDict['DPR'];
        ctx.save();
        ctx.globalAlpha = glowAlpha;
        ctx.drawImage(
            st.detailCanvas,
            Math.round(clipLeft * dpr),
            0,
            Math.round(clipW * dpr),
            st.detailCanvas.height,
            startX - sprite.padX + clipLeft,
            y - sprite.baselineY,
            clipW,
            sprite.height
        );
        ctx.restore();
      }
    }

    if (st.ashList.length === 0) {
      return;
    }

    const emberDot = BRAccentsBase.getGlowDot(cfg.accentColor, _CFG.emberDotBlur);

    ctx.save();
    ctx.fillStyle = cfg.fadeColor;

    for (let i = 0; i < st.ashList.length; i++) {
      const pt = st.ashList[i];
      const lt = (p - pt.delayRatio) / pt.lifeWindow;

      if (lt <= 0 || lt >= 1) {
        continue;
      }

      const easeUp = BRAccentsBase.easeOutQuad(lt);
      const wobble = Math.sin(lt * pt.waveFreq + pt.phase) * pt.waveAmp;
      const px = startX + pt.x + pt.vx * easeUp + wobble;
      const py = y + pt.y + pt.vy * easeUp;
      const alpha = Math.sin(lt * Math.PI) * Math.abs(pt.alphaMax) * baseOpacity;

      if (alpha <= CFG.MIN_ALPHA) {
        continue;
      }

      if (pt.alphaMax > 0) {
        BRAccentsBase.drawGlowDot(ctx, emberDot, px, py, pt.size * _CFG.emberSizeMult, alpha);
      } else {
        const angle = pt.phase + _CFG.ashSpinSpeed * lt;

        ctx.translate(px, py);
        ctx.rotate(angle);
        ctx.globalAlpha = alpha * _CFG.ashPlateAlphaRatio;
        ctx.fillRect(
            -pt.size * _CFG.ashPlateHalfW,
            -pt.size * _CFG.ashPlateHalfH,
            pt.size * _CFG.ashPlateHalfW * 2,
            pt.size * _CFG.ashPlateHalfH * 2
        );
        ctx.rotate(-angle);
        ctx.translate(-px, -py);
      }
    }

    ctx.restore();
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================
  public static createState (
      ctx: BRContext,
      cfg: BREngineConfig,
      metrix: BRCtxMetrics,
      mode: BRDestroyMode,
      text: string
  ): BRDestroyState {
    ctx.font = metrix.font;
    ctx.letterSpacing = metrix.letterSpacing;

    const chars = Array.from(text);
    const fullWidth = ctx.measureText(text).width;
    const charWidths = chars.map(ch => ctx.measureText(ch).width);
    const fontSize = BRUtils.extractFontSize(metrix.font);
    const fontScale = BRAccentsBase.getFontScale(metrix.font);
    const outlineSprite = this.createGhostSprite(ctx, cfg, metrix, text, fontScale);
    const needsWork = mode === 'erase' || mode === 'shatter' || mode === 'burn';
    const workCanvas = document.createElement('canvas');
    const needsDetail = mode === 'shatter' || mode === 'burn';
    const detailCanvas = document.createElement('canvas');

    workCanvas.width = needsWork ? outlineSprite.canvas.width : 0;
    workCanvas.height = needsWork ? outlineSprite.canvas.height : 0;
    detailCanvas.width = needsDetail ? outlineSprite.canvas.width : 0;
    detailCanvas.height = needsDetail ? outlineSprite.canvas.height : 0;

    let grains: BRMaskParticle[] | undefined;
    let constellationLinks: Array<[number, number]> | undefined;

    if (mode === 'crumble') {
      grains = BRAccentsMask.sampleTextMask(ctx, metrix, text, 'glitter');
    } else if (mode === 'shatter') {
      grains = BRAccentsMask.sampleTextMask(ctx, metrix, text, 'constellation');
      constellationLinks = BRAccentsMask.buildConstellationLinks(grains);
    }

    const brushRadius = Math.max(CFG.ERASE.minBrushRadius * fontScale, fontSize * CFG.ERASE.brushRadiusRatio);
    const eraseBrush = mode === 'erase' ? this.getBlurredEraserBrush(brushRadius) : undefined;

    return {
      mode,
      font: metrix.font,
      letterSpacing: metrix.letterSpacing,
      fullWidth,
      chars,
      charWidths,
      fontSize,
      fontScale,
      outlineSprite,
      workCanvas,
      workCtx: needsWork ? workCanvas.getContext(brDict['CONTEXT']) : null,
      detailCanvas,
      detailCtx: needsDetail ? detailCanvas.getContext(brDict['CONTEXT']) : null,
      gusts: mode === 'scatter' ? this.createReverseWindGusts(metrix, fullWidth) : [],
      grains,
      constellationLinks,
      eraseBrush,
      ashList: mode === 'burn' ? this.createBurnList(ctx, metrix, text, fontScale) : [],
    };
  }

  public static disposeState (st?: BRDestroyState): void {
    if (!st) {
      return;
    }

    BRAccentsBase.disposeTextSprite(st.outlineSprite);
    st.workCanvas.width = 0;
    st.workCanvas.height = 0;
    st.detailCanvas.width = 0;
    st.detailCanvas.height = 0;
  }

  public static drawSegment (
      ctx: BRContext,
      cfg: BREngineConfig,
      segment: BRRenderSegment,
      startX: number,
      y: number,
      rgb: BRRGB,
      baseOpacity: number
  ): number {
    const st = segment.destroyState as BRDestroyState | undefined;
    const width = segment.totalWidth ?? ctx.measureText(segment.text).width;
    const fadeFactor = BRAccentsBase.clamp01(segment.fadeFactor ?? 1);
    const p = BRAccentsBase.clamp01(segment.progress);

    segment.totalWidth = width;

    if (st && fadeFactor > CFG.MIN_ALPHA) {
      const ghostAlpha = BRAccentsBase.easeOutQuad(p) * fadeFactor * CFG.GHOST.alpha;
      this.blitLayer(ctx, st.outlineSprite.canvas, st.outlineSprite, startX, y, ghostAlpha);
    }

    if (fadeFactor < CFG.ARCHIVE_FADE_THRESHOLD) {
      const archiveT = Math.pow(1 - fadeFactor, CFG.ARCHIVE_FADE_POWER);
      BRAccentsBase.fallbackText(ctx, cfg, segment.text, startX, y, rgb, baseOpacity * archiveT);
    }

    if (p >= 1 || fadeFactor <= CFG.MIN_ALPHA) {
      return width;
    }

    const layerOpacity = baseOpacity * fadeFactor;

    if (!st) {
      return BRAccentsBase.fallbackText(ctx, cfg, segment.text, startX, y, rgb, layerOpacity * (1 - p));
    }

    switch (st.mode) {
      case 'scatter':
        this.drawScatter(ctx, cfg, st, startX, y, rgb, layerOpacity, p);
        break;
      case 'crumble':
        this.drawCrumble(ctx, cfg, segment, st, startX, y, rgb, layerOpacity, p);
        break;
      case 'wash':
        this.drawWash(ctx, cfg, segment, st, startX, y, rgb, layerOpacity, p);
        break;
      case 'erase':
        this.drawErase(ctx, segment, st, startX, y, layerOpacity, p);
        break;
      case 'shatter':
        this.drawShatter(ctx, cfg, segment, st, startX, y, rgb, layerOpacity, p);
        break;
      case 'burn':
        this.drawBurn(ctx, cfg, segment, st, startX, y, layerOpacity, p);
        break;
    }

    return width;
  }
}
