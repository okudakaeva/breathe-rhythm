import { BRContext, BRCtxMetrics, BREffectType, BREngineConfig, BRFocalSize, BRFocalSymbol, BRRGB } from './types.ts';
import { BREffects, BRRenderSegment } from './effects/br_effects.ts';
import { brDict } from './br_dictionary.ts';
import { BRUtils } from './br_utils';

export interface RenderLine {
  text: string;
  rendered: string;
  segments: BRRenderSegment[];
  isTyping: boolean;
  fadeFactor: number;
}

export class BRRenderer {
  private readonly ctx: BRContext;
  private readonly canvas: HTMLCanvasElement;
  private readonly engineConfig: BREngineConfig;
  private readonly wordFinishedTest: RegExp;
  private readonly textRgb: BRRGB;
  private readonly fadeRgb: BRRGB;

  private readonly lines: RenderLine[] = [];
  private metrics: BRCtxMetrics = { font: '', letterSpacing: '', paddingX: 0, lineHeight: 0, initialY: 0 };

  private activeLineIdx: number = 0;
  private currentScrollY: number = 0;
  private isFinished: boolean = false;
  private isRunning: boolean = false;
  private dpr: number = brDict['DPR'];
  private lastDrawTime: number = performance.now();

  constructor (initializer: {
    canvas: HTMLCanvasElement;
    lines: RenderLine[];
    engineConfig: BREngineConfig;
    wordFinishedTest: RegExp;
  }) {
    this.canvas = initializer.canvas;
    this.ctx = initializer.canvas.getContext(brDict['CONTEXT'])!;
    this.lines = initializer.lines;
    this.engineConfig = initializer.engineConfig;
    this.wordFinishedTest = initializer.wordFinishedTest;
    this.textRgb = BRUtils.parseColorRgb(initializer.engineConfig.textColor);
    this.fadeRgb = BRUtils.parseColorRgb(initializer.engineConfig.fadeColor);

    this.reset();
    this.updateResponsiveMetrics();
  }

  private get logicalWidth (): number {
    return this.canvas.width / this.dpr;
  }

  private get logicalHeight (): number {
    return this.canvas.height / this.dpr;
  }

  private getTargetScrollY (): number {
    const scrollIndex = Math.min(this.activeLineIdx, Math.max(0, this.lines.length - 1));
    const bottomReserve = this.engineConfig.paddingBottom + this.metrics.lineHeight * 0.5;
    const availableHeight = this.logicalHeight - this.metrics.initialY - bottomReserve;
    const visibleRowsCount = Math.max(1, Math.floor(availableHeight / this.metrics.lineHeight));
    return Math.max(0, (scrollIndex - (visibleRowsCount - 1)) * this.metrics.lineHeight);
  }

  private updateScroll (): void {
    const targetScrollY = this.getTargetScrollY();
    const diff = targetScrollY - this.currentScrollY;

    if (Math.abs(diff) <= 0.1) {
      this.currentScrollY = targetScrollY;
    } else {
      this.currentScrollY += diff * brDict['SCROLL_EASING'];
    }
  }

  private updateLineFadeFactor (line: RenderLine, index: number): number {
    const isLastLine = index === this.lines.length - 1;
    const isCurrentActive =
        index === this.activeLineIdx &&
        line.rendered.length > 0 &&
        (!isLastLine || line.isTyping || !this.isRunning);

    if (this.isFinished) {
      if (line.fadeFactor < brDict['FINISHED_LINE_FADE']) {
        line.fadeFactor = Math.min(brDict['FINISHED_LINE_FADE'], line.fadeFactor + brDict['LINE_FADE_IN_STEP']);
      }
    } else if (isCurrentActive) {
      line.fadeFactor = 1.0;
    } else if (line.fadeFactor > 0.0) {
      line.fadeFactor = Math.max(0.0, line.fadeFactor - brDict['LINE_FADE_OUT_STEP']);
    }

    return line.fadeFactor;
  }

  private getLineGlowBlur (fadeFactor: number): number {
    if (this.isFinished && fadeFactor < 0.4) {
      return Math.sin((fadeFactor / 0.4) * Math.PI) * this.engineConfig.maxShadowBlur;
    }

    return 0;
  }

  private clearCanvas (): void {
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.canvas.style.backgroundColor = this.engineConfig.bgColor;
    this.ctx.fillStyle = this.engineConfig.bgColor;
    this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    this.ctx.font = this.metrics.font;
    this.ctx.letterSpacing = this.metrics.letterSpacing;
    this.ctx.textAlign = 'left';
    this.ctx.shadowBlur = 0;
    this.ctx.shadowColor = 'transparent';
  }

