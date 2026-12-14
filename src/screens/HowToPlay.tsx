import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { C } from '../ui/theme';
import { Icon, PieceSprite, PxButton, PxPanel, PxText } from '../ui/Pixel';
import { CardBack, CardView } from '../ui/Cards';
import { CARD_DESC, CARD_NAME, MODE_DESC, MODE_NAME } from '../engine/gameEngine';
import type { CardKind, PT } from '../engine/types';

const TABS = ['TURNO', 'CARTAS', 'ARMÁRIO', 'MODOS'];

const Box = ({ children }: { children: React.ReactNode }) => <PxPanel color={C.panel2} pad={10} style={{ marginBottom: 10 }}>{children}</PxPanel>;
const T = ({ children, dim }: { children: React.ReactNode; dim?: boolean }) => (
  <PxText style={{ fontSize: 13, lineHeight: 19, color: dim ? C.dim : C.ink }}>{children}</PxText>
);

function Step({ n, title, text, icon }: { n: number; title: string; text: string; icon: React.ReactNode }) {
  return (
    <Box>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: 58, alignItems: 'center', marginRight: 10 }}>{icon}</View>
        <View style={{ flex: 1 }}>
          <PxText style={{ color: C.acc, fontSize: 14 }}>{n}. {title}</PxText>
          <T>{text}</T>
        </View>
      </View>
    </Box>
  );
}

export default function HowToPlay({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState(0);
  const kinds: CardKind[] = ['x2', 'x3', 'swap', 'block', 'r2', 'r4'];
  const costs: [PT, number, string][] = [['p', 1, 'Peão'], ['n', 3, 'Cavalo'], ['b', 3, 'Bispo'], ['r', 5, 'Torre'], ['q', 9, 'Dama']];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: 36 }}>
      <View style={{ width: '100%', maxWidth: 620, alignSelf: 'center', flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 8 }}>
          <PxText style={{ fontSize: 20, color: C.acc }}>HOW TO PLAY</PxText>
          <PxButton small label="FECHAR" color={C.red} onPress={onClose} />
        </View>
        <View style={{ flexDirection: 'row', paddingHorizontal: 8, marginBottom: 8 }}>
          {TABS.map((t, i) => (
            <View key={t} style={{ flex: 1, paddingHorizontal: 2 }}>
              <PxButton small label={t} color={i === tab ? C.acc : C.panel2} onPress={() => setTab(i)} />
            </View>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 40 }}>
          {tab === 0 && (
            <>
              <Step n={1} title="SACA UMA CARTA" text="No início do turno toca no BARALHO (ele pulsa). Na Mão Tática a carta vai para a tua mão (máx. 7); na Roleta Real é revelada no centro." icon={<CardBack w={40} />} />
              <Step n={2} title="USA OU VENDE" text="Podes usar até 1 carta por turno, ou vendê-la por +1 ponto de reforço (não gasta lances). Vender não conta como usar." icon={<CardView k="swap" w={40} />} />
              <Step n={3} title="GASTA OS LANCES" text="Por defeito tens 1 lance de xadrez. Invocar uma peça no Armário Real também gasta 1 lance." icon={<PieceSprite t="n" c="w" size={46} />} />
              <Box>
                <T dim>Ganhas por xeque-mate. Há xeque, afogamento (empate), promoção, roque e en passant. Mate = sem lances nem invocações possíveis; as cartas não salvam.</T>
                <T dim>A barra no topo diz sempre o que podes fazer agora.</T>
              </Box>
            </>
          )}
          {tab === 1 && (
            <>
              {kinds.map((k) => (
                <Box key={k}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ width: 62, marginRight: 12 }}><CardView k={k} w={50} /></View>
                    <View style={{ flex: 1 }}>
                      <PxText style={{ color: C.acc, fontSize: 14 }}>{CARD_NAME[k]}</PxText>
                      <T>{CARD_DESC[k]}</T>
                    </View>
                  </View>
                </Box>
              ))}
              <Box>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Icon name="coin" size={26} /><PxText style={{ marginLeft: 8, color: C.acc }}>VENDER CARTAS (+1 PONTO)</PxText>
                </View>
                <T>Seleciona uma carta e toca em VENDER. Ela vai para o descarte com uma chuva de moedas e ganhas +1 ponto de reforço na hora, para gastares no Armário Real.</T>
                <T dim>Toca na pilha de DESCARTE para veres o histórico.</T>
              </Box>
            </>
          )}
          {tab === 2 && (
            <>
              <Box>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Icon name="crown" size={30} /><PxText style={{ marginLeft: 8, color: '#ffd34d' }}>ARMÁRIO REAL</PxText>
                </View>
                <T>Abre-o com o botão ARMÁRIO (no teu turno, depois de sacares). Escolhe a peça e toca numa casa dourada a pulsar.</T>
                <T>• Só nas casas iniciais originais vazias (2.ª fila para peões; 1.ª fila nas colunas originais das restantes).</T>
                <T>• Gasta 1 lance e nunca podes deixar o teu Rei em xeque.</T>
                <T>• O armário mostra quantas casas livres há para cada peça e porque é que uma peça está indisponível.</T>
              </Box>
              <Box>
                <PxText style={{ color: C.acc, marginBottom: 6 }}>CUSTO DAS PEÇAS</PxText>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  {costs.map(([t, c, n]) => (
                    <View key={t} style={{ alignItems: 'center' }}>
                      <PieceSprite t={t} c="w" size={46} />
                      <PxText style={{ fontSize: 10 }}>{n}</PxText>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Icon name="coin" size={14} /><PxText style={{ color: C.acc, fontSize: 14, marginLeft: 3 }}>{c}</PxText></View>
                    </View>
                  ))}
                </View>
              </Box>
              <Box>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                  <Icon name="plus" size={22} /><PxText style={{ marginLeft: 8, color: C.green }}>COMO GANHAR PONTOS</PxText>
                </View>
                <T>• Cartas +2 e +4.</T>
                <T>• Vender ou descartar cartas: +1 cada.</T>
              </Box>
            </>
          )}
          {tab === 3 && (
            <>
              <Box>
                <PxText style={{ color: C.blue, marginBottom: 4 }}>{MODE_NAME.tactical}</PxText>
                <T>{MODE_DESC.tactical}</T>
              </Box>
              <Box>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                  <CardBack w={26} /><PxText style={{ color: '#e0b040', marginLeft: 10 }}>{MODE_NAME.roulette}</PxText>
                </View>
                <T>{MODE_DESC.roulette}</T>
                <T>• Sem mão acumulada: em cada turno tocas no baralho e a carta aparece no centro.</T>
                <T>• Escolhe: USAR AGORA (se for legal) ou DESCARTAR +1 PONTO.</T>
                <T>• Se avançares sem a resolver, é descartada automaticamente (sem pontos).</T>
              </Box>
              <Box>
                <PxText style={{ color: C.acc, marginBottom: 6 }}>ONLINE</PxText>
                <T>Um jogador cria a sala (escolhendo o modo) e partilha o código de 5 caracteres; o amigo entra com ele. Se minimizares a app, volta a ligar-se sozinha; também há RETOMAR SALA no menu.</T>
              </Box>
              <Box>
                <PxText style={{ color: C.acc, marginBottom: 6 }}>LOCAL</PxText>
                <T>Os dois jogam no mesmo ecrã, lado a lado: o turno passa logo para o outro jogador e a faixa no topo mostra de quem é a vez. O botão GIRAR vira o tabuleiro.</T>
              </Box>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
}
