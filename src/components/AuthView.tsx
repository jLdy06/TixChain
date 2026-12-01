import React, { useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import { DEMO_ACCOUNTS } from '../data/mockData';

export const AuthView: React.FC = () => {
  const {
    user,
    signInWithCredentials,
    registerAccount,
    signInUser,
    signOutUser,
    pushToast,
  } = useTixChain();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [legalName, setLegalName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [enableFacePass, setEnableFacePass] = useState(true);
  const [agreeCharter, setAgreeCharter] = useState(true);

  const strengthScore = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }, [password]);

  const handleModeChange = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setLegalName('');
    setEmail('');
    setPassword('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'register') {
      if (!agreeCharter) {
        pushToast(
          'Anti-Scalp Charter Required',
          'Please confirm agreement to the Fair Ticketing Charter.',
          'warning'
        );
        return;
      }
      if (password.length < 6) {
        pushToast(
          'Password Too Short',
          'Please choose a password with at least 6 characters.',
          'warning'
        );
        return;
      }
      registerAccount({
        name: legalName,
        email,
        password,
        role: 'attendee',
        facePassEnrolled: enableFacePass,
      });
      return;
    }

    signInWithCredentials({
      email,
      password,
    });
  };

  const handleMetaMaskVerify = () => {
    const customerAccount = DEMO_ACCOUNTS[0];
    pushToast(
      'MetaMask Read-Only Signature Verified',
      'Zero gas required. Attestation linked strictly for passholder ownership proof.',
      'success'
    );
    signInUser({
      name: customerAccount.name,
      email: customerAccount.email,
      role: 'attendee',
      facePassEnrolled: true,
    });
  };

  return (
    <div className="min-h-[calc(100vh-5rem)] flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-lg bg-[#ffffff] rounded-3xl p-7 sm:p-9 shadow-[0_14px_40px_rgba(40,35,30,0.08)] border border-[#efeeec] space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#3525cd] text-white flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[26px]">
              confirmation_number
            </span>
          </div>
          <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
            {mode === 'login' ? 'Sign In to TixChain' : 'Create Fair Pass Account'}
          </h1>
          <p className="text-[14px] text-[#464555]">
            {mode === 'login'
              ? 'Enter your email and password to access your account.'
              : 'Create a verified passholder account with Face Pass protection.'}
          </p>
        </div>

        {/* Log In / Create Account Toggle */}
        <div className="grid grid-cols-2 bg-[#f4f3f1] p-1 rounded-2xl">
          <button
            type="button"
            onClick={() => handleModeChange('login')}
            className={`py-2.5 rounded-xl text-[14px] font-bold transition-all ${
              mode === 'login'
                ? 'bg-[#ffffff] text-[#3525cd] shadow-xs'
                : 'text-[#464555]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('register')}
            className={`py-2.5 rounded-xl text-[14px] font-bold transition-all ${
              mode === 'register'
                ? 'bg-[#ffffff] text-[#3525cd] shadow-xs'
                : 'text-[#464555]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                Full Legal Name (Matches ID)
              </label>
              <input
                type="text"
                required
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full h-12 px-4 rounded-xl bg-[#f4f3f1] text-[15px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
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
              className="w-full h-12 px-4 rounded-xl bg-[#f4f3f1] text-[15px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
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
                className="w-full h-12 pl-4 pr-11 rounded-xl bg-[#f4f3f1] text-[15px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-3 text-[#777587] hover:text-[#1a1c1b]"
                aria-label="Toggle password visibility"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            {/* 4-bar password strength meter (registration only) */}
            {mode === 'register' && (
              <div className="grid grid-cols-4 gap-1.5 mt-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full transition-colors ${
                      idx < strengthScore ? 'bg-[#006c49]' : 'bg-[#e9e8e6]'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {mode === 'register' && (
            <div className="space-y-2.5 pt-1">
              <label className="flex items-start gap-3 p-3 rounded-xl bg-[#f4f3f1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableFacePass}
                  onChange={(e) => setEnableFacePass(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#3525cd]"
                />
                <span className="text-[13px] text-[#464555]">
                  <strong className="text-[#1a1c1b] block">
                    Enable Instant Touchless Face Pass
                  </strong>
                  Local biometric enclave hash—never uploaded externally.
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl bg-[#f4f3f1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreeCharter}
                  onChange={(e) => setAgreeCharter(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#3525cd]"
                />
                <span className="text-[13px] text-[#464555]">
                  <strong className="text-[#1a1c1b] block">
                    Fair Ticketing &amp; Anti-Scalp Charter
                  </strong>
                  Enforces strict resale price ceilings and $0.00 friend
                  transfers.
                </span>
              </label>
            </div>
          )}

          <button
            type="submit"
            className="w-full h-13 rounded-2xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[15px] shadow-md transition-colors"
          >
            {mode === 'login'
              ? 'Sign In with Email & Password'
              : 'Create Account'}
          </button>
        </form>

        <div className="relative flex items-center justify-center">
          <div className="w-full h-px bg-[#e3e2e0]" />
          <span className="absolute bg-[#ffffff] px-3 text-[11px] font-bold uppercase tracking-wider text-[#777587]">
            Or verify ownership key
          </span>
        </div>

        <button
          type="button"
          onClick={handleMetaMaskVerify}
          className="w-full h-12 rounded-2xl bg-[#f4f3f1] hover:bg-[#e9e8e6] text-[#1a1c1b] font-bold text-[14px] flex items-center justify-center gap-2.5 transition-colors"
        >
          <span className="material-symbols-outlined text-[#e2761b]">
            account_balance_wallet
          </span>
          <span>Verify with MetaMask (Read-Only · Zero Gas)</span>
        </button>

        {user.signedIn && (
          <div className="pt-2 border-t border-[#efeeec] flex items-center justify-between text-[13px]">
            <span className="text-[#464555]">
              Signed in as <strong>{user.name}</strong> ({user.email})
            </span>
            <button
              type="button"
              onClick={signOutUser}
              className="font-bold text-[#ba1a1a] hover:underline"
            >
              Log Out
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
