import type { Board, Card, CardKind, Color, GameMode, GameState, Move, PT, Res } from './types';
import { COST, PNAME, applyOnBoard, canSpawn, isAttacked, kingSq, legal, mkCtx, other, spawnSquares, sqName } from './chess';

export { COST, PNAME, sqName, kingSq, other };

export const CARD_NAME: Record<CardKind, string> = {
  x2: '2x LANCES', x3: '3x LANCES', swap: 'TROCAR', block: 'BLOQUEIO', r2: '+2 REFORÇO', r4: '+4 REFORÇO',
};
export const CARD_DESC: Record<CardKind, string> = {
  x2: 'Jogas 2 lances seguidos neste turno. Dar xeque termina o turno.',
  x3: 'Jogas 3 lances seguidos neste turno. Dar xeque termina o turno.',
  swap: 'Giras o tabuleiro e passas a controlar o exército inimigo. Não podes usar em xeque.',
  block: 'Bloqueia 1 peça inimiga (exceto o Rei) ou 1 casa vazia durante 1 turno completo.',
  r2: 'Ganhas 2 pontos de reforço para invocar peças no Armário Real.',
  r4: 'Ganhas 4 pontos de reforço para invocar peças no Armário Real.',
};
export const MODE_NAME: Record<GameMode, string> = { tactical: 'MÃO TÁTICA', roulette: 'ROLETA REAL' };
export const MODE_DESC: Record<GameMode, string> = {
  tactical: 'Clássico: começas com 4 cartas, sacas 1 por turno (máx. 7), usas até 1 carta por turno e podes vender cartas por pontos.',
  roulette: 'Sem mão: em cada turno reveles 1 carta no baralho. Usa-a agora ou descarta-a por +1 ponto. Se passares o turno, perde-se.',
};

const DECK_DEF: [CardKind, number][] = [['x2', 6], ['x3', 3], ['swap', 3], ['block', 5], ['r2', 6], ['r4', 3]];
export const MAX_HAND = 7;
export const START_HAND = 4;
export const SELL_VALUE = 1;
/** Quantas cartas se podem vender por turno (baixa este valor para limitar a economia). */
export const MAX_SELLS_PER_TURN = 99;

