import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: 'AIzaSyBWzyuO9S6keKgvIc9jcEFn58ggfrFIh2w',
  authDomain: 'wsja-fyp.firebaseapp.com',
  projectId: 'wsja-fyp',
  storageBucket: 'wsja-fyp.firebasestorage.app',
  messagingSenderId: '422961371279',
  appId: '1:422961371279:web:275555a17d49f35747f8fa',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);