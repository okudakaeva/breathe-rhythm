import {
  BREngineConfig,
  BRFocalSize,
  BRFocalSymbol,
  BRParserConfig,
  BRToken,
  BRTokenType
} from './types.ts';
import { BR_PARSER_CONFIG, BRParser } from './br_parser.ts';
import { BRRenderer } from './br_renderer.ts';
import { BRDelay } from './br_delay.ts';
import { brDict } from './br_dictionary.ts';

export interface BRPoemPackage {
  meta: { title?: string; author: string };
  config?: {
    engine?: Partial<BREngineConfig>;
    parser?: Partial<BRParserConfig>;
  };
  lines: string[];
}

export interface BRSceneCommandChar {
  type: 'char';
  lineIndex: number;
  value: string;
  delay: number;
}

export interface BRSceneCommandTag {
  type: 'tag';
  lineIndex: number;
  tag: string;
  value: string;
  delay: number,
  param?: string;
}

export interface BRSceneCommandFocal {
  type: 'focal';
  lineIndex: number;
  symbol: BRFocalSymbol;
  size: BRFocalSize;
  alignRight: boolean;
  delay: number;
}

export interface BRSceneCommandPause {
  type: 'pause';
  delay: number;
}

export interface BRSceneCommandEffect {
  type: 'effect';
  name: string;
  delay: number;
}

export interface BRSceneCommandLineEnd {
  type: 'line-end';
  lineIndex: number;
  delay: number;
}

export interface BRSceneCommandFinish {
  type: 'finish';
  delay: number
}

export interface BRSceneCommandDestroy {
  type: 'destroy';
  lineIndex: number;
  tag: string;
  targetText: string;
  duration: number;
  delay: number;
  param?: string;
}

export type BRSceneCommand =
    | BRSceneCommandChar
    | BRSceneCommandTag
    | BRSceneCommandFocal
    | BRSceneCommandPause
    | BRSceneCommandEffect
    | BRSceneCommandLineEnd
    | BRSceneCommandFinish
    | BRSceneCommandDestroy;

const BR_ENGINE_CONFIG: BREngineConfig = {
  bgColor: brDict['OVERLAY'],
  textColor: brDict['WHITE'],
  fadeColor: brDict['FADE'],
  accentColor: brDict['ACCENT'],
  font: `${ brDict['BASE_FONT_WEIGHT'] } ${ brDict['BASE_FONT_SIZE'] }px ${ brDict['BASE_FONT'] }`,
  paddingX: 80,
  paddingBottom: brDict['BTN_SIZE'] + brDict['TOOLBAR_BOTTOM'],
  lineHeight: brDict['BASE_LINE_HEIGHT'],
  initialY: 70,
  lineEndDelay: 800,
  finalDelay: 1000,
  maxShadowBlur: 25,
  letterSpacing: brDict['BASE_LETTER_SPACING'],
};

type EnginePhase = 'idle' | 'running' | 'paused' | 'finished';
type PauseReason = 'user' | 'resize' | 'hidden';

export class BreatheRhythmEngine extends HTMLElement {
  private canvas!: HTMLCanvasElement;
  private renderer!: BRRenderer;
  private _abortController: AbortController | null = null;
  private scene: Generator<BRSceneCommand> | null = null;
  private pendingDelay: number = 0;
  private pendingCommandType: BRSceneCommand['type'] | null = null;
  private rafId: number | null = null;

  private tokens: BRToken[][] = [];
  private rawText: BRPoemPackage['lines'] = [];
  private poemMeta!: BRPoemPackage['meta'];
  private poemConfig: BRPoemPackage['config'] = {};
  private engineConfig: BREngineConfig = BR_ENGINE_CONFIG;
  private parserConfig: BRParserConfig = BR_PARSER_CONFIG;

  private _phase: EnginePhase = 'idle';
  private lastPauseReason: PauseReason = 'user';

  constructor () {
    super();
  }

  private get phase (): EnginePhase {
    return this._phase;
  }

  private set phase (nextPhase: EnginePhase) {
    this._phase = nextPhase;
    this.renderer?.setRunning(nextPhase === 'running');
    this.dispatchEvent(new CustomEvent(brDict['STATE_CHANGE_EVENT'], {
      bubbles: true,
      detail: { reason: nextPhase === 'paused' ? this.lastPauseReason : undefined },
    }));
  }

  private get abortController (): AbortController | null {
    return this._abortController;
  }

  private set abortController (value: AbortController | null) {
    this._abortController = value;
  }

  private configure (
      engineConfig?: Partial<BREngineConfig>,
      parserConfig?: Partial<BRParserConfig>
  ): void {
    this.engineConfig = { ...BR_ENGINE_CONFIG, ...(engineConfig || {}) };
    this.parserConfig = { ...BR_PARSER_CONFIG, ...(parserConfig || {}) };
  }

