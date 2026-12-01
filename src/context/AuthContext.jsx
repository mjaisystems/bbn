import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  subscribeToAuth,
  getApprovalMode,
  signOutUser,
} from '../services/backend';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [approvalMode, setApprovalModeState] = useState('auto');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const refreshApprovalMode = useCallback(async () => {
    const mode = await getApprovalMode();
    setApprovalModeState(mode);
    return mode;
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    refreshApprovalMode();
    return () => unsub();
  }, [refreshApprovalMode]);

  const signOut = async () => {
    await signOutUser();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        approvalMode,
        setApprovalModeState,
        refreshApprovalMode,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
