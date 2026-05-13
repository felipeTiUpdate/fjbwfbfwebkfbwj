import { initializeApp } from 'firebase/app';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { 
  getFirestore, 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  where,
  writeBatch,
  limit
} from 'firebase/firestore';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD57MKIHyncR4LIUZ3jzI6NExnc1nj2FHU",
  authDomain: "organograma-edadb.firebaseapp.com",
  projectId: "organograma-edadb",
  storageBucket: "organograma-edadb.firebasestorage.app",
  messagingSenderId: "574642173956",
  appId: "1:574642173956:web:3006732902e0995d5e5d51",
  measurementId: "G-54W7N1E8RL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const storage = getStorage(app);
const db = getFirestore(app);
const auth = getAuth(app);

// Função auxiliar para verificar a conexão
export const checkConnection = async () => {
  try {
    const testRef = collection(db, 'directors');
    await getDocs(testRef);
    console.log('Conexão com Firebase estabelecida com sucesso');
    return true;
  } catch (error) {
    console.error('Erro ao verificar conexão:', error);
    return false;
  }
};

// Função para tentar operações com retry
export const retryOperation = async <T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  delay = 1000
): Promise<T> => {
  let lastError: any;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await operation();
    } catch (error) {
      console.error(`Tentativa ${i + 1} falhou:`, error);
      lastError = error;
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      }
    }
  }
  
  throw lastError;
};

// Auth functions
export const registerUser = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const loginUser = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const logoutUser = () => signOut(auth);

export const getCurrentUser = (): User | null => auth.currentUser;

export const onAuthStateChange = (callback: (user: User | null) => void) =>
  onAuthStateChanged(auth, callback);

// Export Firebase instances and functions
export { 
  app, 
  db, 
  auth,
  storage, 
  ref, 
  uploadBytes, 
  getDownloadURL, 
  deleteObject,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  where,
  writeBatch,
  limit
};
export default app;

// Re-export types
export type { User } from 'firebase/auth';
