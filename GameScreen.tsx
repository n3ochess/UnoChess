import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, Modal, Platform, ScrollView, View, Pressable, useWindowDimensions } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { goOnline } from 'firebase/database';
import { db } from '../../firebaseConfig';
import { C, CARD_COL } from '../ui/theme';
import { PieceSprite, PxButton, PxPanel, PxText, Sheet } from '../ui/Pixel';
import BoardView from '../ui/Board';
import { Banner, Burst, Flash, Float, FlipReveal, Glow } from '../ui/Effects';
import { CardView, DeckPile, Hand } from '../ui/Cards';
import RoyalCabinet from '../ui/RoyalCabinet';
import HowToPlay from './HowToPlay';
import {
  CARD_DESC, CARD_NAME, MODE_NAME, PNAME, SELL_VALUE, canSpawnAt, drawCard, inCheck, kingSq, legalMoves, makeMove, newGame, playCard,
  resign, sellCard, spawn, validBlock,
} from '../engine/gameEngine';
import type { CardKind, Color, GameMode, GameState, Move, PT, Res } from '../engine/types';
import { play, isMuted, setMuted } from '../audio/sfx';
import { RoomData, pushState, resignRoom, startGame, subscribeRoom, trackPresence } from '../services/online';
import type { Me } from './MenuScreen';

interface Props { mode: 'local' | 'online'; cardMode?: GameMode; me: Me; code?: string; myIdx?: 0 | 1; onExit: () => void }
type Target = null | { kind: 'block'; idx: number } | { kind: 'spawn'; t: PT };

const FXB: Record<string, { t: string; c: string }> = {
  x2: { t: '2x LANCES!', c: CARD_COL.x2 }, x3: { t: 'TRIPLO LANCE!', c: CARD_COL.x3 }, swap: { t: 'TROCA!', c: CARD_COL.swap },
  block: { t: 'BLOQUEADO!', c: CARD_COL.block }, r2: { t: '+2 REFORÇO', c: CARD_COL.r2 }, r4: { t: '+4 REFORÇO!', c: CARD_COL.r4 },
  check: { t: 'XEQUE!', c: C.red }, capq: { t: 'DAMA CAPTURADA!', c: C.red }, promo: { t: 'PROMOÇÃO!', c: '#c28a00' },
};

/** "Pop" de escala sempre que `k` muda (indicador de turno). */
function Pop({ k, children }: { k: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0.88)).current;
  useEffect(() => { v.setValue(0.88); Animated.spring(v, { toValue: 1, friction: 4, useNativeDriver: true }).start(); }, [k]);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}

function PlayerBar({ S, idx, active, children }: { S: GameState; idx: 0 | 1; active: boolean; children?: React.ReactNode }) {
  const col: Color = S.owner.w === idx ? 'w' : 'b';
  return (
    <PxPanel color={active ? C.panel2 : C.panel} pad={4} style={{ marginHorizontal: 8, marginVertical: 3 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: col === 'w' ? C.dk : '#3b3567', borderWidth: 2, borderColor: C.outline, marginRight: 8 }}><PieceSprite t="k" c={col} size={36} /></View>
        <View style={{ flex: 1, minWidth: 96 }}>
          <PxText numberOfLines={1} style={{ fontSize: 13 }}>{S.names[idx]}</PxText>
          <PxText style={{ fontSize: 10, color: C.dim }}>{col === 'w' ? 'BRANCAS' : 'PRETAS'}{S.mode === 'tactical' ? ` · CARTAS ${S.hands[idx].length}` : ''}</PxText>
        </View>
        <PxText style={{ fontSize: 13, color: C.acc }}>★{S.points[idx]}</PxText>
        {active && <PxText style={{ fontSize: 13, marginLeft: 8, color: C.green }}>LANCES {S.movesLeft}</PxText>}
        {children}
      </View>
    </PxPanel>
  );
}

