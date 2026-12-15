import React, { useEffect, useRef, useState } from 'react';
import { ethers } from 'ethers';
import { useTixChain } from '../context/TixChainContext';
import { IMAGES } from '../data/mockData';

export const CustomerProfileView: React.FC = () => {
  const { user, enrollFaceBiometric, updateProfile, signOutUser } = useTixChain();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [email, setEmail] = useState(user.email);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [walletAddress, setWalletAddress] = useState(user.walletAddress);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const openEditProfile = () => {
    setAvatarUrl(user.avatarUrl);
    setEmail(user.email);
    setNewPassword('');
    setShowPassword(false);
    setWalletAddress(user.walletAddress);
    setEditError(null);
    setIsEditing(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setEditError('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
        setEditError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateWallet = () => {
    const created = ethers.Wallet.createRandom();
    setWalletAddress(created.address);
    setEditError(null);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setEditError(null);
    const res = updateProfile({
      avatarUrl,
      email,
      newPassword,
      walletAddress,
    });
    if (res.ok) {
      setIsEditing(false);
      setNewPassword('');
    } else {
      setEditError(res.message);
    }
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera unavailable on this browser. You can use instant enrollment below.'
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setCameraError('Camera permission denied. Use instant enrollment below.');
    }
  };

  const captureAndEnroll = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
    enrollFaceBiometric();
  };

  return (
    <div className="max-w-[900px] mx-auto px-6 py-8 space-y-6">
      <div>
        <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
          Profile &amp; Identity
        </h1>
        <p className="text-[14px] text-[#464555]">
          Your account details, off-chain facial registration, and built-in
          Local Testnet wallet ID.
        </p>
      </div>

      {/* Account Info & Edit Profile */}
      <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={user.avatarUrl || IMAGES.avatarAlex}
              alt={user.name}
              className="w-16 h-16 rounded-full object-cover border border-[#e3e2e0]"
            />
            <div>
              <h2 className="text-[19px] font-extrabold text-[#1a1c1b]">
                {user.name}
              </h2>
              <div className="text-[14px] text-[#464555]">{user.email}</div>
              <div className="text-[12px] text-[#777587] mt-0.5">
                Role: Customer
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isEditing && (
              <button
                type="button"
                onClick={openEditProfile}
                className="px-4 py-2 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[13px] cursor-pointer"
              >
                Edit Profile
              </button>
            )}
            <button
              type="button"
              onClick={signOutUser}
              className="px-4 py-2 rounded-xl border border-[#ba1a1a] text-[#ba1a1a] font-bold text-[13px] cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        {isEditing && (
          <form
            onSubmit={handleSaveProfile}
            className="pt-5 border-t border-[#efeeec] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-extrabold text-[#1a1c1b]">
                Edit Profile
              </h3>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="text-[13px] font-semibold text-[#464555] hover:text-[#1a1c1b] cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-[13px] font-semibold">
                {editError}
              </div>
            )}

            {/* Profile Picture */}
            <div className="space-y-2">
              <label className="block text-[13px] font-bold text-[#1a1c1b]">
                Profile Picture
              </label>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <img
                  src={avatarUrl || IMAGES.avatarAlex}
                  alt="Preview"
                  className="w-14 h-14 rounded-full object-cover border border-[#e3e2e0] shrink-0"
                />
                <div className="flex-1 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="Paste image URL or upload a photo"
                    className="flex-1 h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[13px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 h-10 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] bg-[#ffffff] text-[13px] font-bold text-[#1a1c1b] cursor-pointer shrink-0"
                  >
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(IMAGES.avatarAlex)}
                    className="px-3 h-10 rounded-xl bg-[#efeeec] hover:bg-[#e3e2e0] text-[12px] font-semibold text-[#464555] cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Email */}
              <div>
                <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                  New Password (optional)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Leave blank to keep current"
                    className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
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
            </div>

            {/* Wallet Address */}
            <div>
              <label className="block text-[13px] font-bold text-[#1a1c1b] mb-1">
                Wallet Address
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="0x..."
                  className="flex-1 h-11 px-3.5 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] font-mono text-[13px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleGenerateWallet}
                  className="px-4 h-11 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] bg-[#ffffff] text-[13px] font-bold text-[#1a1c1b] cursor-pointer shrink-0"
                >
                  Generate New Wallet
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl border border-[#e3e2e0] text-[13px] font-bold text-[#464555] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white text-[13px] font-bold cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Off-Chain Facial Registration */}
      <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-bold text-[#1a1c1b]">
              Facial Registration (Off-Chain Storage)
            </h3>
            <p className="text-[13px] text-[#464555]">
              Used by Gate Staff to confirm your identity at entry. Stored
              privately off-chain, never on the blockchain.
            </p>
          </div>
          <span
            className={`text-[13px] font-bold ${
              user.faceEnrolled ? 'text-[#006c49]' : 'text-[#ba1a1a]'
            }`}
          >
            {user.faceEnrolled ? 'Enrolled' : 'Not Enrolled'}
          </span>
        </div>

        {user.faceEnrolled && user.faceTemplateRef && (
          <div className="text-[12px] font-mono bg-[#f4f3f1] px-3.5 py-2 rounded-xl text-[#464555]">
            Off-Chain Face ID: {user.faceTemplateRef}
          </div>
        )}

        {cameraError && (
          <div className="text-[13px] text-[#93000a] bg-[#ffdad6] px-3.5 py-2 rounded-xl">
            {cameraError}
          </div>
        )}

        {cameraOpen && (
          <div className="space-y-3">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full max-w-sm rounded-xl border border-[#e3e2e0] bg-black"
            />
            <button
              type="button"
              onClick={captureAndEnroll}
              className="px-5 py-2.5 rounded-xl bg-[#006c49] text-white font-bold text-[13px] cursor-pointer"
            >
              Capture &amp; Save Facial Profile
            </button>
          </div>
        )}

        {!cameraOpen && (
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={startCamera}
              className="px-4 py-2 rounded-xl bg-[#3525cd] text-white font-bold text-[13px] cursor-pointer"
            >
              {user.faceEnrolled
                ? 'Re-Scan Face with Camera'
                : 'Enroll Face with Camera'}
            </button>
            <button
              type="button"
              onClick={() => enrollFaceBiometric()}
              className="px-4 py-2 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] text-[13px] font-bold text-[#1a1c1b] cursor-pointer"
            >
              Quick Off-Chain Face Enrollment
            </button>
          </div>
        )}
      </div>

      {/* Single Built-In Local Testnet Wallet */}
      <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[17px] font-bold text-[#1a1c1b]">
            Digital Ticket Wallet (Local Testnet)
          </h3>
          <span className="text-[12px] font-bold text-[#006c49]">Active</span>
        </div>
        <p className="text-[13px] text-[#464555]">
          Your built-in ID on our Local Testnet. Whenever you buy or receive a
          ticket, the smart contract records this ID as the owner.
        </p>
        <div className="font-mono text-[13px] bg-[#f4f3f1] px-3.5 py-2.5 rounded-xl text-[#1a1c1b] break-all">
          {user.walletAddress}
        </div>
      </div>
    </div>
  );
};