  private drawActiveWord (text: string, x: number, y: number, rgb: BRRGB, opacity: number): void {
    const lastSpaceIdx = text.lastIndexOf(' ');
    const stableText = lastSpaceIdx !== -1 ? text.substring(0, lastSpaceIdx + 1) : '';
    const activeWord = lastSpaceIdx !== -1 ? text.substring(lastSpaceIdx + 1) : text;

    if (this.wordFinishedTest.test(activeWord)) {
      this.drawStaticLine(text, x, y, rgb, opacity);
      return;
    }

    const stableWidth = stableText.length > 0 ? this.ctx.measureText(stableText).width : 0;

    const [r, g, b] = rgb;
    this.ctx.fillStyle = `rgba(${ r }, ${ g }, ${ b }, ${ opacity })`;
    this.ctx.shadowBlur = 0;

    if (stableText.length > 0) {
      this.ctx.fillText(stableText, x, y);
    }

    this.ctx.save();
    this.ctx.fillStyle = this.engineConfig.textColor;
    this.ctx.shadowColor = this.engineConfig.textColor;
    this.ctx.shadowBlur = brDict['ACTIVE_WORD_GLOW'] * this.dpr;
    this.ctx.fillText(activeWord, x + stableWidth, y);
    this.ctx.restore();
  }

  private drawStaticLine (text: string, x: number, y: number, rgb: BRRGB, opacity: number, glowBlur: number = 0): void {
    const [r, g, b] = rgb;
    this.ctx.fillStyle = `rgba(${ r }, ${ g }, ${ b }, ${ opacity })`;
    this.ctx.shadowColor = this.engineConfig.accentColor;
    this.ctx.shadowBlur = glowBlur * this.dpr;
    this.ctx.fillText(text, x, y);
  }

  private drawSegmentedLine (line: RenderLine, x: number, y: number, rgb: BRRGB, opacity: number): void {
    let cursorX = x;
    const now = performance.now();

    for (let s = 0; s < line.segments.length; s++) {
      const seg = line.segments[s];
      const isLastSegment = s === line.segments.length - 1;

      if (seg.progress < 1 || seg.type === BREffectType.destroy) {
        seg.fadeFactor = line.fadeFactor;
        cursorX += BREffects.drawSegment(this.ctx, this.engineConfig, seg, cursorX, y, rgb, opacity);
      } else if (!seg.tag && isLastSegment && line.isTyping && !this.isFinished) {
        this.drawActiveWord(seg.text, cursorX, y, rgb, opacity);
        seg.totalWidth ??= this.ctx.measureText(seg.text).width;
        cursorX += seg.totalWidth;
      } else {
        let segRgb = rgb;

        if (seg.tag && seg.finishedAt !== undefined) {
          const settleT = Math.min(1, (now - seg.finishedAt) / brDict['SETTLE_DURATION']);
          segRgb = BRUtils.mixColorRgb(this.textRgb, rgb, settleT);
        }

        this.drawStaticLine(seg.text, cursorX, y, segRgb, opacity);
        seg.totalWidth ??= this.ctx.measureText(seg.text).width;
        cursorX += seg.totalWidth;
      }
    }
  }

