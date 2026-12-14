import { Platform } from 'react-native';

/** Efeitos sintetizados (onda quadrada). Sem ficheiros externos; se algo falhar, fica em silêncio. */
type Note = [number, number]; // [frequência Hz, duração s]
const SND: Record<string, Note[]> = {
  move: [[330, 0.04], [440, 0.05]],
  capture: [[220, 0.05], [165, 0.09]],
  card: [[523, 0.05], [659, 0.05], [784, 0.08]],
  x2: [[523, 0.05], [659, 0.05], [784, 0.08]],
  x3: [[523, 0.05], [659, 0.05], [784, 0.05], [1047, 0.1]],
  r2: [[440, 0.05], [660, 0.08]],
  r4: [[440, 0.05], [660, 0.05], [880, 0.1]],
  swap: [[392, 0.07], [523, 0.07], [392, 0.07], [262, 0.12]],
  block: [[180, 0.08], [140, 0.12]],
  spawn: [[262, 0.05], [392, 0.05], [523, 0.08]],
  check: [[880, 0.06], [660, 0.06], [880, 0.1]],
  win: [[523, 0.1], [659, 0.1], [784, 0.1], [1047, 0.25]],
  stalemate: [[392, 0.12], [330, 0.12], [262, 0.2]],
  click: [[600, 0.03]],
  draw: [[700, 0.03], [500, 0.03], [900, 0.06]],
  sell: [[988, 0.04], [1319, 0.09], [1760, 0.12]],
  turn: [[300, 0.04], [400, 0.05]],
  error: [[150, 0.1]],
};

let muted = false;
export const setMuted = (m: boolean) => { muted = m; };
export const isMuted = () => muted;

/* ---- Web: WebAudio ---- */
let actx: any = null;
function playWeb(notes: Note[]) {
  const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
  if (!AC) return;
  actx = actx || new AC();
  if (actx.state === 'suspended') actx.resume();
  let t = actx.currentTime;
  for (const [f, d] of notes) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = f; g.gain.value = 0.05;
    o.connect(g); g.connect(actx.destination);
    o.start(t); o.stop(t + d); t += d;
  }
}

/* ---- Nativo: gera um WAV 8-bit em memória (data URI) e toca com expo-audio ---- */
const RATE = 8000;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function b64(u: Uint8Array) {
  let o = '';
  for (let i = 0; i < u.length; i += 3) {
    const a = u[i], b = u[i + 1] ?? 0, c = u[i + 2] ?? 0;
    o += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < u.length ? B64[((b & 15) << 2) | (c >> 6)] : '=') + (i + 2 < u.length ? B64[c & 63] : '=');
  }
  return o;
}
function wavUri(notes: Note[]) {
  const samples: number[] = [];
  for (const [f, d] of notes) {
    const n = Math.floor(RATE * d);
    for (let i = 0; i < n; i++) samples.push(128 + Math.round((Math.floor((i * f * 2) / RATE) % 2 ? 1 : -1) * 40 * (1 - (i / n) * 0.3)));
  }
  const n = samples.length;
  const buf = new Uint8Array(44 + n);
  const dv = new DataView(buf.buffer);
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) buf[o + i] = s.charCodeAt(i); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n, true); w(8, 'WAVEfmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, RATE, true); dv.setUint32(28, RATE, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  w(36, 'data'); dv.setUint32(40, n, true); buf.set(samples, 44);
  return 'data:audio/wav;base64,' + b64(buf);
}
const players: Record<string, any> = {};
function playNative(name: string, notes: Note[]) {
  const { createAudioPlayer } = require('expo-audio');
  let p = players[name];
  if (!p) p = players[name] = createAudioPlayer({ uri: wavUri(notes) });
  Promise.resolve(p.seekTo(0)).catch(() => {});
  p.play();
}

export function play(name: string) {
  if (muted) return;
  const n = SND[name];
  if (!n) return;
  try { Platform.OS === 'web' ? playWeb(n) : playNative(name, n); } catch { /* sem áudio: ignora */ }
}
