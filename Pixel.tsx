import React, { memo, ReactNode } from 'react';
import { Image, Pressable, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle, useWindowDimensions } from 'react-native';
import { C, FONT, isLight, shade } from './theme';
import { ICON_IMG, IconName, PIECE_IMG } from '../assets/sprites';
import { play } from '../audio/sfx';
import type { Color, PT } from '../engine/types';

const crisp = { imageRendering: 'pixelated' } as any; // web: sem suavização

export const PieceSprite = memo(function PieceSprite({ t, c, size }: { t: PT; c: Color; size: number }) {
  return <Image source={PIECE_IMG[c + t]} style={[{ width: size, height: size }, crisp]} resizeMode="contain" resizeMethod="scale" fadeDuration={0} />;
});

export const Icon = memo(function Icon({ name, size }: { name: IconName; size: number }) {
  return <Image source={ICON_IMG[name]} style={[{ width: size, height: size }, crisp]} resizeMode="contain" resizeMethod="scale" fadeDuration={0} />;
});

/** Fator de escala da UI conforme a largura do ecrã (telemóveis pequenos encolhem texto e botões). */
export function useUi() {
  const { width } = useWindowDimensions();
  return Math.max(0.78, Math.min(1, width / 410));
}

export function PxText({ style, children, numberOfLines }: { style?: StyleProp<TextStyle>; children?: ReactNode; numberOfLines?: number }) {
  const k = useUi();
  const flat = (StyleSheet.flatten(style) || {}) as TextStyle;
  const fs = (flat.fontSize ?? 14) * k;
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[{ fontFamily: FONT, fontWeight: 'bold', color: C.ink, fontSize: 14, textShadowColor: C.outline, textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 0 }, style, { fontSize: fs, lineHeight: flat.lineHeight ? flat.lineHeight * k : undefined }]}
    >
      {children}
    </Text>
  );
}

/** Painel com contorno escuro, realce em cima/esquerda, sombra em baixo/direita e bandas de luz (volume). */
export function PxPanel({ color = C.panel, children, style, pad = 8 }: { color?: string; children?: ReactNode; style?: StyleProp<ViewStyle>; pad?: number }) {
  return (
    <View style={[{ backgroundColor: C.outline, padding: 2 }, style]}>
      <View style={{ backgroundColor: shade(color, -0.4), paddingRight: 2, paddingBottom: 2 }}>
        <View style={{ backgroundColor: shade(color, 0.3), paddingLeft: 2, paddingTop: 2 }}>
          <View style={{ backgroundColor: color, padding: pad, overflow: 'hidden' }}>
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '32%', backgroundColor: 'rgba(255,255,255,0.07)' }} />
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '26%', backgroundColor: 'rgba(0,0,0,0.14)' }} />
            {children}
          </View>
        </View>
      </View>
    </View>
  );
}

export function PxButton({ label, onPress, color = C.acc, small, disabled, style }: {
  label: string; onPress: () => void; color?: string; small?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const txt = isLight(color) ? C.outline : '#ffffff';
  const k = useUi();
  return (
    <Pressable disabled={disabled} onPress={() => { play('click'); onPress(); }} style={[{ opacity: disabled ? 0.4 : 1, flexShrink: 1 }, style]}>
      {({ pressed }) => (
        <View style={{ backgroundColor: C.outline, padding: 2, flexShrink: 1, transform: [{ translateY: pressed ? 2 : 0 }] }}>
          <View style={{ backgroundColor: shade(color, -0.42), paddingRight: 2, paddingBottom: pressed ? 2 : 4, flexShrink: 1 }}>
            <View style={{ backgroundColor: shade(color, 0.4), paddingLeft: 2, paddingTop: 2, flexShrink: 1 }}>
              <View style={{ backgroundColor: color, paddingVertical: (small ? 5 : 11) * k, paddingHorizontal: (small ? 9 : 18) * k, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 1 }}>
                <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '45%', backgroundColor: 'rgba(255,255,255,0.16)' }} />
                <PxText style={{ color: txt, fontSize: small ? 12 : 16, textAlign: 'center', textShadowColor: isLight(color) ? 'rgba(255,255,255,0.35)' : C.outline }}>{label}</PxText>
              </View>
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}

/** Contentor de modais (fundo escurecido + painel biselado). */
export function Sheet({ children }: { children: ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(8,6,16,0.9)', justifyContent: 'center', padding: 16 }}>
      <View style={{ width: '100%', maxWidth: 460, alignSelf: 'center' }}>
        <PxPanel pad={14}>{children}</PxPanel>
      </View>
    </View>
  );
}
