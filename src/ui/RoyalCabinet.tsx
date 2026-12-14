import React from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { C } from './theme';
import { Icon, PieceSprite, PxButton, PxText } from './Pixel';
import { COST, PNAME, spawnInfo } from '../engine/gameEngine';
import type { Color, GameState, PT } from '../engine/types';

const GOLD = '#ffd34d', GOLD_D = '#b8860b', WOOD = '#3b2314', WOOD_L = '#5a3620', VEL = '#7a0f2a', VEL_D = '#620a21', CREAM = '#fff1d6';

const Rivet = ({ style }: { style: object }) => (
  <View style={[{ position: 'absolute', width: 8, height: 8, backgroundColor: GOLD, borderWidth: 1, borderColor: WOOD }, style]} />
);

/** Selo real: losango dourado com coroa e o nº de pontos. */
function Seal({ n }: { n: number }) {
  return (
    <View style={{ width: 62, height: 62, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 44, height: 44, backgroundColor: GOLD, borderWidth: 3, borderColor: GOLD_D, transform: [{ rotate: '45deg' }] }} />
      <View style={{ position: 'absolute', width: 32, height: 32, borderWidth: 2, borderColor: GOLD_D, transform: [{ rotate: '45deg' }] }} />
      <Icon name="crown" size={20} />
      <PxText style={{ fontSize: 15, color: WOOD, textShadowColor: 'transparent' }}>{n}</PxText>
    </View>
  );
}

function why(S: GameState, idx: 0 | 1, t: PT, canAct: boolean, info: ReturnType<typeof spawnInfo>): string | null {
  if (!canAct) return 'Ainda não podes invocar';
  if (S.movesLeft < 1) return 'Sem lances neste turno';
  if (info.free === 0) return 'Sem casas iniciais livres';
  if (S.points[idx] < COST[t]) return `Faltam ${COST[t] - S.points[idx]} pontos de reforço`;
  if (info.legal === 0) return 'Deixaria o teu Rei em xeque';
  return null;
}

export default function RoyalCabinet({ visible, S, viewIdx, canAct, onPick, onClose }: {
  visible: boolean; S: GameState; viewIdx: 0 | 1; canAct: boolean; onPick: (t: PT) => void; onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  const types: PT[] = ['p', 'n', 'b', 'r', 'q'];
  const col: Color = S.turn;
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(8,3,14,0.9)', justifyContent: 'center', padding: 12 }}>
        <View style={{ width: '100%', maxWidth: 430, alignSelf: 'center', backgroundColor: WOOD, borderWidth: 4, borderColor: '#1f1209', padding: 6 }}>
          <View style={{ borderWidth: 3, borderColor: GOLD, backgroundColor: WOOD_L, padding: 8 }}>
            {/* cabeçalho */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
              <Icon name="crown" size={32} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <PxText style={{ fontSize: 20, color: GOLD, textShadowColor: '#000', textShadowOffset: { width: 2, height: 2 } }}>ARMÁRIO REAL</PxText>
                <PxText style={{ fontSize: 10, color: CREAM }}>Invoca peças nas tuas casas iniciais livres · gasta 1 lance</PxText>
              </View>
              <Seal n={S.points[viewIdx]} />
            </View>

            {/* interior em veludo vermelho */}
            <View style={{ backgroundColor: VEL, borderWidth: 3, borderColor: '#1f1209', overflow: 'hidden' }}>
              {Array.from({ length: 14 }, (_, i) => i % 2 === 0 && (
                <View key={i} pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: `${(i / 14) * 100}%`, width: `${100 / 14}%`, backgroundColor: VEL_D }} />
              ))}
              <ScrollView style={{ maxHeight: height * 0.58 }}>
                {types.map((t) => {
                  const info = spawnInfo(S, t);
                  const reason = why(S, viewIdx, t, canAct, info);
                  const ok = !reason;
                  return (
                    <View key={t}>
                      <Pressable disabled={!ok} onPress={() => onPick(t)} style={{ flexDirection: 'row', alignItems: 'center', padding: 8, opacity: ok ? 1 : 0.5 }}>
                        {/* prateleira iluminada */}
                        <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                          {ok && <View style={{ position: 'absolute', width: 64, height: 64, backgroundColor: 'rgba(255,226,140,0.18)', borderWidth: 2, borderColor: 'rgba(255,226,140,0.45)' }} />}
                          {ok && <View style={{ position: 'absolute', width: 44, height: 44, backgroundColor: 'rgba(255,226,140,0.22)' }} />}
                          <PieceSprite t={t} c={col} size={52} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <PxText style={{ fontSize: 15, color: CREAM }}>{PNAME[t]}</PxText>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                            <Icon name="coin" size={18} />
                            <PxText style={{ fontSize: 14, color: GOLD, marginLeft: 6 }}>{COST[t]} PONTO{COST[t] > 1 ? 'S' : ''}</PxText>
                          </View>
                          <PxText style={{ fontSize: 11, color: info.free ? '#cdeccd' : '#ffb3b3', marginTop: 2 }}>Casas livres: {info.free}</PxText>
                          {!!reason && <PxText style={{ fontSize: 10, color: '#ffb3b3', marginTop: 1 }}>{reason}</PxText>}
                        </View>
                        {ok && (
                          <View style={{ backgroundColor: GOLD_D, paddingRight: 3, paddingBottom: 3 }}>
                            <View style={{ backgroundColor: GOLD, borderWidth: 3, borderColor: '#1f1209', paddingHorizontal: 8, paddingVertical: 6 }}>
                              <PxText style={{ fontSize: 11, color: WOOD, textShadowColor: 'transparent' }}>INVOCAR</PxText>
                            </View>
                          </View>
                        )}
                      </Pressable>
                      {/* tábua da prateleira */}
                      <View style={{ height: 9, backgroundColor: WOOD_L, borderTopWidth: 2, borderTopColor: GOLD_D, borderBottomWidth: 3, borderBottomColor: '#1f1209' }} />
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            <View style={{ marginTop: 10 }}><PxButton small label="FECHAR O ARMÁRIO" color={GOLD} onPress={onClose} /></View>
          </View>
          {/* ferragens */}
          <Rivet style={{ left: 2, top: 2 }} /><Rivet style={{ right: 2, top: 2 }} />
          <Rivet style={{ left: 2, bottom: 2 }} /><Rivet style={{ right: 2, bottom: 2 }} />
          <Rivet style={{ left: 2, top: '45%' }} /><Rivet style={{ left: 2, top: '52%' }} />
        </View>
      </View>
    </Modal>
  );
}