  private reset (): void {
    BREffects.reset(this.engineConfig);
    this.activeLineIdx = 0;
    this.currentScrollY = 0;
    this.isFinished = false;
    this.isRunning = false;
    this.lastDrawTime = performance.now();
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public get hasParticles (): boolean {
    return BREffects.hasParticles;
  }

  private hasSegmentActivity (seg: BRRenderSegment, now: number): boolean {
    const isRunning = seg.progress < 1;
    const isSettling = seg.finishedAt !== undefined && now - seg.finishedAt < brDict['SETTLE_DURATION'];

    return isRunning || isSettling;
  }

  public get hasActiveFading (): boolean {
    const now = performance.now();

    return this.lines.some((line, i) => {
      const isFinishingIn = this.isFinished && line.fadeFactor < brDict['FINISHED_LINE_FADE'];
      const isArchivingOut = !this.isFinished && i !== this.activeLineIdx && line.fadeFactor > 0;
      const hasSegmentWork = line.segments.some(
          seg => this.hasSegmentActivity(seg, now) || (seg.type === BREffectType.destroy && line.fadeFactor > 0)
      );

      return isFinishingIn || isArchivingOut || hasSegmentWork;
    });
  }

  public get hasActiveScroll (): boolean {
    return Math.abs(this.getTargetScrollY() - this.currentScrollY) > 0.1;
  }

  public renderEffect (name: string): void {
    if (name === 'flash') {
      const x = this.logicalWidth / 2;
      const y = this.metrics.initialY + (this.activeLineIdx * this.metrics.lineHeight) - this.currentScrollY + 15;
      const spreadX = Math.min(brDict['FLASH_MIN_SPREAD'], this.logicalWidth - this.metrics.paddingX * 2);

      BREffects.triggerFlash(this.ctx, this.engineConfig, x, y, spreadX, brDict['FLASH_COUNT']);
    }
  }

  public triggerFocal (
      lineIndex: number,
      symbol: BRFocalSymbol,
      size: BRFocalSize,
      alignRightEdge: boolean
  ): void {
    const line = this.lines[lineIndex];
    if (!line || line.rendered.length === 0) {
      return;
    }

    this.ctx.font = this.metrics.font;
    this.ctx.letterSpacing = this.metrics.letterSpacing;

    const chars = Array.from(line.rendered);
    const lastChar = chars[chars.length - 1] ?? '';
    const prefix = chars.slice(0, -1).join('');

    const charX = this.metrics.paddingX + this.ctx.measureText(prefix).width;
    const charWidth = this.ctx.measureText(lastChar).width;
    const lineY = this.metrics.initialY + (lineIndex * this.metrics.lineHeight) - this.currentScrollY;

    BREffects.triggerFocal(symbol, size, charX, lineY, charWidth, alignRightEdge);
  }

  public triggerDestroy (lineIndex: number, tag: string, targetText: string, duration: number): void {
    const line = this.lines[lineIndex];
    if (!line || targetText.length === 0) {
      return;
    }

    const fullText = line.segments.map(s => s.text).join('');
    const matchStart = fullText.lastIndexOf(targetText);

    if (matchStart === -1) {
      return;
    }

    const matchEnd = matchStart + targetText.length;
    const nextSegments: BRRenderSegment[] = [];
    const destroySeg = BREffects.createSegment(
        this.ctx,
        this.engineConfig,
        this.metrics,
        tag,
        targetText,
        duration
    );

    let cursor = 0;
    let inserted = false;

    for (const seg of line.segments) {
      const segStart = cursor;
      const segEnd = cursor + seg.text.length;
      cursor = segEnd;

      if (segEnd <= matchStart || segStart >= matchEnd) {
        nextSegments.push(seg);
        continue;
      }

      if (segStart < matchStart) {
        nextSegments.push({
          text: seg.text.slice(0, matchStart - segStart),
          progress: 1,
          duration: 0,
        });
      }

      if (!inserted) {
        nextSegments.push(destroySeg);
        inserted = true;
      }

      if (segEnd > matchEnd) {
        nextSegments.push({
          text: seg.text.slice(matchEnd - segStart),
          progress: 1,
          duration: 0,
        });
      }
    }

    line.segments.splice(0, line.segments.length, ...nextSegments);
  }

  public drawFrame (): void {
    const now = performance.now();
    const dt = this.isRunning ? Math.min(now - this.lastDrawTime, 100) : 0;
    this.lastDrawTime = now;

    this.clearCanvas();
    BREffects.drawParticles(this.ctx);
    this.updateScroll();

    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];
      const x = this.metrics.paddingX;
      const y = this.metrics.initialY + (i * this.metrics.lineHeight) - this.currentScrollY;

      if (dt > 0) {
        for (const seg of line.segments) {
          if (seg.progress < 1) {
            seg.progress = Math.min(1, seg.progress + dt / seg.duration);

            if (seg.progress >= 1) {
              seg.finishedAt = now;
              BREffects.disposeSegment(seg);
            }
          }
        }
      }

      if (y < -this.metrics.lineHeight || y > this.logicalHeight + this.metrics.lineHeight) {
        continue;
      }

      const t = this.updateLineFadeFactor(line, i);
      const glowBlur = this.getLineGlowBlur(t);
      const rgb = BRUtils.mixColorRgb(this.fadeRgb, this.textRgb, t);
      const opacity = brDict['DIMMED_LINE_OPACITY'] + ((1 - brDict['DIMMED_LINE_OPACITY']) * t);
      const hasAnimatedTag = line.segments.some(seg => Boolean(seg.tag));

      if (hasAnimatedTag && !this.isFinished) {
        this.drawSegmentedLine(line, x, y, rgb, opacity);
      } else if (line.isTyping && line.rendered.length > 0 && !this.isFinished) {
        this.drawActiveWord(line.rendered, x, y, rgb, opacity);
      } else {
        this.drawStaticLine(line.rendered, x, y, rgb, opacity, glowBlur);
      }
    }

