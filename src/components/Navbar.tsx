import React, { useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { ViewRoute } from '../types/tixchain';

export const Navbar: React.FC = () => {
  const { route, setRoute, user } = useTixChain();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (route === 'organizer') return null;

  const isStaffOrOrg =
    user.signedIn && (user.role === 'organizer' || user.role === 'admin');

  const navLinks: Array<{ id: ViewRoute; label: string }> = [
    { id: 'explore', label: 'Explore Events' },
    { id: 'details', label: 'Event Details' },
    ...(user.signedIn
      ? [
          { id: 'my-tickets' as ViewRoute, label: 'My Tickets' },
          { id: 'profile' as ViewRoute, label: 'Face Pass' },
        ]
      : []),
    ...(isStaffOrOrg
      ? [{ id: 'organizer' as ViewRoute, label: 'Organizer' }]
      : []),
  ];

  const handleNav = (id: ViewRoute) => {
    setRoute(id);
    setMobileOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-20 bg-[#faf9f7]/92 backdrop-blur-xl border-b border-[#e9e8e6] no-print">
      <div className="max-w-[1280px] mx-auto h-full px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('explore')}
          className="flex items-center gap-2.5 shrink-0 whitespace-nowrap text-left focus:outline-none group"
        >
          <span className="w-9 h-9 rounded-xl bg-[#3525cd] text-white flex items-center justify-center shadow-sm group-hover:bg-[#4f46e5] transition-colors">
            <span className="material-symbols-outlined text-[21px]">
              confirmation_number
            </span>
          </span>
          <span className="text-[20px] font-extrabold tracking-tight text-[#1a1c1b] whitespace-nowrap">
            TixChain
          </span>
        </button>

        {/* Zone 2: Primary Navigation (5 concise 1-2 word links) */}
        <nav
          className="hidden lg:flex items-center gap-1.5 bg-[#f4f3f1] p-1 rounded-full"
          aria-label="Primary Navigation"
        >
          {navLinks.map((item) => {
            const active =
              route === item.id ||
              (item.id === 'details' && route === 'checkout');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`px-4 py-1.5 rounded-full text-[14px] font-semibold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[#4f46e5] text-white shadow-sm'
                    : 'text-[#464555] hover:text-[#1a1c1b] hover:bg-[#e9e8e6]/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Account / Auth Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav(user.signedIn ? 'profile' : 'auth')}
            className="hidden sm:inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#3525cd] text-white hover:bg-[#4f46e5] text-[14px] font-semibold whitespace-nowrap shrink-0 shadow-sm transition-colors"
          >
            {user.signedIn ? (
              <>
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-full object-cover ring-1 ring-white/40"
                />
                <span>{user.name}</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[18px]">
                  person
                </span>
                <span>Sign In</span>
              </>
            )}
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden w-10 h-10 rounded-xl bg-[#efeeec] text-[#1a1c1b] flex items-center justify-center hover:bg-[#e3e2e0] transition-colors"
            aria-label="Toggle navigation menu"
          >
            <span className="material-symbols-outlined text-[22px]">
              {mobileOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#ffffff] border-b border-[#e3e2e0] px-6 py-4 shadow-lg space-y-2">
          {navLinks.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-[15px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#3525cd] text-white'
                    : 'text-[#1a1c1b] hover:bg-[#f4f3f1]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav('auth')}
            className="w-full text-left px-4 py-2.5 rounded-xl text-[15px] font-semibold bg-[#e2dfff] text-[#0f0069]"
          >
            {user.signedIn ? `Account (${user.name})` : 'Sign In / Create Account'}
          </button>
        </div>
      )}
    </header>
  );
};
