import type { Block, Board, Castle, Color, EP, Move, PT } from './types';

export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
export const sqName = (s: number) => 'abcdefgh'[s & 7] + (8 - (s >> 3));
export const COST: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
export const PNAME: Record<PT, string> = { p: 'Peão', n: 'Cavalo', b: 'Bispo', r: 'Torre', q: 'Dama', k: 'Rei' };

/** walls = casas vazias bloqueadas (obstáculos); frozen = peças bloqueadas (não movem nem atacam) */
export interface Ctx { walls: Set<number>; frozen: Set<number> }
export const mkCtx = (blocks: Block[]): Ctx => ({
  walls: new Set(blocks.filter((b) => b.kind === 'square').map((b) => b.sq)),
  frozen: new Set(blocks.filter((b) => b.kind === 'piece').map((b) => b.sq)),
});

type D = number[][];
const KN: D = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const KG: D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const DG: D = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const OR: D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const inB = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;

function attackSquares(b: Board, from: number, ctx: Ctx): number[] {
  const p = b[from]!;
  const r = from >> 3, c = from & 7;
  const out: number[] = [];
  const step = (dirs: D) => {
    for (const [dr, dc] of dirs) {
      const rr = r + dr, cc = c + dc;
      if (inB(rr, cc) && !ctx.walls.has(rr * 8 + cc)) out.push(rr * 8 + cc);
    }
  };
  const slide = (dirs: D) => {
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (inB(rr, cc)) {
        const s = rr * 8 + cc;
        if (ctx.walls.has(s)) break;
        out.push(s);
        if (b[s]) break;
        rr += dr; cc += dc;
      }
    }
  };
  switch (p.t) {
    case 'p': {
      const dr = p.c === 'w' ? -1 : 1;
      for (const dc of [-1, 1]) if (inB(r + dr, c + dc) && !ctx.walls.has((r + dr) * 8 + c + dc)) out.push((r + dr) * 8 + c + dc);
      break;
    }
    case 'n': step(KN); break;
    case 'k': step(KG); break;
    case 'b': slide(DG); break;
    case 'r': slide(OR); break;
    case 'q': slide(DG); slide(OR); break;
  }
  return out;
}

export function isAttacked(b: Board, sq: number, by: Color, ctx: Ctx): boolean {
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (p && p.c === by && !ctx.frozen.has(i) && attackSquares(b, i, ctx).includes(sq)) return true;
  }
  return false;
}

export const kingSq = (b: Board, c: Color) => b.findIndex((p) => !!p && p.t === 'k' && p.c === c);

export function pseudo(b: Board, color: Color, castle: Castle, ep: EP | null, ctx: Ctx): Move[] {
  const out: Move[] = [];
  for (let from = 0; from < 64; from++) {
    const p = b[from];
    if (!p || p.c !== color || ctx.frozen.has(from)) continue;
    const r = from >> 3, c = from & 7;
    if (p.t === 'p') {
      const dr = color === 'w' ? -1 : 1, start = color === 'w' ? 6 : 1, last = color === 'w' ? 0 : 7;
      const push = (to: number, extra: Partial<Move> = {}) => {
        if (to >> 3 === last) for (const promo of ['q', 'r', 'b', 'n'] as PT[]) out.push({ from, to, promo, ...extra });
        else out.push({ from, to, ...extra });
      };
      const f = from + dr * 8;
      if (f >= 0 && f < 64 && !b[f] && !ctx.walls.has(f)) {
        push(f);
        const f2 = f + dr * 8;
        if (r === start && !b[f2] && !ctx.walls.has(f2)) out.push({ from, to: f2 });
      }
      for (const dc of [-1, 1]) {
        const cc = c + dc, rr = r + dr;
        if (!inB(rr, cc)) continue;
        const t = rr * 8 + cc;
        if (ctx.walls.has(t)) continue;
        const tp = b[t];
        if (tp && tp.c !== color && tp.t !== 'k') push(t);
        else if (!tp && ep && ep.sq === t && ep.c !== color) push(t, { ep: true });
      }
      continue;
    }
    for (const to of attackSquares(b, from, ctx)) {
      const tp = b[to];
      if (tp && (tp.c === color || tp.t === 'k')) continue;
      out.push({ from, to });
    }
    if (p.t === 'k') {
      const row = color === 'w' ? 7 : 0;
      if (from === row * 8 + 4) {
        const en = other(color);
        const ks = color === 'w' ? castle.K : castle.k, qs = color === 'w' ? castle.Q : castle.q;
        if ((ks || qs) && !isAttacked(b, from, en, ctx)) {
          const free = (...a: number[]) => a.every((x) => !b[row * 8 + x] && !ctx.walls.has(row * 8 + x));
          const rk = (x: number) => {
            const rr = b[row * 8 + x];
            return !!rr && rr.t === 'r' && rr.c === color && !ctx.frozen.has(row * 8 + x);
          };
          if (ks && free(5, 6) && rk(7) && !isAttacked(b, row * 8 + 5, en, ctx)) out.push({ from, to: row * 8 + 6, castle: 'K' });
          if (qs && free(1, 2, 3) && rk(0) && !isAttacked(b, row * 8 + 3, en, ctx)) out.push({ from, to: row * 8 + 2, castle: 'Q' });
        }
      }
    }
  }
  return out;
}

export function applyOnBoard(b: Board, m: Move): Board {
  const nb = b.slice();
  const p = nb[m.from]!;
  nb[m.from] = null;
  if (m.ep) nb[m.to + (p.c === 'w' ? 8 : -8)] = null;
  nb[m.to] = m.promo ? { t: m.promo, c: p.c } : p;
  if (m.castle) {
    const row = m.from >> 3;
    if (m.castle === 'K') { nb[row * 8 + 5] = nb[row * 8 + 7]; nb[row * 8 + 7] = null; }
    else { nb[row * 8 + 3] = nb[row * 8]; nb[row * 8] = null; }
  }
  return nb;
}

export function legal(b: Board, color: Color, castle: Castle, ep: EP | null, ctx: Ctx): Move[] {
  return pseudo(b, color, castle, ep, ctx).filter((m) => {
    const nb = applyOnBoard(b, m);
    const k = kingSq(nb, color);
    // se capturou uma peça bloqueada, essa casa deixa de estar "congelada"
    const c2 = ctx.frozen.has(m.to) ? { walls: ctx.walls, frozen: new Set([...ctx.frozen].filter((x) => x !== m.to)) } : ctx;
    return k >= 0 && !isAttacked(nb, k, other(color), c2);
  });
}

/** Casas iniciais originais onde cada tipo pode ser invocado */
export function spawnSquares(c: Color, t: PT): number[] {
  const back = c === 'w' ? 7 : 0, pr = c === 'w' ? 6 : 1;
  switch (t) {
    case 'p': return [0, 1, 2, 3, 4, 5, 6, 7].map((x) => pr * 8 + x);
    case 'n': return [1, 6].map((x) => back * 8 + x);
    case 'b': return [2, 5].map((x) => back * 8 + x);
    case 'r': return [0, 7].map((x) => back * 8 + x);
    case 'q': return [back * 8 + 3];
    default: return [];
  }
}

export function canSpawn(b: Board, c: Color, t: PT, sq: number, ctx: Ctx): boolean {
  if (!spawnSquares(c, t).includes(sq) || b[sq] || ctx.walls.has(sq)) return false;
  const nb = b.slice();
  nb[sq] = { t, c };
  const k = kingSq(nb, c);
  return k >= 0 && !isAttacked(nb, k, other(c), ctx);
}
