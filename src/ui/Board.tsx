import React from 'react';
import { Animated, Pressable, View } from 'react-native';
import { C } from './theme';
import { Icon, PieceSprite } from './Pixel';
import type { Block, Board, Color, PT } from '../engine/types';

interface Props {
  board: Board; size: number; angle: Animated.Value;
  selected: number | null; targets: Set<number>;
  lastMove: { from: number; to: number } | null; checkSq: number; blocks: Block[];
  onPress: (sq: number) => void;
  /** modo de escolha de alvo: casas douradas (invocar) ou vermelhas (bloquear), a pulsar */
  pick: null | 'spawn' | 'block'; ghost: { t: PT; c: Color } | null; pulse: Animated.Value;
}

/** O tabuleiro está sempre desenhado na vista das Brancas; "virar" = rotação animada de 180º
 *  (as peças contra-rodam para ficarem sempre direitas). */
export default function BoardView(p: Props) {
  const sq = p.size / 8;
  const rot = p.angle.interpolate({ inputRange: [0, 180], outputRange: ['0deg', '180deg'] });
  const counter = p.angle.interpolate({ inputRange: [0, 180], outputRange: ['0deg', '-180deg'] });
  const glow = p.pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] });
  const cells = [];
  for (let i = 0; i < 64; i++) {
    const r = i >> 3, c = i & 7, dark = (r + c) % 2 === 1;
    let bg = dark ? C.dk : C.light;
    if (p.lastMove && (i === p.lastMove.from || i === p.lastMove.to)) bg = dark ? '#a98f3a' : '#e0cc63';
    if (i === p.checkSq) bg = C.red;
    if (i === p.selected) bg = C.acc;
    const pc = p.board[i], blk = p.blocks.find((b) => b.sq === i), isT = p.targets.has(i);
    cells.push(
      <Pressable key={i} onPress={() => p.onPress(i)} style={{ position: 'absolute', left: c * sq, top: r * sq, width: sq, height: sq, backgroundColor: bg }}>
        {/* brilho subtil nas casas claras (pixel art "bisel") */}
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 2, backgroundColor: 'rgba(255,255,255,0.28)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 2, backgroundColor: 'rgba(255,255,255,0.14)' }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, bottom: 0, right: 0, height: 2, backgroundColor: 'rgba(14,12,24,0.28)' }} />
        <Animated.View pointerEvents="none" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: counter }] }}>
          {pc && <PieceSprite t={pc.t} c={pc.c} size={sq * 0.96} />}
          {isT && p.pick === 'spawn' && (
            <>
              <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderWidth: 3, borderColor: '#ffd34d', backgroundColor: 'rgba(255,211,77,0.22)', opacity: glow }} />
              {!pc && p.ghost && <View style={{ opacity: 0.5 }}><PieceSprite t={p.ghost.t} c={p.ghost.c} size={sq * 0.92} /></View>}
            </>
          )}
          {isT && p.pick === 'block' && (
            <>
              <Animated.View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderWidth: 3, borderColor: C.red, backgroundColor: 'rgba(255,77,109,0.2)', opacity: glow }} />
              {!pc && <View style={{ opacity: 0.7 }}><Icon name="lock" size={sq * 0.4} /></View>}
            </>
          )}
          {blk && (
            <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: blk.kind === 'piece' ? 'rgba(255,77,109,0.38)' : 'rgba(20,10,40,0.62)' }}>
              <Icon name="lock" size={sq * 0.62} />
            </View>
          )}
          {isT && !p.pick && (pc
            ? <View style={{ position: 'absolute', left: 1, top: 1, right: 1, bottom: 1, borderWidth: 3, borderColor: C.red }} />
            : <View style={{ width: sq * 0.28, height: sq * 0.28, backgroundColor: 'rgba(26,15,46,0.6)' }} />)}
        </Animated.View>
      </Pressable>,
    );
  }
  // moldura: madeira escura + filete dourado
  return (
    <View style={{ borderWidth: 5, borderColor: '#3b2314', backgroundColor: '#3b2314' }}>
      <View style={{ borderWidth: 2, borderColor: '#ffd34d' }}>
        <Animated.View style={{ width: p.size, height: p.size, transform: [{ rotate: rot }] }}>{cells}</Animated.View>
      </View>
    </View>
  );
}
