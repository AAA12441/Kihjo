import { useEffect, useRef } from 'react';
import { drawScene, type SceneOpt } from '../art/scene';
import type { AreaId } from '../data/types';
import { motionOff } from './bits';

/** 要素の大きさに合わせてドット数を決め、毎秒10コマで描く。画面外や動き軽減時は止める。 */
export function useCanvas(draw: (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void, px: number, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null), fn = useRef(draw); fn.current = draw;
  useEffect(() => {
    const el = ref.current, c = el?.getContext('2d'); if (!el || !c) return;
    let id = 0, last = 0, vis = true; const still = motionOff();
    const fit = () => { const r = el.getBoundingClientRect(); const w = Math.max(40, Math.round(r.width / px)), h = Math.max(30, Math.round(r.height / px)); if (el.width !== w || el.height !== h) { el.width = w; el.height = h; } fn.current(c, w, h, still ? 1.2 : performance.now() / 1000); };
    const loop = (t: number) => { id = requestAnimationFrame(loop); if (t - last < 100 || !vis || document.hidden) return; last = t; fn.current(c, el.width, el.height, t / 1000); };
    const ro = new ResizeObserver(fit); ro.observe(el); const io = new IntersectionObserver((e) => { vis = e[0].isIntersecting; }); io.observe(el); fit();
    if (!still) id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); ro.disconnect(); io.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
export function Scene({ area, lit = 1, battle, home, px = 2.4 }: { area: AreaId; px?: number } & SceneOpt) {
  const ref = useCanvas((c, w, h, t) => drawScene(c, area, w, h, t, { lit, battle, home }), px, [area, lit, battle, home, px]);
  return <canvas ref={ref} className="pix" aria-hidden="true" />;
}
