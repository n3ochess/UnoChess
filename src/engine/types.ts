export type Color = 'w' | 'b';
export type PT = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export interface Piece { t: PT; c: Color }
/** 64 casas; índice = linha*8 + coluna; linha 0 = rank 8 (topo na vista das Brancas) */
export type Board = (Piece | null)[];

export type CardKind = 'x2' | 'x3' | 'swap' | 'block' | 'r2' | 'r4';
export interface Card { id: string; k: CardKind }
/** tactical = mão de cartas (clássico) · roulette = 1 carta revelada por ronda */
export type GameMode = 'tactical' | 'roulette';

export interface Move { from: number; to: number; promo?: PT; ep?: boolean; castle?: 'K' | 'Q' }
export interface Block { sq: number; kind: 'piece' | 'square'; exp: number }
export interface Castle { K: boolean; Q: boolean; k: boolean; q: boolean }
export interface EP { sq: number; c: Color }

export interface GameState {
  mode: GameMode;
  drawn: boolean;                    // já sacou/revelou carta neste turno?
  revealed: Card | null;             // Roleta Real: carta revelada desta ronda
  sells: number;                     // cartas vendidas neste turno
  board: Board;
  turn: Color;                       // cor que joga agora
  owner: Record<Color, 0 | 1>;       // que jogador controla cada cor
  names: [string, string];
  hands: [Card[], Card[]];
  deck: Card[];
  discard: Card[];
  points: [number, number];          // pontos de reforço por jogador
  movesLeft: number;
  cardPlayed: boolean;
  castle: Castle;
  ep: EP | null;
  blocks: Block[];
  turnNo: number;
  status: 'playing' | 'checkmate' | 'stalemate' | 'resigned';
  winner: 0 | 1 | null;
  log: string[];
  lastMove: { from: number; to: number } | null;
  fx: { id: number; kind: string };  // evento visual/sonoro (sincronizado online)
}

export interface Res { s?: GameState; err?: string }
