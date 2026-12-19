import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginHome } from './components/LoginHome';
import { BuilderWorkspace } from './components/BuilderWorkspace';
import { auth, googleProvider, testFirestoreConnection } from './lib/firebase';

type ViewMode = 'loading' | 'login' | 'workspace';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [view, setView] = useState<ViewMode>('loading');
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        void testFirestoreConnection();
        setView('workspace');
      } else {
        setView((prev) => (prev === 'workspace' ? 'workspace' : 'login'));
      }
    });
    return unsubscribe;
  }, []);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setUser(cred.user);
      setView('workspace');
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) {
        setAuthError('Google sign-in was cancelled.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Sign-in popup was blocked. Allow popups or click Open Web App.');
      } else {
        setAuthError('Could not sign in with Google. Please try again or use Open Web App.');
      }
    }
  };

  const handleOpenGuest = () => {
    setAuthError(null);
    setView('workspace');
  };

  const handleSignOut = async () => {
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } finally {
      setUser(null);
      setView('login');
    }
  };

  return (
    <ErrorBoundary>
      {view === 'loading' ? (
        <div className="cartoon-dot-bg flex h-full w-full items-center justify-center">
          <div className="cartoon-card flex items-center gap-3 rounded-2xl bg-white px-6 py-4 font-display text-base font-bold text-[#141926]">
            <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
            <span>Loading BedrockCraft...</span>
          </div>
        </div>
      ) : view === 'login' ? (
        <LoginHome
          onGoogleLogin={handleGoogleLogin}
          onOpenGuest={handleOpenGuest}
          authError={authError}
        />
      ) : (
        <BuilderWorkspace
          user={user}
          onSignOut={handleSignOut}
          onSwitchToGoogleLogin={handleGoogleLogin}
        />
      )}
    </ErrorBoundary>
  );
}