export default function GameScreen({ mode, cardMode = 'tactical', me, code, myIdx = 0, onExit }: Props) {
  const { width, height } = useWindowDimensions();
  const [S, setS] = useState<GameState | null>(() => (mode === 'local' ? newGame(['Jogador 1', 'Jogador 2'], cardMode) : null));
  const [room, setRoom] = useState<RoomData | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [selCard, setSelCard] = useState<number | null>(null);
  const [target, setTarget] = useState<Target>(null);
  const [promo, setPromo] = useState<Move[] | null>(null);
  const [modal, setModal] = useState<null | 'shop' | 'log' | 'how' | 'menu' | 'discard'>(null);
  const [toast, setToast] = useState('');
  const [auto, setAuto] = useState(false);
  const [flip, setFlip] = useState(false);
  const [muted, setM] = useState(isMuted());
  const [burst, setBurst] = useState({ id: 0, color: '#fff' });
  const [banner, setBanner] = useState({ id: 0, text: '', color: C.acc });
  const [flash, setFlash] = useState({ id: 0, color: '#fff' });
  const [turnFlash, setTurnFlash] = useState({ id: 0, color: '#fff' });
  const [big, setBig] = useState(0);
  const [sellFx, setSellFx] = useState(0);
  const [spawnFx, setSpawnFx] = useState({ id: 0, sq: 0 });
  const [cardFlip, setCardFlip] = useState<{ id: number; k: CardKind | null }>({ id: 0, k: null });
  const [overReady, setOverReady] = useState(false);
  const angle = useRef(new Animated.Value(0)).current;
  const shake = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const seen = useRef<number | null>(null);
  const prevTurn = useRef<number | null>(null);
  const toastT = useRef<any>(null);

  const say = (m: string) => { setToast(m); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(''), 2300); };

  // pulsação partilhada (baralho, casas de invocação/bloqueio)
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 650, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, []);

  /* ---------- online ---------- */
  useEffect(() => {
    if (mode !== 'online' || !code) return;
    const un = subscribeRoom(code, (d) => { setRoom(d); if (d?.state) setS(JSON.parse(d.state)); });
    const un2 = trackPresence(code, me.uid);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') goOnline(db); });
    return () => { un(); un2(); sub.remove(); };
  }, [code]);
  useEffect(() => {
    if (mode === 'online' && code && room && room.guest && !room.state && myIdx === 0) {
      startGame(code, newGame([room.hostName, room.guestName || 'Convidado'], room.mode || 'tactical'), room.host).catch(() => {});
    }
  }, [room?.guest, room?.state]);

  /* ---------- derivados ---------- */
  const rm = S?.mode === 'roulette';
  const mover = S ? S.owner[S.turn] : 0;
  const viewIdx: 0 | 1 = mode === 'local' ? mover : myIdx; // local: mostra a mão de quem joga (sem ecrã de tapar)
  const viewColor: Color = S && S.owner.w === viewIdx ? 'w' : 'b';
  const flipped = mode === 'local' && !auto ? flip : viewColor === 'b';
  const resignedBy = room?.resigned;
  const canAct = !!S && S.status === 'playing' && !resignedBy && (mode === 'local' || mover === myIdx);
  const canPlay = canAct && !!S?.drawn;
  const moves = useMemo(() => (S && S.status === 'playing' ? legalMoves(S) : []), [S]);
  const tSet = useMemo(() => new Set(sel != null ? moves.filter((m) => m.from === sel).map((m) => m.to) : []), [moves, sel]);
  const pickSet = useMemo(() => {
    const st = new Set<number>();
    if (!S || !target) return st;
    for (let i = 0; i < 64; i++) if (target.kind === 'block' ? validBlock(S, i) : canSpawnAt(S, target.t, i)) st.add(i);
    return st;
  }, [S, target]);

  useEffect(() => { Animated.spring(angle, { toValue: flipped ? 180 : 0, friction: 7, tension: 40, useNativeDriver: true }).start(); }, [flipped]);
  useEffect(() => { setSel(null); setSelCard(null); setTarget(null); setPromo(null); }, [S?.turnNo, S?.turn]);

  // indicador de turno: clarão suave
  useEffect(() => {
    if (!S) return;
    if (prevTurn.current !== null && prevTurn.current !== S.turnNo && S.status === 'playing') {
      setTurnFlash({ id: S.turnNo, color: S.turn === 'w' ? '#ffffff' : '#8576cf' });
    }
    prevTurn.current = S.turnNo;
  }, [S?.turnNo]);

  // efeitos visuais/sonoros guiados por S.fx (iguais nos dois dispositivos online)
  useEffect(() => {
    if (!S) return;
    if (seen.current === null) { seen.current = S.fx.id; return; }
    if (S.fx.id === seen.current) return;
    seen.current = S.fx.id;
    const k = S.fx.kind;
    if (k === 'draw') {
      play('draw');
      const m = S.owner[S.turn];
      const ck = S.mode === 'roulette' ? S.revealed?.k : mode === 'local' || m === myIdx ? S.hands[m][S.hands[m].length - 1]?.k : undefined;
      if (ck) setCardFlip({ id: S.fx.id, k: ck });
      return;
    }
    if (k === 'sell') { play('sell'); setSellFx(S.fx.id); return; }
    const mate = k === 'end' && S.status === 'checkmate';
    const seq = mate ? [16, -16, 13, -13, 10, -10, 7, -7, 4, -4, 0] : [9, -9, 6, -6, 3, 0];
    if (['x3', 'swap', 'r4', 'block', 'capq', 'promo', 'end'].includes(k)) {
      Animated.sequence(seq.map((v) => Animated.timing(shake, { toValue: v, duration: 45, useNativeDriver: true }))).start();
    }
    if (k === 'spawn') { setSpawnFx({ id: S.fx.id, sq: S.lastMove ? S.lastMove.to : 0 }); setFlash({ id: S.fx.id, color: '#ffd34d' }); }
    const bc = k === 'capture' || k === 'capq' ? C.red : k === 'spawn' ? '#ffd34d' : k === 'check' ? '#ffffff' : k === 'promo' || mate ? C.acc : CARD_COL[k];
    if (bc) setBurst({ id: S.fx.id, color: bc });
    const b = mate ? { t: 'XEQUE-MATE!', c: '#c28a00' } : k === 'end' ? (S.status === 'stalemate' ? { t: 'AFOGAMENTO', c: '#6b5aa0' } : null) : FXB[k];
    if (b) setBanner({ id: S.fx.id, text: b.t, color: b.c });
    const fl = mate || k === 'check' || k === 'capq' ? C.red : ['x3', 'swap', 'r4', 'block', 'promo'].includes(k) ? (CARD_COL[k] || C.acc) : null;
    if (fl) setFlash({ id: S.fx.id, color: fl });
    if (mate) setBig(S.fx.id);
    const SND: Record<string, string> = { capq: 'capture', promo: 'spawn' };
    if (k === 'end') play(S.status === 'stalemate' ? 'stalemate' : 'win'); else play(SND[k] ?? k);
    if (k === 'swap') {
      say(`Agora controlas as ${viewColor === 'w' ? 'BRANCAS' : 'PRETAS'}.`);
      if (mode === 'local' && !auto) setFlip((f) => !f); // gira o tabuleiro na troca
    }
  }, [S?.fx.id]);

  const overKey = S && (resignedBy || S.status !== 'playing') ? S.status + (resignedBy || '') : '';
  useEffect(() => {
    if (!overKey) { setOverReady(false); return; }
    const tm = setTimeout(() => setOverReady(true), S?.status === 'checkmate' ? 2400 : 500); // deixa o xeque-mate "respirar"
    return () => clearTimeout(tm);
  }, [overKey]);

  /* ---------- ações ---------- */
  const commit = (r: Res): boolean => {
    if (r.err || !r.s) { play('error'); say(r.err || 'Erro.'); return false; }
    setS(r.s);
    if (mode === 'online' && code && room?.guest) pushState(code, r.s, [room.host, room.guest]).catch(() => say('Sem ligação: a tentar sincronizar…'));
    return true;
  };
  const doMove = (m: Move) => { setPromo(null); setSel(null); commit(makeMove(S!, m)); };
  const draw = () => { if (S && canAct && !S.drawn) commit(drawCard(S)); };
  const cardIdx = rm ? -1 : selCard;

  const onSquare = (sq: number) => {
    if (!S || !canAct) return;
    if (!S.drawn) { play('error'); say('Primeiro toca no baralho para sacar a carta.'); return; }
    if (target) {
      if (!pickSet.has(sq)) return;
      const ok = commit(target.kind === 'block' ? playCard(S, target.idx, sq) : spawn(S, target.t, sq));
      if (ok) { setTarget(null); setSelCard(null); }
      return;
    }
    if (sel != null) {
      const ms = moves.filter((m) => m.from === sel && m.to === sq);
      if (ms.length === 1) return doMove(ms[0]);
      if (ms.length > 1) return setPromo(ms);
    }
    const p = S.board[sq];
    setSel(p && p.c === S.turn && S.movesLeft > 0 && sq !== sel ? sq : null);
  };

  const useCard = () => {
    if (!S || cardIdx == null) return;
    const k = rm ? S.revealed?.k : S.hands[viewIdx][cardIdx]?.k;
    if (!k) return;
    if (k === 'block') { setTarget({ kind: 'block', idx: cardIdx }); setSel(null); return; }
    if (commit(playCard(S, cardIdx))) setSelCard(null);
  };
  const sell = () => { if (S && cardIdx != null && commit(sellCard(S, cardIdx))) setSelCard(null); };

  const doResign = () => {
    setModal(null);
    if (mode === 'local') setS(resign(S!, mover));
    else if (code) resignRoom(code, me.uid).catch(() => {});
  };

  /* ---------- lobby online ---------- */
  if (!S) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: 20 }}>
        <PxPanel pad={16}>
          <View style={{ alignItems: 'center' }}>
            <PxText style={{ color: C.dim }}>SALA PRIVADA · {room?.mode ? MODE_NAME[room.mode] : '…'}</PxText>
            <PxText style={{ fontSize: 40, color: C.acc, letterSpacing: 6, marginVertical: 10 }}>{code}</PxText>
            <PxButton small label="COPIAR CÓDIGO" color={C.blue} onPress={() => { Clipboard.setStringAsync(code || ''); say('Código copiado!'); }} />
            <PxText style={{ marginVertical: 14, fontSize: 12, textAlign: 'center' }}>
              {room && !room.guest ? 'À espera do adversário…' : 'A iniciar a partida…'}
            </PxText>
            <PxButton small label="VOLTAR" color={C.red} onPress={onExit} />
            {!!toast && <PxText style={{ marginTop: 10, fontSize: 12, color: C.green }}>{toast}</PxText>}
          </View>
        </PxPanel>
      </View>
    );
  }

  const wide = width >= 820;
  const sideW = wide ? 116 : width < 360 ? 62 : 72;
  const bs = Math.max(220, Math.min(width - sideW - 40, height - (wide ? 380 : 470), 660));
  const sqSize = bs / 8;
  const posOf = (sq: number) => { let r = sq >> 3, c = sq & 7; if (flipped) { r = 7 - r; c = 7 - c; } return { x: (c + 0.5) * sqSize, y: (r + 0.5) * sqSize }; };
  const sp = posOf(spawnFx.sq);
  const checkSq = (S.status === 'playing' || S.status === 'checkmate') && inCheck(S, S.turn) ? kingSq(S.board, S.turn) : -1;
  const oppIdx: 0 | 1 = viewIdx === 0 ? 1 : 0;
  const oppOffline = mode === 'online' && room?.presence && room.guest && room.presence[myIdx === 0 ? room.guest : room.host] === false;
  const hand = S.hands[viewIdx];
  const card = rm ? S.revealed : selCard != null ? hand[selCard] : undefined;
  const myTurnHere = mode === 'local' || mover === myIdx;
  const inChk = S.status === 'playing' && inCheck(S, S.turn);

  const guide = ((): { t: string; c: string } => {
    if (S.status !== 'playing' || resignedBy) return { t: 'Partida terminada', c: C.dim };
    if (!myTurnHere) return { t: `Turno de ${S.names[mover]}…`, c: C.dim };
    if (!S.drawn) return { t: rm ? 'Toca no BARALHO para revelar a carta desta ronda' : 'Toca no BARALHO para sacar uma carta', c: C.acc };
    if (target?.kind === 'block') return { t: 'Modo Bloqueio: toca numa peça inimiga ou casa vazia (a vermelho)', c: C.red };
    if (target?.kind === 'spawn') return { t: 'Armário Real: toca numa casa dourada para invocar', c: '#ffd34d' };
    if (sel != null) return { t: 'Escolhe o destino: casas marcadas', c: C.green };
    if (inChk) return { t: 'XEQUE! Defende o teu Rei', c: C.red };
    const who = mode === 'local' ? `Vez de ${S.names[mover]}` : 'A tua vez';
    return { t: `${who}: ${rm ? 'USA ou DESCARTA a carta' : 'usa/vende uma carta'} ou move uma peça${S.movesLeft > 1 ? ` · ${S.movesLeft} lances` : ''}`, c: C.ink };
  })();

  const preview = (k: CardKind) =>
    k === 'x2' ? `Lances neste turno: ${S.movesLeft} → ${S.movesLeft + 1}`
    : k === 'x3' ? `Lances neste turno: ${S.movesLeft} → ${S.movesLeft + 2}`
    : k === 'r2' ? `Pontos: ${S.points[viewIdx]} → ${S.points[viewIdx] + 2}`
    : k === 'r4' ? `Pontos: ${S.points[viewIdx]} → ${S.points[viewIdx] + 4}`
    : k === 'swap' ? `Passas a controlar as ${viewColor === 'w' ? 'PRETAS' : 'BRANCAS'}.`
    : 'Escolhe o alvo no tabuleiro.';
  const useReason = card ? (S.cardPlayed ? 'Já usaste uma carta neste turno' : card.k === 'swap' && inChk ? 'Não podes trocar estando em xeque' : null) : null;

  const over = (() => {
    if (resignedBy && room) return { t: 'DESISTÊNCIA', s: `${S.names[resignedBy === room.host ? 1 : 0]} vence!` };
    if (S.status === 'checkmate') return { t: 'XEQUE-MATE!', s: `${S.names[S.winner!]} vence!` };
    if (S.status === 'resigned') return { t: 'DESISTÊNCIA', s: `${S.names[S.winner!]} vence!` };
    if (S.status === 'stalemate') return { t: 'AFOGAMENTO', s: 'A partida termina empatada.' };
    return null;
  })();

  const stripBg = S.turn === 'w' ? '#cecece' : '#5b4ca3';
  const stripFg = S.turn === 'w' ? C.outline : '#ffffff';

  return (
    <Animated.View
      style={[
        { flex: 1, backgroundColor: C.bg, transform: [{ translateX: shake }] },
        Platform.OS === 'web' ? ({ backgroundImage: 'radial-gradient(circle at 50% 30%, #35315a 0%, #14121f 65%)' } as any) : null,
      ]}
    >
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ width: '100%', maxWidth: 1100, alignSelf: 'center', flexGrow: 1, paddingBottom: 20 }}>
        {/* cabeçalho */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, paddingVertical: 5 }}>
          <PxButton small label="?" color={C.blue} onPress={() => setModal('how')} />
          <View style={{ alignItems: 'center', flex: 1, paddingHorizontal: 4 }}>
            <PxText numberOfLines={2} style={{ fontSize: 10, textAlign: 'center' }}>TURNO {S.turnNo} · {MODE_NAME[S.mode]}{mode === 'online' ? ` · ${code}` : ''}</PxText>
            {oppOffline && <PxText style={{ fontSize: 10, color: C.red }}>ADVERSÁRIO OFFLINE</PxText>}
          </View>
          <View style={{ flexDirection: 'row', flexShrink: 0 }}>
            {mode === 'local' && <><PxButton small label="GIRAR" color={C.acc} onPress={() => { setAuto(false); setFlip(!flip); }} /><View style={{ width: 4 }} /></>}
            <PxButton small label="LOG" color={C.panel2} onPress={() => setModal('log')} />
            <View style={{ width: 4 }} />
            <PxButton small label="MENU" color={C.red} onPress={() => setModal('menu')} />
          </View>
        </View>

        {/* indicador de turno + barra de orientação */}
        <Pop k={S.turnNo}>
          <PxPanel color={stripBg} pad={5} style={{ marginHorizontal: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <PieceSprite t="k" c={S.turn} size={22} />
              <PxText numberOfLines={1} style={{ marginLeft: 8, flexShrink: 1, fontSize: 13, color: stripFg, textShadowColor: S.turn === 'w' ? 'rgba(255,255,255,0.4)' : C.outline }}>
                VEZ DE {S.names[mover].toUpperCase()} · {S.turn === 'w' ? 'BRANCAS' : 'PRETAS'}
              </PxText>
            </View>
          </PxPanel>
        </Pop>
        <View style={{ marginHorizontal: 8, marginTop: 3, marginBottom: 2, minHeight: 30, justifyContent: 'center' }}>
          <PxText style={{ fontSize: 12, textAlign: 'center', color: guide.c }}>{guide.t}</PxText>
        </View>

        <PlayerBar S={S} idx={oppIdx} active={mover === oppIdx} />

        {/* tabuleiro ao centro, baralho/descarte ao lado */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-start' }}>
          <View style={Platform.OS === 'web' ? ({ boxShadow: '0 10px 0 #07050d, 0 0 60px rgba(160,150,255,0.18)' } as any) : undefined}>
            <BoardView
              board={S.board} size={bs} angle={angle} selected={sel} targets={target ? pickSet : tSet}
              lastMove={S.lastMove} checkSq={checkSq} blocks={S.blocks} onPress={onSquare}
              pick={target ? target.kind : null} ghost={target?.kind === 'spawn' ? { t: target.t, c: S.turn } : null} pulse={pulse}
            />
            <View pointerEvents="none" style={{ position: 'absolute', left: 7, top: 7, width: bs, height: bs }}>
              <Burst trigger={burst.id} color={burst.color} size={bs} />
              <Burst trigger={big} color={C.acc} size={bs} count={70} spread={1.7} />
              <Glow trigger={spawnFx.id} x={sp.x} y={sp.y} s={sqSize} color="#ffd34d" />
              <Burst trigger={spawnFx.id} color="#ffd34d" size={bs} count={22} spread={0.5} cx={sp.x} cy={sp.y} />
              <Burst trigger={sellFx} color="#ffd34d" size={bs} count={26} spread={0.7} cx={bs + 14 + sideW / 2} cy={bs * 0.72} />
              <Float trigger={sellFx} text={`+${SELL_VALUE} ★`} color="#ffd34d" x={bs + 4} y={bs * 0.6} />
              <FlipReveal trigger={cardFlip.id} k={cardFlip.k} w={Math.min(96, bs * 0.3)} />
            </View>
            {!!toast && (
              <View pointerEvents="none" style={{ position: 'absolute', left: 14, right: 14, top: bs * 0.78 }}>
                <PxPanel color={C.outline} pad={6}><PxText style={{ textAlign: 'center', fontSize: 13, color: C.acc }}>{toast}</PxText></PxPanel>
              </View>
            )}
          </View>
          <View style={{ width: sideW, marginLeft: 12, alignItems: 'center' }}>
            <DeckPile
              deck={S.deck.length} top={S.discard[S.discard.length - 1]} discardCount={S.discard.length} w={sideW - 22}
              canDraw={canAct && !S.drawn && S.status === 'playing'} pulse={pulse} onDraw={draw} onDiscard={() => setModal('discard')}
            />
          </View>
        </View>

        <PlayerBar S={S} idx={viewIdx} active={mover === viewIdx}>
          <View style={{ marginLeft: 8 }}>
            <PxButton small label="ARMÁRIO" color="#c9962a" disabled={!canPlay || S.movesLeft < 1} onPress={() => setModal('shop')} />
          </View>
        </PlayerBar>

        {/* alvo / carta */}
        {target ? (
          <PxPanel color={C.panel2} pad={8} style={{ marginHorizontal: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <PxText style={{ flex: 1, fontSize: 12 }}>
                {target.kind === 'block' ? 'BLOQUEIO: toca num alvo a vermelho.' : `INVOCAR ${PNAME[target.t].toUpperCase()}: toca numa casa dourada.`}
              </PxText>
              <PxButton small label="CANCELAR" color={C.red} onPress={() => setTarget(null)} />
            </View>
          </PxPanel>
        ) : card ? (
          <PxPanel color={C.panel2} pad={8} style={{ marginHorizontal: 8 }}>
            <View style={{ flexDirection: 'row' }}>
              {rm && <View style={{ marginRight: 14, marginTop: 4 }}><CardView k={card.k} w={64} /></View>}
              <View style={{ flex: 1 }}>
                <PxText style={{ color: CARD_COL[card.k], fontSize: 13 }}>{CARD_NAME[card.k]}</PxText>
                <PxText style={{ fontSize: 11 }}>{CARD_DESC[card.k]}</PxText>
                <PxText style={{ fontSize: 11, color: C.acc, marginTop: 2 }}>{preview(card.k)}</PxText>
                {!!useReason && <PxText style={{ fontSize: 10, color: C.red, marginTop: 2 }}>{useReason}</PxText>}
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
              <View style={{ flexGrow: 1, flexBasis: 130, marginRight: 6, marginBottom: 4 }}><PxButton small label={rm ? 'USAR AGORA' : 'USAR CARTA'} disabled={!canPlay || !!useReason} onPress={useCard} /></View>
              <View style={{ flexGrow: 1, flexBasis: 130, marginRight: rm ? 0 : 6, marginBottom: 4 }}><PxButton small color="#c9962a" label={rm ? `DESCARTAR +${SELL_VALUE} PONTO` : `VENDER (+${SELL_VALUE} PONTO)`} disabled={!canPlay} onPress={sell} /></View>
              {!rm && <PxButton small label="X" color={C.red} onPress={() => setSelCard(null)} />}
            </View>
          </PxPanel>
        ) : rm ? (
          <PxText style={{ textAlign: 'center', fontSize: 11, color: C.dim, marginVertical: 6 }}>
            {S.drawn ? 'Carta da ronda já resolvida' : 'Sem carta revelada: toca no baralho'}
          </PxText>
        ) : null}

        {!rm && <Hand cards={hand} sel={selCard} dim={!canPlay || S.cardPlayed} onSel={(i) => { play('click'); setSelCard(i === selCard ? null : i); }} />}
      </ScrollView>

      {/* ---------- modais ---------- */}
      <RoyalCabinet
        visible={modal === 'shop'} S={S} viewIdx={viewIdx} canAct={canPlay} onClose={() => setModal(null)}
        onPick={(t) => { setModal(null); setSel(null); setTarget({ kind: 'spawn', t }); }}
      />

      <Modal transparent visible={!!promo} animationType="fade" onRequestClose={() => setPromo(null)}>
        <Sheet>
          <PxText style={{ color: C.acc, marginBottom: 10 }}>PROMOÇÃO — escolhe a peça</PxText>
          <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
            {promo?.map((m) => (
              <Pressable key={m.promo} onPress={() => doMove(m)}>
                <PxPanel color={C.panel2} pad={4}><PieceSprite t={m.promo!} c={S.turn} size={52} /></PxPanel>
              </Pressable>
            ))}
          </View>
        </Sheet>
      </Modal>

      <Modal transparent visible={modal === 'discard'} animationType="fade" onRequestClose={() => setModal(null)}>
        <Sheet>
          <PxText style={{ color: C.acc, marginBottom: 6 }}>PILHA DE DESCARTE · {S.discard.length}</PxText>
          <ScrollView style={{ maxHeight: height * 0.45 }}>
            {S.discard.length === 0 ? <PxText style={{ fontSize: 12, color: C.dim }}>Ainda não há cartas descartadas.</PxText> : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingLeft: 4 }}>
                {[...S.discard].reverse().map((c, i) => <View key={c.id + i} style={{ margin: 3 }}><CardView k={c.k} w={50} /></View>)}
              </View>
            )}
          </ScrollView>
          <PxText style={{ fontSize: 10, color: C.dim, marginVertical: 8 }}>A mais recente está primeiro. Se o baralho acabar, o descarte é baralhado e volta ao monte.</PxText>
          <PxButton small label="FECHAR" color={C.red} onPress={() => setModal(null)} />
        </Sheet>
      </Modal>

      <Modal transparent visible={modal === 'log'} animationType="fade" onRequestClose={() => setModal(null)}>
        <Sheet>
          <PxText style={{ color: C.acc, marginBottom: 6 }}>HISTÓRICO</PxText>
          <ScrollView style={{ maxHeight: height * 0.5 }}>
            {[...S.log].reverse().map((l, i) => <PxText key={i} style={{ fontSize: 12, marginBottom: 3 }}>{l}</PxText>)}
          </ScrollView>
          <View style={{ height: 8 }} />
          <PxButton small label="FECHAR" color={C.red} onPress={() => setModal(null)} />
        </Sheet>
      </Modal>

      <Modal transparent visible={modal === 'menu'} animationType="fade" onRequestClose={() => setModal(null)}>
        <Sheet>
          <PxText style={{ color: C.acc, marginBottom: 10 }}>PAUSA</PxText>
          <PxButton label="CONTINUAR" color={C.green} onPress={() => setModal(null)} />
          <View style={{ height: 8 }} />
          <PxButton small color={C.panel2} label={muted ? 'SOM: DESLIGADO' : 'SOM: LIGADO'} onPress={() => { setMuted(!muted); setM(!muted); }} />
          {mode === 'local' && (
            <>
              <View style={{ height: 8 }} />
              <PxButton small color={C.panel2} label={auto ? 'ROTAÇÃO AUTOMÁTICA: SIM' : 'ROTAÇÃO AUTOMÁTICA: NÃO'} onPress={() => setAuto(!auto)} />
            </>
          )}
          <View style={{ height: 8 }} />
          {S.status === 'playing' && !resignedBy && <><PxButton label="DESISTIR" color={C.red} onPress={doResign} /><View style={{ height: 8 }} /></>}
          <PxButton label="SAIR PARA O MENU" color={C.panel2} onPress={onExit} />
        </Sheet>
      </Modal>

      {/* O guia abre por cima sem desmontar o jogo: o estado é preservado */}
      <Modal visible={modal === 'how'} animationType="slide" onRequestClose={() => setModal(null)}>
        <HowToPlay onClose={() => setModal(null)} />
      </Modal>

      {over && overReady && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(8,6,16,0.9)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <PxText style={{ fontSize: 30, color: C.acc, textAlign: 'center' }}>{over.t}</PxText>
          <PxText style={{ fontSize: 18, textAlign: 'center', marginVertical: 14 }}>{over.s}</PxText>
          <PxButton label="VOLTAR AO MENU" onPress={onExit} />
        </View>
      )}

      <Flash trigger={turnFlash.id} color={turnFlash.color} peak={0.12} />
      <Flash trigger={flash.id} color={flash.color} />
      <Banner trigger={banner.id} text={banner.text} color={banner.color} />
    </Animated.View>
  );
}
