import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, initializeAuth } from 'firebase/auth';
// @ts-ignore  (getReactNativePersistence só existe nos tipos de React Native)
import { getReactNativePersistence } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyCQQI6A1BreyShXVNJjLXroQw59StZ2Qok',
  authDomain: 'unochess-95c63.firebaseapp.com',
  databaseURL: 'https://unochess-95c63-default-rtdb.firebaseio.com',
  projectId: 'unochess-95c63',
  storageBucket: 'unochess-95c63.firebasestorage.app',
  messagingSenderId: '43063817679',
  appId: '1:43063817679:web:54698baf0d58edacd38eba',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let auth: Auth;
if (Platform.OS === 'web') {
  auth = getAuth(app); // persistência local por defeito no browser
} else {
  try {
    auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); // mantém sessão iniciada
  } catch {
    auth = getAuth(app); // hot reload: já inicializado
  }
}

export { auth };
export const db = getDatabase(app);
