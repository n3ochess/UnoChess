import React, { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { C, FONT } from '../ui/theme';
import { PieceSprite, PxButton, PxText } from '../ui/Pixel';
import { login, register, validUser } from '../services/auth';

export default function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setErr('');
    if (!validUser(user)) return setErr('Utilizador: 3 a 16 letras, números ou _.');
    if (pass.length < 6) return setErr('A senha deve ter pelo menos 6 caracteres.');
    setBusy(true);
    try { mode === 'login' ? await login(user, pass) : await register(user, pass); }
    catch (e: any) { setErr(e.message); }
    setBusy(false);
  };

  const input = { fontFamily: FONT, fontSize: 16, color: C.ink, backgroundColor: C.outline, borderWidth: 3, borderColor: C.panel2, padding: 10, marginBottom: 10 } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginBottom: 20 }}>
          <View style={{ flexDirection: 'row' }}>
            <PieceSprite t="k" c="w" size={44} /><PieceSprite t="q" c="b" size={44} />
          </View>
          <PxText style={{ fontSize: 34, color: C.acc }}>UNOCHESS</PxText>
          <PxText style={{ color: C.dim, fontSize: 12 }}>XADREZ + CARTAS</PxText>
        </View>
        <View style={{ backgroundColor: C.panel, borderWidth: 4, borderColor: C.outline, padding: 14 }}>
          <PxText style={{ marginBottom: 10 }}>{mode === 'login' ? 'ENTRAR' : 'CRIAR CONTA'}</PxText>
          <TextInput style={input} value={user} onChangeText={setUser} placeholder="Nome de utilizador" placeholderTextColor={C.dim} autoCapitalize="none" autoCorrect={false} maxLength={16} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <TextInput style={[input, { flex: 1 }]} value={pass} onChangeText={setPass} placeholder="Senha (mín. 6)" placeholderTextColor={C.dim} secureTextEntry={!show} autoCapitalize="none" onSubmitEditing={submit} />
            <View style={{ marginLeft: 6 }}><PxButton small label={show ? 'OCULTAR' : 'MOSTRAR'} color={C.blue} onPress={() => setShow(!show)} /></View>
          </View>
          {!!err && <PxText style={{ color: C.red, fontSize: 12, marginBottom: 8 }}>{err}</PxText>}
          {busy ? <ActivityIndicator color={C.acc} /> : <PxButton label={mode === 'login' ? 'ENTRAR' : 'REGISTAR'} onPress={submit} />}
          <View style={{ height: 10 }} />
          <PxButton small color={C.panel2} label={mode === 'login' ? 'CRIAR CONTA NOVA' : 'JÁ TENHO CONTA'} onPress={() => { setErr(''); setMode(mode === 'login' ? 'register' : 'login'); }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
