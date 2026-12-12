import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// @ts-ignore
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: 'AIzaSyBWzyuO9S6keKgvIc9jcEFn58ggfrFIh2w',
  authDomain: 'wsja-fyp.firebaseapp.com',
  projectId: 'wsja-fyp',
  storageBucket: 'wsja-fyp.firebasestorage.app',
  messagingSenderId: '422961371279',
  appId: '1:422961371279:web:275555a17d49f35747f8fa',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

let authInstance;

try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  authInstance = getAuth(app);
}

export const auth = authInstance;

// Firestore Database
export const db = getFirestore(app);