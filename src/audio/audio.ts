/** 効果音とBGMをすべて Web Audio で合成する。音声ファイルは使わない。使えない環境では何もしない。 */
import type { AreaId } from '../data/types';
type Se = 'tap' | 'ok' | 'ng' | 'hint' | 'hit' | 'hurt' | 'level' | 'chest' | 'boss' | 'clear' | 'coin' | 'toggle';
let ctx: AudioContext | null = null, seG: GainNode, bgmG: GainNode, timer = 0, track = '', step = 0, nextT = 0;
let vol = { bgm: 0.4, se: 0.7, mute: false };

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume().catch(() => {}); return; }
  try { ctx = new AudioContext(); seG = ctx.createGain(); bgmG = ctx.createGain(); seG.connect(ctx.destination); bgmG.connect(ctx.destination); setVolume(vol); if (track) startLoop(); } catch { ctx = null; }
}
export function setVolume(v: typeof vol) { vol = { ...v }; if (!ctx) return; seG.gain.value = v.mute ? 0 : v.se * 0.5; bgmG.gain.value = v.mute ? 0 : v.bgm * 0.28; }
function tone(dst: AudioNode, f: number, t: number, d: number, type: OscillatorType = 'square', g = 0.3, slide = 0) {
  if (!ctx) return; const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + d);
  a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a).connect(dst); o.start(t); o.stop(t + d + 0.02);
}
const seq = (n: number[], gap: number, d: number, type: OscillatorType = 'square', g = 0.25) => n.forEach((f, i) => tone(seG, f, ctx!.currentTime + i * gap, d, type, g));
export function se(k: Se) {
  if (!ctx || vol.mute) return; const t = ctx.currentTime;
  switch (k) {
    case 'tap': tone(seG, 660, t, 0.05, 'square', 0.12); break;
    case 'toggle': tone(seG, 440, t, 0.05, 'triangle', 0.35, 1.5); break;
    case 'ok': seq([784, 988, 1319], 0.07, 0.16); break;
    case 'ng': tone(seG, 220, t, 0.24, 'triangle', 0.45, 0.6); break;
    case 'hint': seq([587, 880], 0.09, 0.2, 'triangle', 0.35); break;
    case 'hit': tone(seG, 320, t, 0.14, 'sawtooth', 0.3, 0.3); break;
    case 'hurt': tone(seG, 140, t, 0.25, 'sawtooth', 0.3, 0.5); break;
    case 'coin': seq([1175, 1568], 0.06, 0.12); break;
    case 'chest': seq([392, 523, 659, 784, 1047], 0.09, 0.25); break;
    case 'level': seq([523, 659, 784, 1047, 784, 1047, 1319], 0.09, 0.22); break;
    case 'clear': seq([659, 784, 988, 1319], 0.11, 0.3); break;
    case 'boss': seq([196, 262, 330, 392, 523, 659, 784, 1047], 0.1, 0.4); break;
  }
}
const N = (m: number) => 440 * 2 ** ((m - 69) / 12);
/** 曲 = 主音・音階・テンポ・旋律（音階の何番目か。-は休み）・和音の根音 */
const T: Record<string, { root: number; sc: number[]; bpm: number; mel: string; bass: number[]; wave: OscillatorType }> = {
  home: { root: 60, sc: [0, 2, 4, 7, 9], bpm: 84, mel: '0-2-4-3-|2---1---|0-2-4-5-|4---2---', bass: [0, 9, 5, 7], wave: 'triangle' },
  binary: { root: 62, sc: [0, 2, 4, 7, 9], bpm: 104, mel: '0-1-2-4-|3-2-1---|0-1-2-5-|4-3-2---', bass: [0, 5, 9, 7], wave: 'triangle' },
  logic: { root: 57, sc: [0, 2, 3, 5, 7, 10], bpm: 88, mel: '0---3-4-|2---0---|0---3-5-|4---2---', bass: [0, 8, 5, 7], wave: 'triangle' },
  cpu: { root: 55, sc: [0, 3, 5, 7, 10], bpm: 124, mel: '0-0-2-0-|3-2-0-1-|0-0-2-0-|4-3-2---', bass: [0, 0, 5, 3], wave: 'square' },
  algo: { root: 59, sc: [0, 2, 3, 7, 8], bpm: 96, mel: '0-2-1-3-|0-2-1-4-|0-2-1-3-|4-3-2-1-', bass: [0, 8, 3, 7], wave: 'triangle' },
  network: { root: 64, sc: [0, 2, 4, 5, 7, 9], bpm: 112, mel: '4-3-2-4-|5---4---|3-2-1-3-|4-------', bass: [0, 5, 7, 0], wave: 'triangle' },
  database: { root: 57, sc: [0, 2, 3, 5, 7, 8], bpm: 72, mel: '4---2---|3---1---|2---0---|1-------', bass: [0, 5, 3, 7], wave: 'sine' },
  security: { root: 52, sc: [0, 1, 3, 5, 7, 8], bpm: 108, mel: '0-0-1-0-|3---2---|0-0-1-0-|4---3---', bass: [0, 1, 0, 8], wave: 'square' },
  dev: { root: 60, sc: [0, 2, 4, 5, 7, 9], bpm: 108, mel: '0-2-4-2-|3-5-4---|0-2-4-2-|3-1-0---', bass: [0, 5, 0, 7], wave: 'triangle' },
  project: { root: 62, sc: [0, 2, 4, 7, 9], bpm: 100, mel: '0---2-3-|4---3---|2---3-4-|5-------', bass: [0, 7, 5, 7], wave: 'triangle' },
  service: { root: 58, sc: [0, 2, 3, 7, 9], bpm: 80, mel: '2-------|1---3---|2-------|0-------', bass: [0, 5, 10, 7], wave: 'sine' },
  strategy: { root: 60, sc: [0, 3, 5, 6, 7, 10], bpm: 116, mel: '0-1-2-1-|4---2---|0-1-2-1-|5-4-2---', bass: [0, 5, 0, 7], wave: 'triangle' },
  final: { root: 57, sc: [0, 2, 3, 7, 8], bpm: 92, mel: '0-2-3-4-|3---2---|0-2-3-5-|4---3---', bass: [0, 8, 3, 10], wave: 'triangle' },
  battle: { root: 57, sc: [0, 2, 3, 5, 7, 10], bpm: 138, mel: '0-0-3-2-|4-3-2-0-|0-0-3-2-|5-4-3-4-', bass: [0, 0, 8, 10], wave: 'square' },
  boss: { root: 52, sc: [0, 1, 4, 5, 7, 8], bpm: 146, mel: '0-1-0-4-|3-2-1-0-|0-1-0-5-|4-3-4-5-', bass: [0, 1, 5, 7], wave: 'sawtooth' },
};
function tick() {
  if (!ctx || !track || document.hidden) return; const s = T[track]; if (!s) return; const d = 60 / s.bpm / 2, mel = s.mel.replaceAll('|', '');
  while (nextT < ctx.currentTime + 0.25) {
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    const i = step % mel.length, ch = mel[i], bar = Math.floor(i / 8), root = s.root + s.bass[bar];
    if (ch !== '-') { const n = Number(ch) + (Math.floor(step / mel.length) % 4 === 3 && i > 15 ? 1 : 0); tone(bgmG, N(s.root + 12 + s.sc[n % s.sc.length] + 12 * Math.floor(n / s.sc.length)), nextT, d * 1.7, s.wave, 0.22); }
    if (i % 4 === 0) tone(bgmG, N(root - 12), nextT, d * 3, 'triangle', 0.4);
    if (i % 2 === 1) tone(bgmG, N(root + (i % 4 === 1 ? 7 : 12)), nextT, d * 0.8, 'sine', 0.14);
    step++; nextT += d;
  }
}
function startLoop() { if (!ctx) return; clearInterval(timer); nextT = ctx.currentTime + 0.1; step = 0; timer = window.setInterval(tick, 80); }
export function bgm(id: AreaId | 'home' | 'battle' | 'boss' | '') { if (id === track) return; track = id; if (ctx) { if (id) startLoop(); else clearInterval(timer); } }
