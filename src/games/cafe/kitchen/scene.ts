import type { SfxName } from '../../../services/audio';
import { Bits, clamp, INK, type G } from './draw';

/** what a scene may ask from the page around it */
export interface Host {
  sfx: (n: SfxName, o?: { pitch?: number }) => void;
  /** an illustration (ingredient or art id) ready to paint */
  img: (id: string) => HTMLImageElement | undefined;
  /** short words painted on the stage */
  words: Record<string, string>;
  upgrades: string[];
}
export interface Pt { x: number; y: number; vx: number; vy: number }

/** One cooking gesture: a small simulation with its own drawing, input and score. */
export abstract class Scene {
  progress = 0;
  done = false;
  score = 1;
  t = 0;
  /** open-ended scenes let the cook decide when it is enough */
  canFinish = false;
  finishLabel = 'done';
  /** a short live tip under the stage (key of texts.tips) */
  tip = '';
  touched = false;
  p: Pt | null = null;
  bits = new Bits();
  private last: Record<string, number> = {};
  protected h: Host;
  constructor(h: Host) { this.h = h; }
  abstract update(dt: number): void;
  abstract draw(g: G): void;
  down(_p: Pt) {}
  move(_p: Pt) {}
  up() {}
  /** keyboard / helper button: does a little of the work */
  abstract assist(): void;
  /** where the ghost finger should be while nobody has touched the stage */
  guide(_t: number): { x: number; y: number } | null { return null; }
  /** the player says it is ready */
  finish() { this.end(this.score); }
  protected end(score: number) { if (this.done) return; this.score = clamp(score, 0.35, 1); this.progress = 1; this.done = true; }
  /** a sound at most once per gap (seconds) */
  protected snd(n: SfxName, gap = 0.2, pitch = 1) { if (this.t - (this.last[n] ?? -9) < gap) return; this.last[n] = this.t; this.h.sfx(n, { pitch }); }
  sprite(g: G, id: string, x: number, y: number, size: number, rot = 0, alpha = 1) {
    const im = this.h.img(id);
    g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= alpha;
    if (im) g.drawImage(im, -size / 2, -size / 2, size, size);
    else { g.fillStyle = '#ffd9e6'; g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, size * 0.3, 0, 7); g.fill(); g.stroke(); }
    g.restore();
  }
}
