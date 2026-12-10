import React, { useState } from 'react';
import {
  Bell,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppView, NotificationItem } from '../types/codexa.ts';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  notifications?: NotificationItem[];
  onMarkAllRead?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  notifications = [],
  onMarkAllRead,
}) => {
  const { user, theme, toggleTheme, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const publicLinks: Array<{ label: string; view: AppView }> = [
    { label: 'Home', view: 'home' },
    { label: 'Explore Internships', view: 'explore' },
    { label: 'How It Works', view: 'how-it-works' },
    { label: 'About Us', view: 'about' },
    { label: 'Contact', view: 'contact' },
  ];

  const studentLinks: Array<{ label: string; view: AppView }> = [
    { label: 'Dashboard', view: 'dashboard' },
    { label: 'Explore Internships', view: 'explore' },
    { label: 'Applications', view: 'applications' },
    { label: 'Saved', view: 'saved' },
    { label: 'Profile', view: 'profile' },
  ];

  const adminLinks: Array<{ label: string; view: AppView }> = [
    { label: 'Admin Console', view: 'admin' },
    { label: 'Explore Internships', view: 'explore' },
    { label: 'About Us', view: 'about' },
  ];

  const navLinks =
    user?.role === 'admin'
      ? adminLinks
      : user?.role === 'student'
        ? studentLinks
        : publicLinks;

  const handleLinkClick = (view: AppView) => {
    setMobileOpen(false);
    setNotifOpen(false);
    onNavigate(view);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick(user?.role === 'admin' ? 'admin' : 'home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="8" fill="#1E40AF" />
            <path
              d="M10 16C10 12.6863 12.6863 10 16 10H21V13.5H16C14.6193 13.5 13.5 14.6193 13.5 16C13.5 17.3807 14.6193 18.5 16 18.5H21V22H16C12.6863 22 10 19.3137 10 16Z"
              fill="#FFFFFF"
            />
            <circle cx="21" cy="16" r="2.5" fill="#A78BFA" />
          </svg>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            CODEXA
          </span>
        </button>

        {/* Zone 2: Primary Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          {navLinks.map((item) => {
            const isActive = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleLinkClick(item.view)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-700 dark:border-blue-400 text-slate-900 dark:text-white font-semibold'
                    : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2.5">
              {user.role === 'student' && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((p) => !p)}
                    aria-label="Notifications"
                    className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded bg-blue-700 text-white text-[10px] font-mono font-semibold flex items-center justify-center tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg p-3 z-50">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-semibold text-slate-900 dark:text-white">
                          Notifications
                        </span>
                        {unreadCount > 0 && onMarkAllRead && (
                          <button
                            type="button"
                            onClick={() => {
                              onMarkAllRead();
                            }}
                            className="text-xs text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                        {notifications.length === 0 ? (
                          <p className="py-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                            No notifications yet.
                          </p>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <div
                              key={n.id}
                              className={`py-2.5 text-xs ${
                                n.isRead
                                  ? 'text-slate-500 dark:text-slate-400'
                                  : 'text-slate-900 dark:text-slate-100 font-medium'
                              }`}
                            >
                              <p className="font-semibold">{n.title}</p>
                              <p className="mt-0.5 leading-relaxed">{n.message}</p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  handleLinkClick(user.role === 'admin' ? 'admin' : 'dashboard')
                }
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user.role === 'admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                ) : (
                  <UserIcon className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                )}
                <span className="max-w-28 truncate">{user.fullName}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await logout();
                  handleLinkClick('home');
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-700 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleLinkClick('login')}
                className="px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('register')}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                Register
              </button>
            </div>
          )}

          {/* Mobile Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-2">
          {navLinks.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => handleLinkClick(item.view)}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                currentView === item.view
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  handleLinkClick('home');
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-sm font-medium"
              >
                Logout ({user.fullName})
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleLinkClick('login')}
                  className="flex-1 py-2.5 px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleLinkClick('register')}
                  className="flex-1 py-2.5 px-4 rounded-lg bg-blue-700 text-white text-sm font-semibold"
                >
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