function clone<T>(x: T): T { return JSON.parse(JSON.stringify(x)); }
function shuffle<T>(a: T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
function log(s: GameState, m: string) { s.log.push(m); if (s.log.length > 60) s.log.shift(); }
function setFx(s: GameState, kind: string) { s.fx = { id: s.fx.id + 1, kind }; }

export function initialBoard(): Board {
  const b: Board = Array(64).fill(null);
  const back: PT[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let i = 0; i < 8; i++) {
    b[i] = { t: back[i], c: 'b' }; b[8 + i] = { t: 'p', c: 'b' };
    b[48 + i] = { t: 'p', c: 'w' }; b[56 + i] = { t: back[i], c: 'w' };
  }
  return b;
}

export function newGame(names: [string, string], mode: GameMode = 'tactical'): GameState {
  const deck: Card[] = [];
  for (const [k, n] of DECK_DEF) for (let i = 0; i < n; i++) deck.push({ id: `${k}${i}`, k });
  const sh = shuffle(deck);
  const s: GameState = {
    mode, drawn: false, revealed: null, sells: 0,
    board: initialBoard(), turn: 'w', owner: { w: 0, b: 1 }, names,
    hands: mode === 'tactical' ? [sh.splice(0, START_HAND), sh.splice(0, START_HAND)] : [[], []],
    deck: sh, discard: [], points: [0, 0],
    movesLeft: 1, cardPlayed: false, castle: { K: true, Q: true, k: true, q: true }, ep: null,
    blocks: [], turnNo: 0, status: 'playing', winner: null, log: [], lastMove: null, fx: { id: 0, kind: 'none' },
  };
  beginTurn(s);
  return s;
}

/* ---------- consultas ---------- */
export const legalMoves = (s: GameState): Move[] => legal(s.board, s.turn, s.castle, s.ep, mkCtx(s.blocks));
export const inCheck = (s: GameState, c: Color) => {
  const k = kingSq(s.board, c);
  return k >= 0 && isAttacked(s.board, k, other(c), mkCtx(s.blocks));
};
export const canSpawnAt = (s: GameState, t: PT, sq: number) => canSpawn(s.board, s.turn, t, sq, mkCtx(s.blocks));

/** Casas iniciais livres (vazias e não bloqueadas) e casas onde invocar é legal (Rei seguro). */
export function spawnInfo(s: GameState, t: PT) {
  const ctx = mkCtx(s.blocks);
  const sqs = spawnSquares(s.turn, t);
  return {
    total: sqs.length,
    free: sqs.filter((q) => !s.board[q] && !ctx.walls.has(q)).length,
    legal: sqs.filter((q) => canSpawn(s.board, s.turn, t, q, ctx)).length,
  };
}

export function validBlock(s: GameState, sq: number): boolean {
  if (s.blocks.some((b) => b.sq === sq)) return false;
  const p = s.board[sq];
  return p ? p.c !== s.turn && p.t !== 'k' : true;
}

function hasSpawn(s: GameState, color: Color): boolean {
  const pts = s.points[s.owner[color]];
  const ctx = mkCtx(s.blocks);
  return (['p', 'n', 'b', 'r', 'q'] as PT[]).some((t) => COST[t] <= pts && spawnSquares(color, t).some((q) => canSpawn(s.board, color, t, q, ctx)));
}
function hasAnyAction(s: GameState, color: Color): boolean {
  return legal(s.board, color, s.castle, s.ep, mkCtx(s.blocks)).length > 0 || hasSpawn(s, color);
}

/* ---------- cartas: mão (tática) ou carta revelada (roleta) ---------- */
const getCard = (s: GameState, p: 0 | 1, idx: number): Card | null | undefined => (s.mode === 'roulette' ? s.revealed : s.hands[p][idx]);
function removeCard(s: GameState, p: 0 | 1, idx: number) { if (s.mode === 'roulette') s.revealed = null; else s.hands[p].splice(idx, 1); }
const gate = (s: GameState): string | null =>
  s.status !== 'playing' ? 'O jogo terminou.' : !s.drawn ? 'Primeiro toca no baralho para sacar a carta.' : null;

/* ---------- fluxo do turno ---------- */
function needsDraw(s: GameState): boolean {
  if (s.deck.length + s.discard.length === 0) return false;
  return s.mode === 'roulette' || s.hands[s.owner[s.turn]].length < MAX_HAND;
}

function beginTurn(s: GameState) {
  if (s.revealed) { s.discard.push(s.revealed); s.revealed = null; } // Roleta: carta não usada vai para o descarte
  s.turnNo++;
  s.blocks = s.blocks.filter((b) => b.exp >= s.turnNo);
  s.movesLeft = 1;
  s.cardPlayed = false;
  s.sells = 0;
  s.drawn = !needsDraw(s);
  const p = s.owner[s.turn];
  log(s, `T${s.turnNo} · ${s.names[p]} (${s.turn === 'w' ? 'Brancas' : 'Pretas'})`);
  if (!hasAnyAction(s, s.turn)) { // lances de xadrez ou invocações com os pontos que já tens; cartas não contam
    if (inCheck(s, s.turn)) {
      s.status = 'checkmate';
      s.winner = s.owner[other(s.turn)];
      log(s, `XEQUE-MATE! ${s.names[s.winner]} vence.`);
    } else {
      s.status = 'stalemate';
      log(s, 'Afogamento: empate.');
    }
    setFx(s, 'end');
  }
}

function afterAction(s: GameState, c: Color) {
  s.movesLeft--;
  const opp = other(c);
  const chk = inCheck(s, opp);
  if (chk) { setFx(s, 'check'); log(s, 'Xeque!'); }
  if (s.movesLeft > 0 && !chk && hasAnyAction(s, c)) return;
  if (s.movesLeft > 0 && chk) log(s, 'Xeque durante lances extras: turno termina.');
  s.turn = opp;
  beginTurn(s);
}

/* ---------- ações ---------- */
/** Tocar no baralho: saca 1 carta (tática) ou revela a carta da ronda (roleta). */
export function drawCard(s0: GameState): Res {
  if (s0.status !== 'playing') return { err: 'O jogo terminou.' };
  if (s0.drawn) return { err: 'Já sacaste neste turno.' };
  const s = clone(s0);
  const p = s.owner[s.turn];
  if (!s.deck.length) { s.deck = shuffle(s.discard); s.discard = []; }
  const c = s.deck.shift();
  if (c) { if (s.mode === 'roulette') s.revealed = c; else s.hands[p].push(c); }
  s.drawn = true;
  log(s, s.mode === 'roulette' && c ? `${s.names[p]} revelou ${CARD_NAME[c.k]}` : `${s.names[p]} sacou uma carta`);
  setFx(s, 'draw');
  return { s };
}

export function makeMove(s0: GameState, mv: Move): Res {
  const g = gate(s0);
  if (g) return { err: g };
  if (s0.movesLeft < 1) return { err: 'Não tens lances.' };
  const m = legalMoves(s0).find((x) => x.from === mv.from && x.to === mv.to && x.promo === mv.promo);
  if (!m) return { err: 'Lance ilegal.' };
  const s = clone(s0);
  const p = s.board[m.from]!;
  const cap = m.ep ? s.board[m.to + (p.c === 'w' ? 8 : -8)] : s.board[m.to];
  const CORNER: Record<number, 'K' | 'Q' | 'k' | 'q'> = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' };
  if (p.t === 'k') { if (p.c === 'w') { s.castle.K = false; s.castle.Q = false; } else { s.castle.k = false; s.castle.q = false; } }
  if (CORNER[m.from]) s.castle[CORNER[m.from]] = false;
  if (CORNER[m.to]) s.castle[CORNER[m.to]] = false;
  s.ep = p.t === 'p' && Math.abs(m.to - m.from) === 16 ? { sq: (m.from + m.to) / 2, c: p.c } : null;
  s.blocks = s.blocks.filter((b) => b.sq !== m.to);
  s.board = applyOnBoard(s.board, m);
  s.lastMove = { from: m.from, to: m.to };
  log(s, `${s.names[s.owner[p.c]]}: ${PNAME[p.t]} ${sqName(m.from)}${cap ? 'x' : '-'}${sqName(m.to)}${m.promo ? '=' + m.promo.toUpperCase() : ''}${m.castle ? ' (roque)' : ''}`);
  setFx(s, m.promo ? 'promo' : cap ? (cap.t === 'q' ? 'capq' : 'capture') : 'move');
  afterAction(s, p.c);
  return { s };
}

/** Joga uma carta; se isso deixar o jogador sem qualquer lance, o turno passa.
 *  `idx` = posição na mão (tática); ignorado na Roleta (usa a carta revelada). */
export function playCard(s0: GameState, idx: number, target?: number): Res {
  const r = applyCard(s0, idx, target);
  if (r.s && r.s.status === 'playing' && !hasAnyAction(r.s, r.s.turn)) {
    log(r.s, 'Sem lances possíveis: o turno passa.');
    r.s.turn = other(r.s.turn);
    beginTurn(r.s);
  }
  return r;
}

function applyCard(s0: GameState, idx: number, target?: number): Res {
  const g = gate(s0);
  if (g) return { err: g };
  if (s0.cardPlayed) return { err: 'Já usaste uma carta neste turno.' };
  const p = s0.owner[s0.turn];
  const card = getCard(s0, p, idx);
  if (!card) return { err: 'Não tens essa carta.' };
  const s = clone(s0);
  const me = s.turn;
  switch (card.k) {
    case 'x2': s.movesLeft += 1; break;
    case 'x3': s.movesLeft += 2; break;
    case 'r2': s.points[p] += 2; break;
    case 'r4': s.points[p] += 4; break;
    case 'block': {
      if (target == null) return { err: 'Escolhe um alvo.' };
      if (!validBlock(s, target)) return { err: 'Alvo inválido (Rei, peça tua ou casa já bloqueada).' };
      s.blocks.push({ sq: target, kind: s.board[target] ? 'piece' : 'square', exp: s.turnNo + 1 });
      break;
    }
    case 'swap': {
      if (inCheck(s, me)) return { err: 'Não podes trocar estando em xeque.' };
      s.owner = { w: s.owner.b, b: s.owner.w };
      s.turn = other(me);
      if (!hasAnyAction(s, s.turn)) return { err: 'Esse exército não teria lances.' };
      break;
    }
  }
  removeCard(s, p, idx);
  s.discard.push(card);
  s.cardPlayed = true;
  log(s, `${s.names[p]} jogou ${CARD_NAME[card.k]}`);
  setFx(s, card.k);
  return { s };
}

/** Vender / descartar uma carta por +1 Ponto de Reforço (não gasta lances nem conta como "carta usada"). */
export function sellCard(s0: GameState, idx: number): Res {
  const g = gate(s0);
  if (g) return { err: g };
  const p = s0.owner[s0.turn];
  const card = getCard(s0, p, idx);
  if (!card) return { err: 'Não tens essa carta.' };
  if (s0.sells >= MAX_SELLS_PER_TURN) return { err: 'Já vendeste o máximo de cartas neste turno.' };
  const s = clone(s0);
  removeCard(s, p, idx);
  s.discard.push(card);
  s.points[p] += SELL_VALUE;
  s.sells++;
  log(s, `${s.names[p]} ${s.mode === 'roulette' ? 'descartou' : 'vendeu'} ${CARD_NAME[card.k]} (+${SELL_VALUE}★)`);
  setFx(s, 'sell');
  return { s };
}

export function spawn(s0: GameState, t: PT, sq: number): Res {
  const g = gate(s0);
  if (g) return { err: g };
  if (s0.movesLeft < 1) return { err: 'Não tens lances.' };
  const p = s0.owner[s0.turn];
  if (s0.points[p] < COST[t]) return { err: 'Pontos de reforço insuficientes.' };
  if (!canSpawnAt(s0, t, sq)) return { err: 'Casa inicial inválida (ocupada, bloqueada ou deixa o Rei em xeque).' };
  const s = clone(s0);
  s.board[sq] = { t, c: s.turn };
  s.points[p] -= COST[t];
  s.ep = null;
  s.lastMove = { from: sq, to: sq };
  log(s, `${s.names[p]} invocou ${PNAME[t]} em ${sqName(sq)}`);
  setFx(s, 'spawn');
  afterAction(s, s0.turn);
  return { s };
}

export function resign(s0: GameState, player: 0 | 1): GameState {
  const s = clone(s0);
  s.status = 'resigned';
  s.winner = player === 0 ? 1 : 0;
  log(s, `${s.names[player]} desistiu.`);
  setFx(s, 'end');
  return s;
}
