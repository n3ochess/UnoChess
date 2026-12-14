import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { C } from './theme';
import { PxText } from './Pixel';
import { CardBack, CardView } from './Cards';
import type { CardKind } from '../engine/types';

/** Explosão de partículas "pixel". Dispara sempre que `trigger` muda. cx/cy = origem (por defeito, centro). */
export function Burst({ trigger, color, size, count = 20, spread = 1, cx, cy }: {
  trigger: number; color: string; size: number; count?: number; spread?: number; cx?: number; cy?: number;
}) {
  const parts = useRef(
    Array.from({ length: count }, () => ({
      v: new Animated.Value(1), // 1 = terminada (invisível)
      a: Math.random() * Math.PI * 2,
      d: (30 + Math.random() * size * 0.42) * spread,
      s: 4 + Math.floor(Math.random() * 3) * 2,
    })),
  ).current;
  useEffect(() => {
    if (!trigger) return;
    parts.forEach((p) => p.v.setValue(0));
    Animated.parallel(parts.map((p) => Animated.timing(p.v, { toValue: 1, duration: 650 + 500 * Math.max(0, spread - 1), useNativeDriver: true }))).start();
  }, [trigger]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: cx ?? size / 2, top: cy ?? size / 2 }}>
      {parts.map((p, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute', width: p.s, height: p.s, backgroundColor: i % 3 ? color : '#ffffff',
            opacity: p.v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
            transform: [
              { translateX: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(p.a) * p.d] }) },
              { translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(p.a) * p.d + 40 * Math.max(0, spread - 1)] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** Faixa gigante que "bate" no ecrã (XEQUE!, TROCA!, XEQUE-MATE!…). */
export function Banner({ trigger, text, color }: { trigger: number; text: string; color: string }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.sequence([
      Animated.spring(v, { toValue: 1, friction: 5, tension: 150, useNativeDriver: true }),
      Animated.delay(1000),
      Animated.timing(v, { toValue: 2, duration: 350, useNativeDriver: true }),
    ]).start();
  }, [trigger]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          opacity: v.interpolate({ inputRange: [0, 0.25, 1, 2], outputRange: [0, 1, 1, 0] }),
          transform: [
            { scale: v.interpolate({ inputRange: [0, 1, 2], outputRange: [3.2, 1, 0.7] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '-3deg'], extrapolate: 'clamp' }) },
          ],
          backgroundColor: color, borderWidth: 5, borderColor: C.outline, paddingHorizontal: 22, paddingVertical: 10,
        }}
      >
        <PxText style={{ fontSize: 30, color: '#fff', textShadowColor: C.outline, textShadowOffset: { width: 3, height: 3 } }}>{text}</PxText>
      </Animated.View>
    </View>
  );
}

/** Clarão de ecrã inteiro (peak = opacidade máxima). */
export function Flash({ trigger, color, peak = 0.65 }: { trigger: number; color: string; peak?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(peak);
    Animated.timing(v, { toValue: 0, duration: 600, useNativeDriver: true }).start();
  }, [trigger]);
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: color, opacity: v }} />;
}

/** Clarão quadrado que cresce e desvanece (ex.: casa de invocação). */
export function Glow({ trigger, x, y, s, color }: { trigger: number; x: number; y: number; s: number; color: string }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 750, useNativeDriver: true }).start();
  }, [trigger]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.8] }) }],
      }}
    />
  );
}

/** Texto que sobe e desvanece (ex.: "+1 ★"). */
export function Float({ trigger, text, color, x, y }: { trigger: number; text: string; color: string; x: number; y: number }) {
  const v = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 1000, useNativeDriver: true }).start();
  }, [trigger]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute', left: x, top: y,
        opacity: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -60] }) }, { scale: v.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.6, 1.3, 1] }) }],
      }}
    >
      <PxText style={{ fontSize: 24, color, textShadowColor: C.outline, textShadowOffset: { width: 2, height: 2 } }}>{text}</PxText>
    </Animated.View>
  );
}

/** Carta que vira (costas → frente) no centro do tabuleiro quando se saca/revela. */
export function FlipReveal({ trigger, k, w = 96 }: { trigger: number; k: CardKind | null; w?: number }) {
  const v = useRef(new Animated.Value(2)).current; // 0→1 vira · 1→2 desvanece
  useEffect(() => {
    if (!trigger) return;
    v.setValue(0);
    Animated.sequence([
      Animated.timing(v, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.delay(700),
      Animated.timing(v, { toValue: 2, duration: 260, useNativeDriver: true }),
    ]).start();
  }, [trigger]);
  if (!k) return null;
  const h = Math.round(w * 1.45);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={{ width: w, height: h, opacity: v.interpolate({ inputRange: [0, 1, 2], outputRange: [1, 1, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 0.5, 1, 2], outputRange: [0.8, 1.15, 1.05, 0.9] }) }] }}>
        <Animated.View style={{ position: 'absolute', opacity: v.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] }), transform: [{ scaleX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0], extrapolate: 'clamp' }) }] }}>
          <CardBack w={w} />
        </Animated.View>
        <Animated.View style={{ position: 'absolute', opacity: v.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [0, 0, 1, 1] }), transform: [{ scaleX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1], extrapolate: 'clamp' }) }] }}>
          <CardView k={k} w={w} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}
