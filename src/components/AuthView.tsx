import React, { useState } from 'react';
import { useTixChain } from '../context/TixChainContext';

export const AuthView: React.FC = () => {
  const {
    user,
    setRoute,
    signInWithCredentials,
    quickDemoSignIn,
    registerAccount,
    signOutUser,
    pushToast,
  } = useTixChain();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [faceEnrolled, setFaceEnrolled] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  if (user.signedIn) {
    const dashboardRoute =
      user.role === 'organizer'
        ? 'organizer'
        : user.role === 'gate_staff'
        ? 'gate-staff'
        : 'explore';
    const dashboardLabel =
      user.role === 'organizer'
        ? 'Go to Organizer Dashboard'
        : user.role === 'gate_staff'
        ? 'Go to Gate Check-In'
        : 'Browse Events';

    return (
      <div className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-md bg-[#ffffff] rounded-2xl p-8 border border-[#e3e2e0] shadow-[0_12px_32px_rgba(40,35,30,0.06)] space-y-5 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#e2dfff] text-[#3525cd] flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">
              verified_user
            </span>
          </div>
          <div className="space-y-1">
            <h1 className="text-[22px] font-extrabold text-[#1a1c1b]">
              Already Signed In
            </h1>
            <p className="text-[14px] text-[#464555]">
              You are signed in as <strong>{user.name}</strong> ({user.email}).
              Sign out first to sign in with a different account.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setRoute(dashboardRoute)}
              className="w-full h-11 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[14px] cursor-pointer"
            >
              {dashboardLabel}
            </button>
            <button
              type="button"
              onClick={signOutUser}
              className="w-full h-11 rounded-xl border border-[#ba1a1a] text-[#ba1a1a] hover:bg-[#ffdad6]/30 font-bold text-[14px] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'register') {
      if (password.length < 6) {
        pushToast(
          'Password Too Short',
          'Password must be at least 6 characters.',
          'warning'
        );
        return;
      }
      registerAccount({
        name,
        email,
        password,
        faceEnrolled,
      });
      return;
    }

    signInWithCredentials({ email, password });
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-lg bg-[#ffffff] rounded-2xl p-7 sm:p-8 border border-[#e3e2e0] shadow-[0_12px_32px_rgba(40,35,30,0.06)] space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-[24px] font-extrabold text-[#1a1c1b]">
            {mode === 'login' ? 'Sign In to TixChain' : 'Create Customer Account'}
          </h1>
          <p className="text-[14px] text-[#464555]">
            {mode === 'login'
              ? 'Access your Customer, Event Organizer, or Gate Staff portal.'
              : 'Register as a customer to purchase, verify, and transfer tickets.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[#f4f3f1] p-1 rounded-xl border border-[#e3e2e0]">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`py-2 rounded-lg text-[14px] font-bold cursor-pointer ${
              mode === 'login'
                ? 'bg-[#ffffff] text-[#3525cd] border border-[#c7c4d8]'
                : 'text-[#464555]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`py-2 rounded-lg text-[14px] font-bold cursor-pointer ${
              mode === 'register'
                ? 'bg-[#ffffff] text-[#3525cd] border border-[#c7c4d8]'
                : 'text-[#464555]'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full h-11 px-4 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@tixchain.io"
              className="w-full h-11 px-4 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full h-11 pl-4 pr-11 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-2.5 text-[#464555] cursor-pointer"
                aria-label="Toggle password visibility"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <label className="flex items-start gap-3 p-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] cursor-pointer">
              <input
                type="checkbox"
                checked={faceEnrolled}
                onChange={(e) => setFaceEnrolled(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#3525cd]"
              />
              <span className="text-[13px] text-[#464555]">
                <strong className="text-[#1a1c1b] block">
                  Register Facial Verification (Off-Chain)
                </strong>
                Required for biometric check-in at event gates. Stored off-chain only.
              </span>
            </label>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px] cursor-pointer"
          >
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="pt-4 border-t border-[#efeeec] space-y-2.5">
          <div className="text-[12px] font-bold uppercase tracking-wider text-[#777587]">
            Quick Demo Access (3 System Roles)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickDemoSignIn('customer')}
              className="p-2.5 rounded-xl border border-[#e3e2e0] hover:border-[#3525cd] bg-[#faf9f7] text-left cursor-pointer"
            >
              <div className="text-[13px] font-bold text-[#1a1c1b]">
                Customer
              </div>
              <div className="text-[11px] text-[#464555]">Alex Rivera</div>
            </button>
            <button
              type="button"
              onClick={() => quickDemoSignIn('organizer')}
              className="p-2.5 rounded-xl border border-[#e3e2e0] hover:border-[#3525cd] bg-[#faf9f7] text-left cursor-pointer"
            >
              <div className="text-[13px] font-bold text-[#1a1c1b]">
                Event Organizer
              </div>
              <div className="text-[11px] text-[#464555]">Maya Chen</div>
            </button>
            <button
              type="button"
              onClick={() => quickDemoSignIn('gate_staff')}
              className="p-2.5 rounded-xl border border-[#e3e2e0] hover:border-[#3525cd] bg-[#faf9f7] text-left cursor-pointer"
            >
              <div className="text-[13px] font-bold text-[#1a1c1b]">
                Gate Staff
              </div>
              <div className="text-[11px] text-[#464555]">Marcus Vance</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
