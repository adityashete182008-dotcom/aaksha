import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Aperture,
  Camera,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Palette,
  Sparkles,
  X,
} from 'lucide-react';
import type { AuthUser } from '../../utils/authSession';

interface NavbarProps {
  currentUser: AuthUser | null;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Showcase', icon: Sparkles },
  { to: '/studio', label: 'Camera Studio', icon: Camera },
  { to: '/editor', label: 'Enhancer & Color', icon: Palette },
  { to: '/dashboard', label: 'AI Dashboard', icon: LayoutDashboard },
  { to: '/analysis', label: 'Analysis Lab', icon: Aperture },
];

export function Navbar({ currentUser, onSignOut }: NavbarProps) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl glass-panel px-4 py-3 sm:px-6">
        {/* Brand Mark */}
        <Link to="/" className="group flex items-center gap-3 focus:outline-none">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF72A8]/25 via-[#A855F7]/25 to-[#FFB36B]/20 ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-105">
            <svg viewBox="0 0 36 36" className="h-6 w-6" fill="none" aria-hidden="true">
              <circle cx="18" cy="18" r="14" stroke="url(#aakshaGrad)" strokeWidth="1.8" />
              <path
                d="M18 7.5L22.5 14.5H13.5L18 7.5Z"
                fill="#FF72A8"
                fillOpacity="0.85"
              />
              <path
                d="M27.5 18L20.5 22.5V13.5L27.5 18Z"
                fill="#A855F7"
                fillOpacity="0.85"
              />
              <path
                d="M18 28.5L13.5 21.5H22.5L18 28.5Z"
                fill="#FFB36B"
                fillOpacity="0.85"
              />
              <circle cx="18" cy="18" r="3.2" fill="#FFFFFF" />
              <defs>
                <linearGradient id="aakshaGrad" x1="4" y1="4" x2="32" y2="32">
                  <stop stopColor="#FF72A8" />
                  <stop offset="0.55" stopColor="#A855F7" />
                  <stop offset="1" stopColor="#FFB36B" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <div className="font-display text-base font-bold tracking-[0.18em] text-white">
              AAKSHA
            </div>
            <div className="text-[10px] font-medium uppercase tracking-[0.22em] text-white/50">
              AI Photo Coach
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-full bg-white/[0.03] p-1 ring-1 ring-white/[0.06] md:flex"
        >
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`relative flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                  active ? 'text-white' : 'text-white/65 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-r from-[#FF72A8]/25 via-[#A855F7]/25 to-[#FFB36B]/20 ring-1 ring-[#FF72A8]/40"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          {currentUser ? (
            <div className="hidden items-center gap-2 rounded-full glass-pill py-1 pl-1.5 pr-3 sm:inline-flex">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#FF72A8] to-[#A855F7] font-display text-[10px] font-bold text-[#09090F]">
                {currentUser.initials}
              </span>
              <span className="max-w-[100px] truncate text-xs font-medium text-white/90">
                {currentUser.name}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                className="ml-1 rounded-full p-1 text-white/55 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/signin"
              className="hidden items-center gap-1.5 rounded-full glass-pill px-4 py-2 text-xs font-semibold text-white/90 transition hover:border-[#FF72A8]/50 hover:text-white sm:inline-flex"
            >
              <LogIn className="h-3.5 w-3.5 text-[#FF72A8]" />
              <span>Sign In</span>
            </Link>
          )}

          <Link
            to="/studio"
            className="hidden rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-4 py-2 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110 sm:inline-flex"
          >
            Launch Studio
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 text-white/80 ring-1 ring-white/10 md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22 }}
            className="mx-auto mt-2 max-w-7xl rounded-2xl glass-panel p-3 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
                const active = location.pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      active
                        ? 'bg-gradient-to-r from-[#FF72A8]/20 to-[#A855F7]/20 text-white ring-1 ring-[#FF72A8]/35'
                        : 'text-white/70 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[#FF72A8]" />
                    {label}
                  </Link>
                );
              })}

              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="mt-1 flex items-center justify-between rounded-xl bg-white/5 px-3.5 py-2.5 text-sm font-medium text-white/85"
                >
                  <span className="flex items-center gap-2.5">
                    <LogOut className="h-4 w-4 text-[#FF72A8]" />
                    Sign Out ({currentUser.name})
                  </span>
                </button>
              ) : (
                <Link
                  to="/signin"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 flex items-center gap-3 rounded-xl bg-white/5 px-3.5 py-2.5 text-sm font-medium text-white/90"
                >
                  <LogIn className="h-4 w-4 text-[#FF72A8]" />
                  Sign In
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
