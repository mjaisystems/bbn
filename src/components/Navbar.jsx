import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Menu,
  X,
  PlusCircle,
  Briefcase,
  ShieldCheck,
  LogOut,
  LogIn,
  Search,
  LifeBuoy,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, approvalMode, openAuthModal, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-[#6B1D2F] text-white'
        : 'text-[#4A2C22] hover:bg-[#FBF4E9] hover:text-[#6B1D2F]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8D7B9] bg-[#FFFDF9]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/images/brand-emblem.jpg"
            alt="Bhudev Business Group Logo"
            className="h-12 w-12 rounded-xl border border-[#C89B3C] bg-[#FAF7F0] object-contain shadow-xs"
          />
          <div>
            <span className="font-display block text-lg leading-tight font-bold text-[#6B1D2F] sm:text-xl">
              Bhudev Business Group
            </span>
            <span className="block text-[11px] font-medium tracking-wide text-[#B45309]">
              Brahmin Business &amp; Professional Network
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 md:flex">
          <NavLink to="/" className={navLinkClass} end>
            <Search className="h-4 w-4" />
            Directory
          </NavLink>
          <NavLink to="/vacancies" className={navLinkClass}>
            <Briefcase className="h-4 w-4" />
            Vacancies
          </NavLink>
          <NavLink to="/register" className={navLinkClass}>
            <PlusCircle className="h-4 w-4" />
            Register Business
          </NavLink>
          {user && (
            <NavLink to="/my-business" className={navLinkClass}>
              <Briefcase className="h-4 w-4" />
              My Business
            </NavLink>
          )}
          <NavLink to="/support" className={navLinkClass}>
            <LifeBuoy className="h-4 w-4" />
            Contact Support
          </NavLink>
          {user?.isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="h-4 w-4" />
              Admin
              <span
                className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  approvalMode === 'auto'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {approvalMode === 'auto' ? 'Auto' : 'Manual'}
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-[#E8D7B9] bg-[#FBF4E9] px-3 py-1 text-xs font-semibold text-[#6B1D2F]">
                {user.displayName}
              </span>
              <button
                onClick={signOut}
                className="inline-flex items-center gap-1 rounded-lg border border-[#E8D7B9] px-2.5 py-1.5 text-xs font-medium text-[#6B4E3D] hover:bg-[#FBF4E9]"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <button
              onClick={openAuthModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#D97706] to-[#B45309] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:opacity-95"
            >
              <LogIn className="h-4 w-4" />
              Sign In
            </button>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg p-2 text-[#6B1D2F] hover:bg-[#FBF4E9] md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E8D7B9] bg-[#FFFDF9] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
              end
            >
              <Search className="h-4 w-4" />
              Directory
            </NavLink>
            <NavLink
              to="/vacancies"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <Briefcase className="h-4 w-4" />
              Vacancies
            </NavLink>
            <NavLink
              to="/register"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <PlusCircle className="h-4 w-4" />
              Register Business
            </NavLink>
            {user && (
              <NavLink
                to="/my-business"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <Briefcase className="h-4 w-4" />
                My Business
              </NavLink>
            )}
            <NavLink
              to="/support"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <LifeBuoy className="h-4 w-4" />
              Contact Support
            </NavLink>
            {user?.isAdmin && (
              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin Panel ({approvalMode === 'auto' ? 'Auto-Approve' : 'Manual'})
              </NavLink>
            )}
            <div className="mt-2 border-t border-[#E8D7B9] pt-2">
              {user ? (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#6B1D2F]">
                    Signed in as {user.displayName}
                  </span>
                  <button
                    onClick={() => {
                      signOut();
                      setMobileOpen(false);
                    }}
                    className="rounded-lg border border-[#E8D7B9] px-3 py-1.5 text-xs font-semibold text-[#6B4E3D]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    openAuthModal();
                    setMobileOpen(false);
                  }}
                  className="w-full rounded-xl bg-[#D97706] py-2 text-sm font-semibold text-white"
                >
                  Sign In / Join Free
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
