import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View, useWindowDimensions } from 'react-native';
import { C, CARD_COL, shade } from './theme';
import { Icon, PxText } from './Pixel';
import { CARD_NAME } from '../engine/gameEngine';
import type { Card, CardKind } from '../engine/types';

export function CardView({ k, w = 62, selected, dim, onPress }: { k: CardKind; w?: number; selected?: boolean; dim?: boolean; onPress?: () => void }) {
  const pop = useRef(new Animated.Value(0.4)).current; // cartas "saltam" ao aparecer
  useEffect(() => { Animated.spring(pop, { toValue: 1, friction: 5, useNativeDriver: true }).start(); }, []);
  const col = CARD_COL[k], h = Math.round(w * 1.45);
  const icon =
    k === 'x2' || k === 'x3' ? <PxText style={{ fontSize: w * 0.46, color: '#fff' }}>{k === 'x2' ? '2x' : '3x'}</PxText>
    : k === 'swap' ? <Icon name="swap" size={w * 0.66} />
    : k === 'block' ? <Icon name="lock" size={w * 0.6} />
    : (
      <View style={{ alignItems: 'center' }}>
        <Icon name="plus" size={w * 0.34} />
        <PxText style={{ fontSize: w * 0.4, color: '#fff' }}>{k === 'r2' ? '2' : '4'}</PxText>
      </View>
    );
  return (
    <Animated.View style={{ transform: [{ scale: pop }], marginHorizontal: -3 }}>
      <Pressable onPress={onPress} style={{ width: w, height: h, transform: [{ translateY: selected ? -14 : 0 }], opacity: dim ? 0.55 : 1 }}>
        <View style={{ flex: 1, backgroundColor: selected ? '#ffffff' : C.outline, padding: 2 }}>
          <View style={{ flex: 1, backgroundColor: shade(col, -0.42), paddingRight: 2, paddingBottom: 2 }}>
            <View style={{ flex: 1, backgroundColor: shade(col, 0.4), paddingLeft: 2, paddingTop: 2 }}>
              <View style={{ flex: 1, backgroundColor: col, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 4, overflow: 'hidden' }}>
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '34%', backgroundColor: 'rgba(255,255,255,0.18)' }} />
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', backgroundColor: 'rgba(0,0,0,0.16)' }} />
                <PxText style={{ fontSize: Math.max(7, w * 0.13), color: '#fff', textShadowColor: C.outline }}>UNO</PxText>
                {icon}
                <PxText numberOfLines={1} style={{ fontSize: Math.max(6, w * 0.115), color: '#fff', textShadowColor: C.outline }}>{CARD_NAME[k].split(' ')[0]}</PxText>
              </View>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export function CardBack({ w }: { w: number }) {
  const h = Math.round(w * 1.45);
  return (
    <View style={{ width: w, height: h, backgroundColor: C.outline, padding: 2 }}>
      <View style={{ flex: 1, backgroundColor: '#2a2150', paddingRight: 2, paddingBottom: 2 }}>
        <View style={{ flex: 1, backgroundColor: '#8f7cff', paddingLeft: 2, paddingTop: 2 }}>
          <View style={{ flex: 1, backgroundColor: '#5a3bb8', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '35%', backgroundColor: 'rgba(255,255,255,0.14)' }} />
            <View style={{ position: 'absolute', left: 3, top: 3, right: 3, bottom: 3, borderWidth: 2, borderColor: '#b9a8ff' }} />
            <View style={{ width: '70%', height: '55%', backgroundColor: C.red, borderWidth: 2, borderColor: C.outline, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-18deg' }] }}>
              <PxText style={{ fontSize: Math.max(8, w * 0.22), color: '#ffe08a' }}>UNO</PxText>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Baralho (monte, interativo) + descarte (toca para ver o histórico). `pulse` = Animated.Value 0↔1 em loop. */
export function DeckPile({ deck, top, discardCount, w, canDraw, pulse, onDraw, onDiscard }: {
  deck: number; top?: Card; discardCount: number; w: number; canDraw: boolean; pulse: Animated.Value; onDraw: () => void; onDiscard: () => void;
}) {
  const h = Math.round(w * 1.45);
  return (
    <View style={{ alignItems: 'center' }}>
      <Pressable onPress={onDraw} disabled={!canDraw} style={{ alignItems: 'center' }}>
        <PxText style={{ fontSize: 9, color: canDraw ? C.acc : C.dim, marginBottom: 6, textAlign: 'center' }}>{canDraw ? 'TOCA PARA\nSACAR' : 'BARALHO'}</PxText>
        <Animated.View style={{ width: w + 10, height: h + 10, transform: [{ scale: canDraw ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) : 1 }] }}>
          {[2, 1, 0].map((i) => (deck > i * 4 || i === 0) && (
            <View key={i} style={{ position: 'absolute', left: i * 3, top: 10 - i * 3 }}><CardBack w={w} /></View>
          ))}
          {canDraw && (
            <Animated.View
              pointerEvents="none"
              style={{ position: 'absolute', left: -4, top: 2, width: w + 8, height: h + 8, borderWidth: 3, borderColor: C.acc, backgroundColor: 'rgba(255,176,46,0.18)', opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) }}
            />
          )}
        </Animated.View>
        <PxText style={{ fontSize: 13, color: C.acc, marginTop: 2 }}>{deck}</PxText>
      </Pressable>
      <Pressable onPress={onDiscard} style={{ alignItems: 'center', marginTop: 8 }}>
        <PxText style={{ fontSize: 9, color: C.dim, marginBottom: 6, textAlign: 'center' }}>DESCARTE · {discardCount}{'\n'}(ver)</PxText>
        {top ? <View pointerEvents="none" style={{ marginHorizontal: 3 }}><CardView k={top.k} w={w} dim /></View> : (
          <View style={{ width: w, height: h, borderWidth: 3, borderColor: C.panel2, borderStyle: 'dashed' }} />
        )}
      </Pressable>
    </View>
  );
}

export function Hand({ cards, sel, dim, onSel }: { cards: Card[]; sel: number | null; dim: boolean; onSel: (i: number) => void }) {
  const { width } = useWindowDimensions();
  const w = Math.min(72, Math.floor((Math.min(width, 1000) - 24) / Math.max(cards.length * 0.86, 3)));
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', minHeight: Math.round(72 * 1.45) + 16, paddingTop: 14 }}>
      {cards.map((c, i) => <CardView key={c.id} k={c.k} w={w} selected={sel === i} dim={dim} onPress={() => onSel(i)} />)}
    </View>
  );
}
