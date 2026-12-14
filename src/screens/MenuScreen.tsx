import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { C, FONT } from '../ui/theme';
import { PieceSprite, PxButton, PxPanel, PxText } from '../ui/Pixel';
import { CardBack, CardView } from '../ui/Cards';
import { createRoom, joinRoom } from '../services/online';
import { logout } from '../services/auth';
import { isMuted, setMuted } from '../audio/sfx';
import { MODE_DESC, MODE_NAME } from '../engine/gameEngine';
import type { GameMode } from '../engine/types';

export const LAST_ROOM_KEY = 'unochess:lastRoom';
export interface Me { uid: string; name: string }

export default function MenuScreen({ me, onLocal, onOnline, onHow }: {
  me: Me; onLocal: (gm: GameMode) => void; onOnline: (code: string, idx: 0 | 1) => void; onHow: () => void;
}) {
  const [code, setCode] = useState('');
  const [last, setLast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [muted, setM] = useState(isMuted());
  const [picking, setPicking] = useState<null | 'local' | 'online'>(null);

  useEffect(() => { AsyncStorage.getItem(LAST_ROOM_KEY).then(setLast).catch(() => {}); }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr('');
    try { await fn(); } catch (e: any) { setErr(e.message || 'Erro.'); }
    setBusy(false);
  };
  const enter = async (c: string, idx: 0 | 1) => { await AsyncStorage.setItem(LAST_ROOM_KEY, c); onOnline(c, idx); };
  const create = (gm: GameMode) => run(async () => { const c = await createRoom(me.uid, me.name, gm); await enter(c, 0); });
  const join = () => run(async () => { const c = code.trim().toUpperCase(); await enter(c, await joinRoom(c, me.uid, me.name)); });
  const resume = () => run(async () => {
    try { await enter(last!, await joinRoom(last!, me.uid, me.name)); }
    catch (e) { await AsyncStorage.removeItem(LAST_ROOM_KEY); setLast(null); throw e; }
  });
  const choose = (gm: GameMode) => {
    const where = picking; setPicking(null);
    if (where === 'local') onLocal(gm); else create(gm);
  };

  const Option = ({ gm, color }: { gm: GameMode; color: string }) => (
    <PxPanel color={C.panel2} pad={10} style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
        <View style={{ width: 92, height: 74, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' }}>
          {gm === 'tactical' ? (<><CardView k="x2" w={38} /><CardView k="swap" w={38} /><CardView k="block" w={38} /></>) : (<CardBack w={50} />)}
        </View>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <PxText style={{ color, fontSize: 15 }}>{MODE_NAME[gm]}</PxText>
          <PxText style={{ fontSize: 11, marginTop: 2 }}>{MODE_DESC[gm]}</PxText>
        </View>
      </View>
      <PxButton small label="ESCOLHER ESTE MODO" color={color} onPress={() => choose(gm)} />
    </PxPanel>
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 30, width: '100%', maxWidth: 520, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
      <View style={{ alignItems: 'center', marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <PieceSprite t="n" c="w" size={56} /><PieceSprite t="q" c="b" size={64} /><PieceSprite t="b" c="w" size={56} />
        </View>
        <PxText style={{ fontSize: 32, color: C.acc }}>UNOCHESS</PxText>
        <PxText style={{ color: C.dim, fontSize: 12 }}>Olá, {me.name}</PxText>
      </View>

      {picking ? (
        <>
          <PxText style={{ fontSize: 16, color: C.acc, marginBottom: 10, textAlign: 'center' }}>
            {picking === 'local' ? 'JOGO LOCAL' : 'CRIAR SALA ONLINE'} · ESCOLHE O MODO
          </PxText>
          <Option gm="tactical" color={C.blue} />
          <Option gm="roulette" color="#c9962a" />
          <PxButton small label="VOLTAR" color={C.red} onPress={() => setPicking(null)} />
        </>
      ) : (
        <>
          <PxButton label="JOGO LOCAL (2 JOGADORES)" onPress={() => setPicking('local')} />
          <View style={{ height: 12 }} />
          <PxButton label="CRIAR SALA ONLINE" color={C.green} onPress={() => setPicking('online')} disabled={busy} />
          <View style={{ height: 12 }} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <TextInput
              value={code} onChangeText={(t) => setCode(t.toUpperCase())} maxLength={5} autoCapitalize="characters" autoCorrect={false}
              placeholder="CÓDIGO" placeholderTextColor={C.dim}
              style={{ flex: 1, fontFamily: FONT, fontSize: 20, letterSpacing: 4, textAlign: 'center', color: C.ink, backgroundColor: C.outline, borderWidth: 3, borderColor: C.panel2, padding: 10, marginRight: 8 }}
            />
            <PxButton label="ENTRAR" color={C.blue} onPress={join} disabled={busy || code.length !== 5} />
          </View>
          {!!last && <View style={{ marginTop: 12 }}><PxButton small label={`RETOMAR SALA ${last}`} color={C.panel2} onPress={resume} disabled={busy} /></View>}
          {busy && <ActivityIndicator color={C.acc} style={{ marginTop: 10 }} />}
          {!!err && <PxText style={{ color: C.red, marginTop: 10, fontSize: 12 }}>{err}</PxText>}

          <View style={{ height: 20 }} />
          <PxButton label="HOW TO PLAY" color="#7b5bff" onPress={onHow} />
          <View style={{ height: 12 }} />
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, marginRight: 6 }}><PxButton small color={C.panel2} label={muted ? 'SOM: OFF' : 'SOM: ON'} onPress={() => { setMuted(!muted); setM(!muted); }} /></View>
            <View style={{ flex: 1, marginLeft: 6 }}><PxButton small color={C.panel2} label="SAIR DA CONTA" onPress={() => { AsyncStorage.removeItem(LAST_ROOM_KEY).catch(() => {}); logout(); }} /></View>
          </View>
        </>
      )}
    </ScrollView>
  );
}
