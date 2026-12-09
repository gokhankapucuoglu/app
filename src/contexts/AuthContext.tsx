import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { DEFAULT_BELL_SCHEDULE } from '../data/sampleData';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  demoMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function ensureUserDocuments(user: User): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'account');
  const configRef = doc(db, 'users', uid, 'workspaceConfig', 'default');

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const displayName = (user.displayName?.trim() || 'Öğretmen').slice(0, 100);
  const email = (user.email?.trim() || '').slice(0, 254);
  const photoURL = (user.photoURL?.trim() || '').slice(0, 1000);

  if (!existingSnap.exists()) {
    const batch = writeBatch(db);
    batch.set(userRef, {
      uid,
      teacherName: displayName,
      branch: 'Branş Belirtilmedi',
      schoolName: 'Okulum',
      theme: 'light',
      totalPeriods: 8,
      expectedWeek: 4,
      sampleSeeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      uid,
      email,
      ...(photoURL ? { photoURL } : {}),
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(configRef, {
      ownerId: uid,
      bellSchedule: DEFAULT_BELL_SCHEDULE,
      duty: {
        days: [],
        location: '',
        hours: '08:15 - 15:40',
        notes: '',
        checklist: [
          { id: 'dc-1', text: 'Nöbet defterini imzala', done: false },
          { id: 'dc-2', text: 'Teneffüslerde koridor kontrolü yap', done: false },
          { id: 'dc-3', text: 'Öğle arası nöbet alanını kontrol et', done: false },
        ],
      },
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }
    return;
  }

  try {
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email,
        ...(photoURL ? { photoURL } : {}),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(privateRef, {
        email,
        ...(photoURL ? { photoURL } : {}),
        lastLoginAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/account`);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (nextUser) {
        try {
          await ensureUserDocuments(nextUser);
          setDemoMode(false);
        } catch (err) {
          setAuthError(
            err instanceof Error
              ? 'Hesap profili hazırlanırken bir sorun oluştu.'
              : 'Giriş doğrulaması başarısız.'
          );
        }
      }
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setDemoMode(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Giriş penceresi kapatıldı. Devam etmek için tekrar deneyebilirsiniz.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Tarayıcı açılır pencereyi engelledi. Lütfen açılır pencerelere izin verin.');
      } else if (msg.includes('unauthorized-domain')) {
        setAuthError(
          'Bu alan adı Firebase yetkili alan adları listesinde değil. Firebase Console > Authentication > Settings > Authorized domains bölümüne GitHub Pages alan adınızı ekleyin veya Demo Modu ile devam edin.'
        );
      } else {
        setAuthError('Google ile giriş yapılırken bir hata oluştu. Lütfen tekrar deneyin.');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    setAuthError(null);
    await signOut(auth);
    setDemoMode(false);
  };

  const enterDemoMode = () => {
    setAuthError(null);
    setDemoMode(true);
  };

  const exitDemoMode = () => {
    setDemoMode(false);
  };

  const clearAuthError = () => setAuthError(null);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        signingIn,
        authError,
        demoMode,
        signInWithGoogle,
        signOutUser,
        enterDemoMode,
        exitDemoMode,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