    BREffects.drawFocals(this.ctx, this.engineConfig, dt);
  }

  public updateResponsiveMetrics (): void {
    if (!this.canvas || !this.ctx) {
      return;
    }

    this.dpr = brDict['DPR'];

    const width = this.logicalWidth;
    const scale = Math.min(1, width / brDict['MOBILE_BREAKPOINT']);
    const [fontWeight, baseFontSize, fontFamily] = BRUtils.parseFont(this.engineConfig.font);
    const paddingX = Math.max(brDict['MIN_PADDING_X'], Math.min(this.engineConfig.paddingX, Math.round(width * brDict['PADDING_X_RATIO'])));
    const maxWidth = Math.max(brDict['MIN_LINE_WIDTH'], width - paddingX * 2);
    let fontSize = Math.max(brDict['MIN_FONT_SIZE'], Math.round(baseFontSize * scale));
    let letterSpacing = fontSize * this.engineConfig.letterSpacing;

    if (this.lines.length > 0) {
      this.ctx.font = `${ fontWeight } ${ fontSize }px ${ fontFamily }`;
      this.ctx.letterSpacing = `${ letterSpacing }px`;
      const longestLineWidth = Math.max(
          0,
          ...this.lines.map(line => this.ctx.measureText(line.text).width)
      );
      if (longestLineWidth > maxWidth) {
        fontSize = Math.max(brDict['MIN_FONT_SIZE'], Math.floor(fontSize * (maxWidth / longestLineWidth)));
        letterSpacing = fontSize * this.engineConfig.letterSpacing;
      }
    }

    const fontRatio = fontSize / baseFontSize;

    this.metrics = {
      font: `${ fontWeight } ${ fontSize }px ${ fontFamily }`,
      letterSpacing: `${ letterSpacing }px`,
      paddingX,
      lineHeight: Math.max(brDict['MIN_LINE_HEIGHT'], Math.round(this.engineConfig.lineHeight * fontRatio)),
      initialY: Math.max(brDict['MIN_INITIAL_Y'], Math.round(this.engineConfig.initialY * scale)),
    };

    this.ctx.font = this.metrics.font;
    this.ctx.letterSpacing = this.metrics.letterSpacing;

    this.lines.forEach(line => {
      line.segments.forEach(seg => {
        seg.totalWidth = undefined;
        seg.charWidths = undefined;
        seg.syllableWidths = undefined;
        BREffects.rebuildSegmentSprite(this.ctx, this.engineConfig, this.metrics, seg);
      });
    });
  }

  public setRunning (running: boolean): void {
    if (running && !this.isRunning) {
      this.lastDrawTime = performance.now();
    }
    this.isRunning = running;
  }

  public appendChar (lineIndex: number, char: string): void {
    const line = this.lines[lineIndex];
    if (!line) {
      return;
    }

    this.activeLineIdx = lineIndex;
    line.rendered += char;
    line.isTyping = true;

    const lastSeg = line.segments[line.segments.length - 1];

    if (lastSeg && !lastSeg.tag) {
      lastSeg.text += char;
      lastSeg.totalWidth = undefined;
    } else {
      line.segments.push({ text: char, progress: 1, duration: 0 });
    }
  }

  public appendTag (lineIndex: number, tag: string, text: string, duration: number, param?: string): void {
    const line = this.lines[lineIndex];

    if (!line) {
      return;
    }

    this.activeLineIdx = lineIndex;
    line.rendered += text;
    line.isTyping = true;

    const segment = BREffects.createSegment(this.ctx, this.engineConfig, this.metrics, tag, text, duration, param);
    line.segments.push(segment);
  }

  public completeLine (lineIndex: number): void {
    const line = this.lines[lineIndex];
    if (!line) {
      return;
    }

    line.isTyping = false;
    line.segments.forEach(seg => {
      if (seg.type === BREffectType.destroy) {
        return;
      }

      if (seg.progress < 1) {
        seg.finishedAt = performance.now();
      }

      seg.progress = 1;
      BREffects.disposeSegment(seg);
    });
  }

  public finishScene (): void {
    this.isFinished = true;
    this.lines.forEach(line => {
      line.isTyping = false;
      line.segments.forEach(seg => {
        seg.progress = 1;
        BREffects.disposeSegment(seg);
      });
    });
  }

  public dispose (destroy: boolean = false): void {
    BREffects.reset(this.engineConfig, !destroy);

    this.lines.forEach(line => {
      line.segments.forEach(seg => BREffects.disposeSegment(seg, true));
      line.segments.length = 0;
    });
  }

  public snapScroll (): void {
    this.currentScrollY = this.getTargetScrollY();
  }
}
