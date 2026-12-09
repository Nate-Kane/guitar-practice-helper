import { FC, useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth } from '../../firebase';
import { isAdminUid } from '../../admin/adminUser';

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
    isActive ? 'bg-amber-900 text-stone-50' : 'text-amber-900 hover:bg-amber-100'
  }`;

const NOT_ADMIN = 'You are not an admin.';

const googleSignInError = (err: unknown): string => {
  const code = err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in was closed before it finished.';
  }
  if (code === 'auth/admin-restricted-operation') {
    return NOT_ADMIN;
  }
  return 'Google sign-in failed. Try again.';
};

const AdminGate: FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.removeItem('adminAuthenticated');
    return onAuthStateChanged(auth, (next) => {
      if (next && !isAdminUid(next.uid)) {
        setError(NOT_ADMIN);
        setUser(null);
        setReady(true);
        void signOut(auth);
        return;
      }
      setUser(next);
      setReady(true);
    });
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      setError(googleSignInError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!ready) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center text-amber-900">
        Checking sign-in...
      </main>
    );
  }

  if (!user || !isAdminUid(user.uid)) {
    return (
      <main className="mx-auto max-w-md px-4 py-12 md:py-16">
        <div className="rounded-lg bg-amber-900 text-stone-50 p-8 shadow-lg space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-2xl md:text-3xl font-bold">Admin</h1>
            <p className="text-stone-50/80 text-sm">Sign in with your admin Google account.</p>
          </div>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSigningIn}
            className="w-full rounded-lg bg-stone-50 text-amber-900 font-medium h-10 hover:bg-amber-100 cursor-pointer disabled:opacity-50"
          >
            {isSigningIn ? 'Opening Google...' : 'Sign in with Google'}
          </button>
          {error && <p className="text-red-300 text-sm font-medium text-center">{error}</p>}
        </div>
      </main>
    );
  }

  return (
    <div className="flex-grow bg-stone-50">
      <div className="border-b border-amber-900/15 bg-white">
        <div className="max-w-[1000px] mx-auto px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav className="flex flex-wrap gap-1" aria-label="Admin">
            <NavLink to="/admin" end className={tabClass}>
              Practices
            </NavLink>
            <NavLink to="/admin/business" className={tabClass}>
              Business
            </NavLink>
            <NavLink to="/admin/students" className={tabClass}>
              Students
            </NavLink>
            <NavLink to="/admin/content" className={tabClass}>
              Content
            </NavLink>
            <NavLink to="/admin/progressions" className={tabClass}>
              Progressions
            </NavLink>
          </nav>
          <div className="flex items-center gap-3">
            <p className="text-xs text-amber-900/70 truncate max-w-[220px]">{user.email}</p>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-sm font-medium text-amber-900 hover:underline cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
      <Outlet />
    </div>
  );
};

export default AdminGate;
