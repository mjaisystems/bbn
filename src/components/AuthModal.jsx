import { useState } from 'react';
import { X, Mail, Lock, User, ShieldCheck, Sparkles } from 'lucide-react';
import {
  signInWithGoogle,
  signInWithEmail,
  registerWithEmail,
  signInDemoAdmin,
} from '../services/backend';
import { isFirebaseConfigured } from '../services/firebaseClient';
import { useAuth } from '../context/AuthContext';

export default function AuthModal() {
  const { authModalOpen, closeAuthModal } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'register') {
        await registerWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
      closeAuthModal();
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      closeAuthModal();
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAdmin = async () => {
    setLoading(true);
    try {
      await signInDemoAdmin();
      closeAuthModal();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl border border-[#E8D7B9] bg-[#FFFDF9] p-6 shadow-2xl">
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-[#6B4E3D] hover:bg-[#FBF4E9]"
          aria-label="Close modal"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5 flex items-center gap-3">
          <img
            src="/images/brand-emblem.jpg"
            alt="Bhudev Business Group"
            className="h-12 w-12 rounded-xl border border-[#C89B3C] bg-[#FAF7F0] object-contain"
          />
          <div>
            <h2 className="font-display text-xl font-bold text-[#6B1D2F]">
              {mode === 'login' ? 'Member Sign In' : 'Create Member Account'}
            </h2>
            <p className="text-xs text-[#6B4E3D]">
              Bhudev Business Group • Free Community Network
            </p>
          </div>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <Sparkles className="h-4 w-4 text-amber-600" />
              Local Preview Mode Active
            </div>
            <p className="mt-1 text-amber-800">
              Sign in with any email, use Google Preview, or test Admin controls right away.
            </p>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#DFC9A6] bg-white px-4 py-2.5 text-sm font-semibold text-[#2A1810] transition hover:bg-[#FBF4E9] disabled:opacity-50"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#6B1D2F] text-xs font-bold text-white">
            G
          </span>
          {isFirebaseConfigured ? 'Continue with Google' : 'Quick Sign In as Member'}
        </button>

        {!isFirebaseConfigured && (
          <button
            type="button"
            onClick={handleDemoAdmin}
            disabled={loading}
            className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#6B1D2F]/30 bg-[#6B1D2F]/5 px-4 py-2 text-xs font-semibold text-[#6B1D2F] transition hover:bg-[#6B1D2F]/10"
          >
            <ShieldCheck className="h-4 w-4" />
            Quick Sign In as Admin (Manage Approvals & Modes)
          </button>
        )}

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E8D7B9]" />
          <span className="text-xs font-medium text-[#8C6D5A]">or with email</span>
          <div className="h-px flex-1 bg-[#E8D7B9]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute top-2.5 left-3 h-4 w-4 text-[#8C6D5A]" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rajesh Sharma"
                  className="w-full rounded-xl border border-[#DFC9A6] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#D97706] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute top-2.5 left-3 h-4 w-4 text-[#8C6D5A]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#DFC9A6] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#D97706] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4A2C22]">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute top-2.5 left-3 h-4 w-4 text-[#8C6D5A]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#DFC9A6] bg-white py-2 pr-3 pl-9 text-sm focus:border-[#D97706] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-[#6B1D2F] to-[#8C263E] py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[#6B4E3D]">
          {mode === 'login' ? "Don't have an account?" : 'Already registered?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
            className="font-semibold text-[#D97706] hover:underline"
          >
            {mode === 'login' ? 'Create free account' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
