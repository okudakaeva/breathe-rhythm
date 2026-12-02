import { BRColor, BRContext } from '../types.ts';

export type BRParticleShape = 'circle' | 'square' | 'triangle';

const CFG = {
  SIZE_MIN: 0.6,
  SIZE_RANGE: 1.4,
  SPEED_RANGE: 6,
  INITIAL_ALPHA: 1,
  ALPHA_DECAY: 0.02,
  SIZE_DECAY: 0.985,
  DEAD_ALPHA_THRESHOLD: 0.015,
  MIN_DRAW_RADIUS: 0.2,
} as const;

export class BRParticle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  alpha: number;
  color: BRColor;
  ctx: BRContext;
  shape: BRParticleShape;
  rot: number;
  vRot: number;
  hardCut: boolean;
  private static _pool: BRParticle[] = [];

  // ============================================================================
  // ПУБЛИЧНЫЙ API КЛАССА
  // ============================================================================

  public static get hasActive (): boolean {
    return this._pool.length > 0;
  }

  public static reset (): void {
    this._pool = [];
  }

  public static spawn (
      x: number,
      y: number,
      color: BRColor,
      ctx: BRContext,
      shape: BRParticleShape = 'circle',
      hardCut: boolean = false
  ): BRParticle {
    const pt = new BRParticle(x, y, color, ctx, shape, hardCut);
    this._pool.push(pt);
    return pt;
  }

  public static updateAndDraw (ctx: BRContext): void {
    if (this._pool.length === 0) {
      return;
    }

    ctx.save();
    this._pool = this._pool.filter(p => {
      p.update();
      p.draw();
      return !p.isDead();
    });
    ctx.restore();
  }

  constructor (
      x: number,
      y: number,
      color: BRColor,
      ctx: BRContext,
      shape: BRParticleShape = 'circle',
      hardCut: boolean = false
  ) {
    this.x = x;
    this.y = y;
    this.size = Math.random() * CFG.SIZE_RANGE + CFG.SIZE_MIN;
    this.speedX = (Math.random() - 0.5) * CFG.SPEED_RANGE;
    this.speedY = (Math.random() - 0.5) * CFG.SPEED_RANGE;
    this.alpha = CFG.INITIAL_ALPHA;
    this.color = color;
    this.ctx = ctx;
    this.shape = shape;
    this.rot = Math.random() * Math.PI * 2;
    this.vRot = (Math.random() - 0.5) * 0.45;
    this.hardCut = hardCut;
  }


  // ============================================================================
  // ПУБЛИЧНЫЙ API ЭКСЕЗМПЛЯРА
  // ============================================================================

  public update (): void {
    this.x += this.speedX;
    this.y += this.speedY;
    this.rot += this.vRot;
    this.alpha = Math.max(0, this.alpha - CFG.ALPHA_DECAY);
    if (!this.hardCut) {
      this.size *= CFG.SIZE_DECAY;
    }
  }

  public isDead (): boolean {
    return this.alpha <= CFG.DEAD_ALPHA_THRESHOLD;
  }

  public draw (): void {
    if (!this.ctx || this.isDead()) {
      return;
    }

    const oldAlpha = this.ctx.globalAlpha;
    this.ctx.globalAlpha = this.hardCut ? 1 : this.alpha;
    this.ctx.fillStyle = this.color;

    if (this.shape === 'circle') {
      this.ctx.beginPath();
      this.ctx.arc(this.x, this.y, Math.max(CFG.MIN_DRAW_RADIUS, this.size), 0, Math.PI * 2);
      this.ctx.fill();
    } else if (this.shape === 'square') {
      this.ctx.save();
      this.ctx.translate(this.x, this.y);
      this.ctx.rotate(this.rot);
      this.ctx.fillRect(-this.size * 0.5, -this.size * 0.5, this.size, this.size);
      this.ctx.restore();
    } else {
      this.ctx.save();
      this.ctx.translate(this.x, this.y);
      this.ctx.rotate(this.rot);
      this.ctx.beginPath();
      this.ctx.moveTo(0, -this.size);
      this.ctx.lineTo(this.size * 0.85, this.size * 0.7);
      this.ctx.lineTo(-this.size * 0.75, this.size * 0.55);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.restore();
    }

    this.ctx.globalAlpha = oldAlpha;
  }
}
