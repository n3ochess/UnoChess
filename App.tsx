import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebaseConfig';
import { C } from './src/ui/theme';
import AuthScreen from './src/screens/AuthScreen';
import MenuScreen, { Me } from './src/screens/MenuScreen';
import GameScreen from './src/screens/GameScreen';
import HowToPlay from './src/screens/HowToPlay';
import type { GameMode } from './src/engine/types';

type Route = { n: 'menu' } | { n: 'local'; gm: GameMode } | { n: 'how' } | { n: 'online'; code: string; idx: 0 | 1 };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [route, setRoute] = useState<Route>({ n: 'menu' });

  // onAuthStateChanged restaura a sessão guardada (persistência) ao abrir a app
  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setReady(true); }), []);
  useEffect(() => { if (!user) setRoute({ n: 'menu' }); }, [user]);

  let body: React.ReactNode;
  if (!ready) body = <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={C.acc} size="large" /></View>;
  else if (!user) body = <AuthScreen />;
  else {
    const me: Me = { uid: user.uid, name: user.displayName || user.email?.split('@')[0] || 'Jogador' };
    const back = () => setRoute({ n: 'menu' });
    if (route.n === 'local') body = <GameScreen key={'local' + route.gm} mode="local" cardMode={route.gm} me={me} onExit={back} />;
    else if (route.n === 'online') body = <GameScreen key={route.code} mode="online" me={me} code={route.code} myIdx={route.idx} onExit={back} />;
    else if (route.n === 'how') body = <HowToPlay onClose={back} />;
    else body = <MenuScreen me={me} onLocal={(gm) => setRoute({ n: 'local', gm })} onOnline={(code, idx) => setRoute({ n: 'online', code, idx })} onHow={() => setRoute({ n: 'how' })} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>{body}</SafeAreaView>
    </SafeAreaProvider>
  );
}
