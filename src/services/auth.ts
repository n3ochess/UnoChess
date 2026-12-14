import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'firebase/auth';
import { ref, set } from 'firebase/database';
import { auth, db } from '../../firebaseConfig';

/** O Firebase Auth exige email: o username é convertido num email técnico interno. */
export const toEmail = (u: string) => `${u.trim().toLowerCase()}@unochess.local`;
export const validUser = (u: string) => /^[a-zA-Z0-9_]{3,16}$/.test(u.trim());

function friendly(e: any): Error {
  const code: string = e?.code || '';
  const map: Record<string, string> = {
    'auth/email-already-in-use': 'Esse nome de utilizador já existe.',
    'auth/invalid-credential': 'Utilizador ou senha incorretos.',
    'auth/user-not-found': 'Utilizador ou senha incorretos.',
    'auth/wrong-password': 'Utilizador ou senha incorretos.',
    'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
    'auth/network-request-failed': 'Sem ligação à internet.',
    'auth/too-many-requests': 'Demasiadas tentativas. Tenta mais tarde.',
    'auth/operation-not-allowed': 'Ativa Email/Password no Firebase Authentication.',
  };
  return new Error(map[code] || e?.message || 'Erro desconhecido.');
}

export async function register(username: string, password: string) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, toEmail(username), password);
    await updateProfile(cred.user, { displayName: username.trim() });
    await set(ref(db, `users/${cred.user.uid}`), { username: username.trim() });
  } catch (e) { throw friendly(e); }
}

export async function login(username: string, password: string) {
  try { await signInWithEmailAndPassword(auth, toEmail(username), password); } catch (e) { throw friendly(e); }
}

export const logout = () => signOut(auth);
