import { get, onDisconnect, onValue, ref, set, update } from 'firebase/database';
import { db } from '../../firebaseConfig';
import type { GameMode, GameState } from '../engine/types';

export interface RoomData {
  mode?: GameMode; host: string; hostName: string; guest?: string; guestName?: string;
  status: 'waiting' | 'playing' | 'over'; turnUid?: string;
  state?: string; resigned?: string; presence?: Record<string, boolean>;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 5 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
const roomRef = (code: string) => ref(db, `rooms/${code}`);

export async function createRoom(uid: string, name: string, mode: GameMode = 'tactical'): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const code = genCode();
    if ((await get(roomRef(code))).exists()) continue;
    await set(roomRef(code), { host: uid, hostName: name, status: 'waiting', turnUid: uid, mode });
    return code;
  }
  throw new Error('Não foi possível criar a sala. Tenta de novo.');
}

/** Entra numa sala (ou volta a uma sala onde já estavas). Devolve o índice do jogador: 0 = anfitrião, 1 = convidado. */
export async function joinRoom(code: string, uid: string, name: string): Promise<0 | 1> {
  if (!/^[A-Z0-9]{5}$/.test(code)) throw new Error('O código tem 5 letras/números.');
  const snap = await get(roomRef(code));
  if (!snap.exists()) throw new Error('Sala não encontrada.');
  const r = snap.val() as RoomData;
  if (r.host === uid) return 0;
  if (r.guest === uid) return 1;
  if (r.guest) throw new Error('A sala já está cheia.');
  await update(roomRef(code), { guest: uid, guestName: name });
  return 1;
}

export function subscribeRoom(code: string, cb: (d: RoomData | null) => void) {
  return onValue(roomRef(code), (s) => cb(s.exists() ? (s.val() as RoomData) : null));
}

/** O estado vai como string JSON (o RTDB apaga arrays vazios e nulls). Só quem tem o turno pode escrever. */
export function pushState(code: string, s: GameState, uids: [string, string]) {
  return update(roomRef(code), {
    state: JSON.stringify(s),
    turnUid: uids[s.owner[s.turn]],
    status: s.status === 'playing' ? 'playing' : 'over',
  });
}

export const startGame = (code: string, s: GameState, hostUid: string) =>
  update(roomRef(code), { state: JSON.stringify(s), turnUid: hostUid, status: 'playing' });

export const resignRoom = (code: string, uid: string) => set(ref(db, `rooms/${code}/resigned`), uid);

/** Presença + reconexão: ao voltar a ligar, volta a marcar-se online. */
export function trackPresence(code: string, uid: string) {
  const pr = ref(db, `rooms/${code}/presence/${uid}`);
  const un = onValue(ref(db, '.info/connected'), (s) => {
    if (s.val() === true) { onDisconnect(pr).set(false); set(pr, true).catch(() => {}); }
  });
  return () => { un(); set(pr, false).catch(() => {}); };
}
