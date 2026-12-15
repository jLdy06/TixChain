import React from 'react';
import { useTixChain } from '../context/TixChainContext';
import { ViewRoute } from '../types/tixchain';

export const Navbar: React.FC = () => {
  const { route, setRoute, user, passes, signOutUser } = useTixChain();

  const isOrganizer = user.signedIn && user.role === 'organizer';
  const isGateStaff = user.signedIn && user.role === 'gate_staff';
  const isCustomer = !user.signedIn || user.role === 'customer';

  const navItems: Array<{ id: ViewRoute; label: string; count?: number }> =
    isOrganizer
      ? [
          { id: 'organizer', label: 'Organizer Dashboard' },
          { id: 'explore', label: 'Explore Events' },
          { id: 'transactions', label: 'Blockchain Ledger' },
        ]
      : isGateStaff
      ? [
          { id: 'gate-staff', label: 'Gate Check-In' },
          { id: 'transactions', label: 'Blockchain Ledger' },
        ]
      : [
          { id: 'explore', label: 'Explore Events' },
          ...(user.signedIn
            ? [
                {
                  id: 'my-tickets' as ViewRoute,
                  label: 'My Tickets',
                  count: passes.length,
                },
                { id: 'transactions' as ViewRoute, label: 'Transactions & Ledger' },
                { id: 'profile' as ViewRoute, label: 'Profile' },
              ]
            : []),
        ];

  const roleBadgeLabel =
    user.role === 'organizer'
      ? 'Organizer'
      : user.role === 'gate_staff'
      ? 'Gate Staff'
      : 'Customer';

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-16 bg-[#faf9f7]/90 backdrop-blur-md border-b border-[#e3e2e0]">
      <div className="max-w-[1280px] mx-auto h-full px-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() =>
            setRoute(
              isOrganizer
                ? 'organizer'
                : isGateStaff
                ? 'gate-staff'
                : 'explore'
            )
          }
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[#3525cd] text-white flex items-center justify-center">
            <span className="material-symbols-outlined text-[18px]">
              confirmation_number
            </span>
          </div>
          <span className="text-[18px] font-extrabold tracking-tight text-[#1a1c1b]">
            TixChain
          </span>
        </button>

        <nav className="flex items-center gap-1 sm:gap-2">
          {navItems.map((item) => {
            const active =
              route === item.id ||
              (item.id === 'explore' &&
                isCustomer &&
                (route === 'details' || route === 'checkout'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`px-3 py-1.5 rounded-lg text-[14px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#e2dfff] text-[#0f0069]'
                    : 'text-[#464555] hover:text-[#1a1c1b] hover:bg-[#efeeec]'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="text-[12px] font-bold text-[#3525cd] tabular-nums">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {user.signedIn ? (
            <>
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#e3e2e0] bg-[#ffffff] text-[13px] font-semibold text-[#1a1c1b]">
                <span>{user.name}</span>
                <span className="text-[#777587]">·</span>
                <span className="text-[#3525cd]">{roleBadgeLabel}</span>
              </div>
              <button
                type="button"
                onClick={signOutUser}
                className="px-3 py-1.5 rounded-lg text-[13px] font-semibold text-[#464555] hover:text-[#ba1a1a] hover:bg-[#ffdad6]/30 cursor-pointer"
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setRoute('auth')}
              className="px-4 py-2 rounded-lg bg-[#3525cd] hover:bg-[#4f46e5] text-white text-[13px] font-bold cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export const Footer: React.FC = () => {
  const { setRoute, user, signOutUser } = useTixChain();

  return (
    <footer className="w-full bg-[#ffffff] border-t border-[#e9e8e6] py-8 mt-14">
      <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-[#464555]">
        <div className="flex items-center gap-2.5">
          <span className="font-extrabold text-[#3525cd]">TixChain</span>
          <span>·</span>
          <span>Local Testnet Event Ticketing &amp; Face Verification</span>
        </div>

        <div className="flex items-center gap-5">
          {user.signedIn && user.role === 'gate_staff' ? (
            <>
              <button
                type="button"
                onClick={() => setRoute('gate-staff')}
                className="hover:text-[#3525cd] cursor-pointer"
              >
                Gate Check-In
              </button>
              <button
                type="button"
                onClick={() => setRoute('transactions')}
                className="hover:text-[#3525cd] cursor-pointer"
              >
                Blockchain Ledger
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setRoute('explore')}
              className="hover:text-[#3525cd] cursor-pointer"
            >
              Explore Events
            </button>
          )}
          {user.signedIn && user.role === 'customer' && (
            <button
              type="button"
              onClick={() => setRoute('my-tickets')}
              className="hover:text-[#3525cd] cursor-pointer"
            >
              My Tickets
            </button>
          )}
          {user.signedIn ? (
            <button
              type="button"
              onClick={signOutUser}
              className="hover:text-[#ba1a1a] cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRoute('auth')}
              className="hover:text-[#3525cd] cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useTixChain();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[90] flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'warning'
            ? 'info'
            : toast.tone === 'info'
            ? 'verified_user'
            : 'check_circle';
        const iconColor =
          toast.tone === 'warning'
            ? 'text-[#ffb95f]'
            : toast.tone === 'info'
            ? 'text-[#c3c0ff]'
            : 'text-[#6ffbbe]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#2f3130] text-[#f1f1ef] px-4 py-3.5 rounded-2xl shadow-2xl flex items-start gap-3 border border-white/10"
          >
            <span
              className={`material-symbols-outlined material-symbols-filled text-[22px] shrink-0 mt-0.5 ${iconColor}`}
            >
              {icon}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-bold leading-tight">{toast.title}</p>
              <p className="text-[12px] text-[#dadad8] mt-0.5 leading-snug">
                {toast.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#dadad8] hover:text-white p-0.5 rounded-md transition-colors cursor-pointer"
              aria-label="Dismiss notification"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
