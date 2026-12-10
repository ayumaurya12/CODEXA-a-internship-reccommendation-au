import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { firebaseAuth, logOutFirebase, signInWithGoogle } from '../lib/firebase.ts';
import { apiFetch, setInMemorySessionToken } from '../lib/api.ts';
import type { AuthUser, StudentProfile } from '../types/codexa.ts';

interface AuthContextValue {
  user: AuthUser | null;
  profile: StudentProfile | null;
  skills: string[];
  completionPercentage: number;
  loading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  refreshUser: () => Promise<AuthUser | null>;
  loginWithToken: (token: string) => Promise<AuthUser | null>;
  loginWithGoogleSSO: () => Promise<AuthUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('codexa_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('codexa_theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const data = await apiFetch<{
        user: AuthUser;
        profile: StudentProfile | null;
        skills: string[];
        completionPercentage: number;
      }>('/api/auth/me');
      setUser(data.user);
      setProfile(data.profile);
      setSkills(data.skills ?? []);
      setCompletionPercentage(data.completionPercentage ?? 0);
      return data.user;
    } catch {
      setUser(null);
      setProfile(null);
      setSkills([]);
      setCompletionPercentage(0);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (!active) return;
      if (fbUser) {
        setInMemorySessionToken(null);
        await refreshUser();
      }
      if (active) setLoading(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [refreshUser]);

  const loginWithToken = useCallback(
    async (token: string): Promise<AuthUser | null> => {
      setInMemorySessionToken(token);
      return await refreshUser();
    },
    [refreshUser],
  );

  const loginWithGoogleSSO = useCallback(async (): Promise<AuthUser | null> => {
    setInMemorySessionToken(null);
    await signInWithGoogle();
    return await refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    setInMemorySessionToken(null);
    try {
      await logOutFirebase();
    } catch {
      // ignore if not signed in with Firebase
    }
    setUser(null);
    setProfile(null);
    setSkills([]);
    setCompletionPercentage(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        skills,
        completionPercentage,
        loading,
        theme,
        toggleTheme,
        refreshUser,
        loginWithToken,
        loginWithGoogleSSO,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