  private async loadData (
      onLoad: (response: BRPoemPackage[]) => void = () => undefined
  ): Promise<BRPoemPackage[] | void> {
    const response = await fetch('./data.json');

    if (!response.ok) {
      throw new Error(`Ошибка загрузки: ${ response.statusText }`);
    }
    const data: BRPoemPackage[] = await response.json();
    onLoad(data);
    return data;
  }

  private startRenderLoop (): void {
    if (this.rafId !== null) {
      return;
    }

    const tick = () => {
      this.rafId = null;

      if (!this.renderer) {
        return;
      }

      this.renderer.drawFrame();

      const needAnimation =
          this.isRunning ||
          this.renderer.hasParticles ||
          this.renderer.hasActiveFading ||
          this.renderer.hasActiveScroll;

      if (needAnimation) {
        this.rafId = requestAnimationFrame(tick);
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stopRenderLoop (): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private applyCanvasSize (): void {
    if (!this.canvas) {
      return;
    }

    const dpr = brDict['DPR'];
    const width = this.clientWidth || window.innerWidth;
    const height = this.clientHeight || window.innerHeight;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
  }

  private boundVisibilityChange = () => {
    if (document.hidden && this.isRunning) {
      this.pause('hidden');
    }
  };

  private boundResizeCanvas = () => {
    if (this.isRunning) {
      this.pause('resize');
    }

    this.applyCanvasSize();
    this.renderer?.updateResponsiveMetrics();
    this.renderer?.snapScroll();
    this.renderer?.drawFrame();
  }

  private createCanvas (): void {
    this.canvas = document.createElement('canvas');

    this.appendChild(this.canvas);
  }

  private* sceneGenerator (): Generator<BRSceneCommand> {
    for (let l = 0; l < this.tokens.length; l++) {
      const lineTokens = this.tokens[l];

      for (let t = 0; t < lineTokens.length; t++) {
        const token = lineTokens[t];

        switch (token.type) {
          case BRTokenType.pause:
            yield { type: 'pause', delay: token.delay };
            break;
          case BRTokenType.effect:
            yield { type: 'effect', name: token.value, delay: token.delay };
            break;
          case BRTokenType.focal:
            yield {
              type: 'focal',
              lineIndex: l,
              symbol: token.focalSymbol || 'bloom',
              size: token.focalSize || BRFocalSize.middle,
              alignRight: token.focalAlignRight ?? true,
              delay: 0,
            };
            break;
          case BRTokenType.tag:
            yield {
              type: 'tag',
              lineIndex: l,
              tag: token.tag || 'wind',
              value: token.value,
              delay: token.delay,
              param: token.param,
            };
            break;
          case BRTokenType.destroy:
            yield {
              type: 'destroy',
              lineIndex: l,
              tag: token.tag || 'scatter',
              targetText: token.value,
              duration: token.delay,
              delay: 0,
              param: token.param,
            };
            break;
          default:
            yield { type: 'char', lineIndex: l, value: token.value, delay: token.delay };
            break;
        }
      }

      const isLastLine = l === this.tokens.length - 1;
      let remainingDestroy = 0;
      let lastContentToken: BRToken | undefined;

      for (let t = 0; t < lineTokens.length; t++) {
        const token = lineTokens[t];
        if (token.type === BRTokenType.destroy) {
          remainingDestroy = token.delay;
        } else if (remainingDestroy > 0) {
          remainingDestroy = Math.max(0, remainingDestroy - token.delay);
        }

        if (
            token.type !== BRTokenType.focal
            && token.type !== BRTokenType.destroy
            && token.type !== BRTokenType.effect
            && token.type !== BRTokenType.pause
            && token.type !== BRTokenType.tag
        ) {
          lastContentToken = token;
        }
      }

      const isAfterHellip = lastContentToken?.type === BRTokenType.hellip;
      const baseLineDelay = isLastLine
          ? this.engineConfig.finalDelay
          : (isAfterHellip ? 0 : this.engineConfig.lineEndDelay);
      const delayAfterLine = Math.max(baseLineDelay, remainingDestroy);

      yield { type: 'line-end', lineIndex: l, delay: delayAfterLine };
    }

    yield { type: 'finish', delay: 0 };
  }

  private async waitInterruption (
      ms: number,
      commandType: BRSceneCommand['type'],
      signal: AbortSignal
  ): Promise<boolean> {
    this.pendingCommandType = commandType;
    this.pendingDelay = ms;

    const { completed, remaining } = await BRDelay(ms, signal);

    if (!completed) {
      this.pendingDelay = remaining;
      return false;
    }

    this.pendingDelay = 0;
    this.pendingCommandType = null;
    return true;
  }

  private async updateScene (signal: AbortSignal): Promise<void> {
    if (!this.scene) {
      return;
    }

    if (this.pendingDelay > 0 && this.pendingCommandType) {
      const resumeDelay = this.pendingCommandType === 'line-end' || this.pendingCommandType === 'pause'
          ? Math.max(brDict['MIN_RESUME_DELAY'], Math.round(this.pendingDelay * brDict['PAUSE_RESUME_RATIO']))
          : this.pendingDelay;

      const resumed = await this.waitInterruption(resumeDelay, this.pendingCommandType, signal);

      if (!resumed) {
        return;
      }
    }

    let next = this.scene.next();

    while (!next.done) {
      const cmd = next.value;

      switch (cmd.type) {
        case 'char':
          this.renderer.appendChar(cmd.lineIndex, cmd.value);
          break;
        case 'line-end':
          this.renderer.completeLine(cmd.lineIndex);
          break;
        case 'effect':
          this.renderer.renderEffect(cmd.name);
          break;
        case 'finish':
          this.renderer.finishScene();
          break;
        case 'tag':
          this.renderer.appendTag(cmd.lineIndex, cmd.tag, cmd.value, cmd.delay, cmd.param);
          break;
        case 'focal':
          this.renderer.triggerFocal(cmd.lineIndex, cmd.symbol, cmd.size, cmd.alignRight);
          break;
        case 'destroy':
          this.renderer.triggerDestroy(cmd.lineIndex, cmd.tag, cmd.targetText, cmd.duration);
          break;
      }

      if (cmd.delay > 0) {
        const completed = await this.waitInterruption(cmd.delay, cmd.type, signal);
        if (!completed) {
          return;
        }
      }

      next = this.scene.next();
    }

    this.scene = null;
    this.pendingDelay = 0;
    this.pendingCommandType = null;
    this.phase = 'finished';
  }

  // ============================================================================
  // ПУБЛИЧНЫЙ API
  // ============================================================================

  public get isReady (): boolean {
    return this.rawText.length > 0;
  }

  public get isRunning (): boolean {
    return this.phase === 'running';
  }

  public get isFinished (): boolean {
    return this.phase === 'finished';
  }

  public get isPaused (): boolean {
    return this.phase === 'paused';
  }

  public pause (reason: PauseReason = 'user'): void {
    if (!this.isRunning) {
      return;
    }

    this.lastPauseReason = reason;
    this.abortController?.abort();
  }

  public async start (): Promise<void> {
    if (this.isRunning || !this.isReady) {
      return;
    }

    if (this.isFinished) {
      this.init();
    }

    const controller = new AbortController();
    this.abortController = controller;
    const { signal } = controller;

    this.phase = 'running';
    this.startRenderLoop();

    if (!this.scene) {
      this.scene = this.sceneGenerator();
    }

    try {
      await this.updateScene(signal);
    } catch (error) {
      this.phase = 'idle';
      console.error('[Ошибка] Исключение в цикле анимации:', error);
    } finally {
      if (signal.aborted && this.phase === 'running') {
        this.phase = 'paused';
      }

      if (this.abortController === controller) {
        this.abortController = null;
      }

      if (this.phase !== 'idle') {
        this.startRenderLoop();
      }
    }
  }

  public init (): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.stopRenderLoop();
    this.renderer?.dispose();
    this.scene = null;
    this.pendingDelay = 0;
    this.pendingCommandType = null;

    this.configure(this.poemConfig?.engine, this.poemConfig?.parser);

    this.tokens = this.rawText.map(line => BRParser.parse(line, this.parserConfig));
    this.renderer = new BRRenderer({
      canvas: this.canvas,
      lines: this.tokens.map(lineTokens => ({
        text: lineTokens.reduce(
            (acc, t) => acc + (t.type === BRTokenType.destroy ? '' : (t.value ?? '')),
            '',
        ),
        rendered: '',
        segments: [],
        isTyping: false,
        fadeFactor: 0,
      })),
      engineConfig: this.engineConfig,
      wordFinishedTest: BRParser.getWordFinishedTest(),
    });

    this.phase = 'idle';
    this.renderer.drawFrame();
  }

  public async connectedCallback (): Promise<void> {
    this.createCanvas();
    this.applyCanvasSize();
    window.addEventListener('resize', this.boundResizeCanvas);
    document.addEventListener('visibilitychange', this.boundVisibilityChange)

    await this.loadData((response: BRPoemPackage[]) => {
      if (!this.isConnected) {
        return;
      }
      const pkg = response[0];
      this.rawText = pkg.lines;
      this.poemMeta = pkg.meta;
      this.poemConfig = pkg.config;

      this.init();
    });
  }

  public disconnectedCallback (): void {
    this.abortController?.abort();
    this.stopRenderLoop();
    this.renderer?.dispose(true);
    window.removeEventListener('resize', this.boundResizeCanvas);
    document.removeEventListener('visibilitychange', this.boundVisibilityChange);
  }
}

customElements.define('breathe-rhythm', BreatheRhythmEngine);
