import React, { useEffect, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import {
  ContractSummary,
  fetchContractSummary,
  lookupTransactionOnChain,
  OnChainTxLookup,
  VerifiedTicketChainData,
  verifyTicketOnChain,
} from '../services/blockchainTracker';
import { PassItem } from '../types/tixchain';
import { DynamicQRCode } from './TicketMedia';

const BlockchainVerificationPanel: React.FC<{ pass: PassItem }> = ({ pass }) => {
  const [summary, setSummary] = useState<ContractSummary | null>(null);
  const [verifiedData, setVerifiedData] =
    useState<VerifiedTicketChainData | null>(null);
  const [txHashInput, setTxHashInput] = useState(pass.txHash || '');
  const [txLookup, setTxLookup] = useState<OnChainTxLookup | null>(null);
  const [loading, setLoading] = useState(false);

  const runVerification = async () => {
    setLoading(true);
    try {
      const [sum, ticket] = await Promise.all([
        fetchContractSummary(),
        verifyTicketOnChain(pass.ticketId),
      ]);
      setSummary(sum);
      setVerifiedData(ticket);
      if (pass.txHash) {
        const lookup = await lookupTransactionOnChain(pass.txHash);
        setTxLookup(lookup);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setTxHashInput(pass.txHash || '');
    setTxLookup(null);
    void runVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pass.ticketId, pass.txHash]);

  const handleLookupTx = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txHashInput.trim()) return;
    setLoading(true);
    try {
      const res = await lookupTransactionOnChain(txHashInput);
      setTxLookup(res);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-[#faf9f7] border border-[#e3e2e0] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-[15px] font-extrabold text-[#1a1c1b]">
            Blockchain Ticket Verification (Local Testnet)
          </h4>
          <p className="text-[12px] text-[#464555]">
            Checked live on the{' '}
            <span className="font-semibold">TixChainTicket</span> smart contract
            {summary?.contractAddress
              ? ` (${summary.contractAddress.slice(0, 8)}...${summary.contractAddress.slice(-6)})`
              : ''}
            .
          </p>
        </div>
        <button
          type="button"
          onClick={runVerification}
          disabled={loading}
          className="px-3.5 py-1.5 rounded-lg bg-[#ffffff] border border-[#c7c4d8] hover:border-[#3525cd] text-[12px] font-bold text-[#1a1c1b] cursor-pointer"
        >
          {loading ? 'Checking...' : 'Check Again'}
        </button>
      </div>

      {verifiedData && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px] bg-[#ffffff] border border-[#e3e2e0] rounded-xl p-4">
          <div>
            <div className="text-[11px] font-bold uppercase text-[#777587]">
              Is This Ticket Real?
            </div>
            <div
              className={`font-bold ${
                verifiedData.exists ? 'text-[#006c49]' : 'text-[#ba1a1a]'
              }`}
            >
              {verifiedData.exists
                ? 'Yes — Recorded On-Chain'
                : 'No — Not Found'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[#777587]">
              Entry Status
            </div>
            <div
              className={`font-bold ${
                verifiedData.status === 'Valid'
                  ? 'text-[#006c49]'
                  : 'text-[#ba1a1a]'
              }`}
            >
              {verifiedData.status === 'Valid'
                ? 'Valid (Unused)'
                : 'Used (Already Scanned)'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase text-[#777587]">
              Current Owner ID
            </div>
            <div className="font-mono text-[12px] text-[#1a1c1b] truncate">
              {verifiedData.owner}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-[12px] font-bold text-[#464555]">
          Transaction Receipt Checker (Optional) — paste any Transaction ID (0x...) from your purchases or transfers to verify which block recorded it:
        </label>
        <form onSubmit={handleLookupTx} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={txHashInput}
            onChange={(e) => setTxHashInput(e.target.value)}
            placeholder="0x... (auto-filled with this ticket's receipt ID)"
            className="flex-1 h-10 px-3 rounded-xl bg-[#ffffff] border border-[#e3e2e0] font-mono text-[12px] focus:border-[#3525cd] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 h-10 rounded-xl bg-[#3525cd] text-white text-[12px] font-bold cursor-pointer"
          >
            Check Receipt
          </button>
        </form>
      </div>

      {txLookup && (
        <div className="p-3.5 rounded-xl bg-[#ffffff] border border-[#e3e2e0] text-[13px] space-y-1">
          {txLookup.found ? (
            <>
              <div className="font-bold text-[#006c49]">
                Confirmed in Block #{txLookup.blockNumber}
              </div>
              <div className="text-[#1a1c1b]">{txLookup.actionSummary}</div>
            </>
          ) : (
            <div className="text-[#464555]">
              {txLookup.error || 'Transaction receipt not found.'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const MyTicketsView: React.FC = () => {
  const { passes, user, accounts, transferTicket, setRoute } = useTixChain();

  const [verifiedPassId, setVerifiedPassId] = useState<string | null>(null);
  const [transferPass, setTransferPass] = useState<PassItem | null>(null);
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [recipientWallet, setRecipientWallet] = useState('');
  const [walletLookupNote, setWalletLookupNote] = useState<{
    found: boolean;
    text: string;
  } | null>(null);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openTransferModal = (pass: PassItem) => {
    setTransferPass(pass);
    setRecipientName('');
    setRecipientEmail('');
    setRecipientWallet('');
    setWalletLookupNote(null);
    setTransferError(null);
  };

  const handleFindRecipientWallet = () => {
    const cleanEmail = recipientEmail.trim().toLowerCase();
    setTransferError(null);
    if (!cleanEmail) {
      setWalletLookupNote({
        found: false,
        text: 'Enter a recipient email address first.',
      });
      return;
    }
    const matched = accounts.find(
      (a) => a.email.trim().toLowerCase() === cleanEmail
    );
    if (!matched) {
      setWalletLookupNote({
        found: false,
        text: 'No registered account found for that email. You can enter a 0x wallet address manually.',
      });
      return;
    }
    setRecipientWallet(matched.walletAddress);
    if (!recipientName.trim()) {
      setRecipientName(matched.name);
    }
    setWalletLookupNote({
      found: true,
      text: `Found wallet for ${matched.name} (${matched.email}).`,
    });
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferPass) return;
    setTransferError(null);
    setSubmitting(true);
    const res = await transferTicket({
      passId: transferPass.id,
      recipientName,
      recipientEmail,
      recipientWallet,
    });
    setSubmitting(false);
    if (res.ok) {
      setTransferPass(null);
    } else {
      setTransferError(res.message);
    }
  };

  if (!user.signedIn) {
    return (
      <div className="max-w-[680px] mx-auto px-6 py-16 text-center space-y-4">
        <h1 className="text-[24px] font-extrabold text-[#1a1c1b]">
          Sign In to View Your Tickets
        </h1>
        <button
          type="button"
          onClick={() => setRoute('auth')}
          className="px-6 py-3 rounded-xl bg-[#3525cd] text-white font-bold text-[14px] cursor-pointer"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1040px] mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
            My Tickets
          </h1>
          <p className="text-[14px] text-[#464555]">
            Active QR passes, blockchain authenticity verification, and ticket
            transfers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRoute('explore')}
          className="px-4 py-2.5 rounded-xl bg-[#3525cd] text-white font-bold text-[13px] cursor-pointer self-start"
        >
          Browse More Events
        </button>
      </div>

      {passes.length === 0 ? (
        <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-10 text-center space-y-3">
          <p className="text-[16px] font-bold text-[#1a1c1b]">
            You do not have any tickets yet
          </p>
          <p className="text-[14px] text-[#464555]">
            Explore published events and purchase a ticket to see your QR pass
            here.
          </p>
          <button
            type="button"
            onClick={() => setRoute('explore')}
            className="px-5 py-2.5 rounded-xl bg-[#3525cd] text-white font-bold text-[14px] cursor-pointer"
          >
            Explore Events
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {passes.map((pass) => {
            const isVerifiedOpen = verifiedPassId === pass.id;

            return (
              <div
                key={pass.id}
                className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-5"
              >
                <div className="flex flex-col md:flex-row gap-6 justify-between">
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-3 text-[13px]">
                      <span
                        className={`font-bold ${
                          pass.status === 'Valid'
                            ? 'text-[#006c49]'
                            : 'text-[#ba1a1a]'
                        }`}
                      >
                        Status: {pass.status}
                      </span>
                      <span className="text-[#777587]">·</span>
                      <span className="font-mono text-[#3525cd] font-bold">
                        {pass.ticketId}
                      </span>
                      {pass.usedAt && (
                        <>
                          <span className="text-[#777587]">·</span>
                          <span className="text-[#464555]">
                            Used at {pass.usedAt}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="text-[20px] font-extrabold text-[#1a1c1b]">
                      {pass.eventTitle}
                    </h2>
                    <div className="text-[14px] text-[#464555]">
                      {pass.eventDate} · {pass.venue}
                    </div>
                    <div className="text-[14px] text-[#1a1c1b] font-semibold">
                      {pass.tierName} · {pass.seatLabel}
                    </div>
                    <div className="text-[12px] text-[#777587] font-mono">
                      Holder: {pass.holderName} · Wallet: {pass.ownerWallet}
                    </div>

                    <div className="pt-2 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setVerifiedPassId(isVerifiedOpen ? null : pass.id)
                        }
                        className="px-4 py-2 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] bg-[#ffffff] text-[13px] font-bold text-[#1a1c1b] cursor-pointer"
                      >
                        {isVerifiedOpen
                          ? 'Hide Blockchain Verification'
                          : 'Verify on Blockchain'}
                      </button>

                      {pass.status === 'Valid' && (
                        <button
                          type="button"
                          onClick={() => openTransferModal(pass)}
                          className="px-4 py-2 rounded-xl bg-[#efeeec] hover:bg-[#e2dfff] text-[13px] font-bold text-[#1a1c1b] cursor-pointer"
                        >
                          Transfer
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-col items-center justify-center bg-[#faf9f7] border border-[#e3e2e0] rounded-xl p-4">
                    <DynamicQRCode
                      seed={`${pass.ticketId}-${pass.ownerWallet}`}
                      size={112}
                      showCountdown={pass.status === 'Valid'}
                      label={pass.ticketId}
                    />
                  </div>
                </div>

                {isVerifiedOpen && <BlockchainVerificationPanel pass={pass} />}
              </div>
            );
          })}
        </div>
      )}

      {transferPass && (
        <div className="fixed inset-0 z-50 bg-[#1a1c1b]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleTransferSubmit}
            className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-extrabold text-[#1a1c1b]">
                Transfer Ticket {transferPass.ticketId}
              </h3>
              <button
                type="button"
                onClick={() => setTransferPass(null)}
                className="text-[#464555] cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <p className="text-[13px] text-[#464555]">
              Ownership transfers execute on the TixChainTicket smart contract
              and update the ticket owner on-chain.
            </p>

            {transferError && (
              <div className="p-3 rounded-xl bg-[#ffdad6] text-[#93000a] text-[13px] font-semibold">
                {transferError}
              </div>
            )}

            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                Recipient Full Name
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Jordan Lee"
                className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                Recipient Email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={recipientEmail}
                  onChange={(e) => {
                    setRecipientEmail(e.target.value);
                    setWalletLookupNote(null);
                  }}
                  placeholder="jordan@tixchain.io"
                  className="flex-1 h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] text-[14px]"
                />
                <button
                  type="button"
                  onClick={handleFindRecipientWallet}
                  className="px-3.5 h-10 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] bg-[#ffffff] text-[12px] font-bold text-[#1a1c1b] cursor-pointer shrink-0"
                >
                  Find Wallet
                </button>
              </div>
              {walletLookupNote && (
                <p
                  className={`mt-1.5 text-[12px] font-semibold ${
                    walletLookupNote.found ? 'text-[#006c49]' : 'text-[#885500]'
                  }`}
                >
                  {walletLookupNote.text}
                </p>
              )}
            </div>

            <div>
              <label className="block text-[12px] font-bold text-[#1a1c1b] mb-1">
                Recipient Wallet Address
              </label>
              <input
                type="text"
                required
                value={recipientWallet}
                onChange={(e) => setRecipientWallet(e.target.value)}
                placeholder="Click Find Wallet above or paste 0x..."
                className="w-full h-10 px-3 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] font-mono text-[12px]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[14px] cursor-pointer"
            >
              {submitting ? 'Submitting to Contract...' : 'Confirm On-Chain Transfer'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
