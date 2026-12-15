import React, { useEffect, useRef, useState } from 'react';
import {
  GateVerificationResult,
  useTixChain,
} from '../context/TixChainContext';

export const GateStaffView: React.FC = () => {
  const {
    events,
    allPasses,
    gateLogs,
    verifyGateEntry,
    completeGateCheckIn,
  } = useTixChain();

  const [selectedEventId, setSelectedEventId] = useState(
    events[0]?.id || 'evt-symphony'
  );
  const [ticketIdInput, setTicketIdInput] = useState('');
  const [verification, setVerification] =
    useState<GateVerificationResult | null>(null);
  const [faceMatchStatus, setFaceMatchStatus] = useState<
    'pending' | 'matched' | 'mismatch'
  >('pending');
  const [checkingIn, setCheckingIn] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const eventTickets = allPasses.filter((p) => p.eventId === selectedEventId);
  const selectedEvent =
    events.find((e) => e.id === selectedEventId) || events[0];

  const handleVerifyTicket = async (idOverride?: string) => {
    const targetId = (idOverride ?? ticketIdInput).trim();
    if (!targetId) return;
    setTicketIdInput(targetId);
    setVerifying(true);
    setFaceMatchStatus('pending');
    try {
      const res = await verifyGateEntry(targetId, selectedEventId);
      setVerification(res);
    } finally {
      setVerifying(false);
    }
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 50);
    } catch {
      // Camera optional in desktop PoC
    }
  };

  const handleFaceVerify = (matched: boolean) => {
    setFaceMatchStatus(matched ? 'matched' : 'mismatch');
  };

  const handleCompleteCheckIn = async () => {
    if (!verification) return;
    setCheckingIn(true);
    const res = await completeGateCheckIn(
      verification.ticketId,
      selectedEventId,
      verification.holderName
    );
    setCheckingIn(false);
    if (res.ok) {
      // Re-query on-chain state to show Used status immediately
      const refreshed = await verifyGateEntry(
        verification.ticketId,
        selectedEventId
      );
      setVerification(refreshed);
    }
  };

  const canCheckIn =
    verification &&
    verification.existsOnChain &&
    verification.matchesSelectedEvent &&
    verification.onChainData.status === 'Valid' &&
    (!selectedEvent?.faceRequired || faceMatchStatus === 'matched');

  return (
    <div className="max-w-[1120px] mx-auto px-6 py-8 space-y-6">
      {/* Header & Step 1: Select Event */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
            Gate Staff Check-In
          </h1>
          <p className="text-[14px] text-[#464555]">
            Scan QR ticket, verify authenticity on blockchain, match face
            profile, and complete check-in.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-[13px] font-bold text-[#464555]">
            Active Event:
          </label>
          <select
            value={selectedEventId}
            onChange={(e) => {
              setSelectedEventId(e.target.value);
              setVerification(null);
              setFaceMatchStatus('pending');
            }}
            className="h-10 px-3.5 rounded-xl bg-[#ffffff] border border-[#e3e2e0] text-[14px] font-semibold text-[#1a1c1b]"
          >
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Step 2: Scan QR / Ticket ID */}
        <section className="lg:col-span-6 bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold text-[#1a1c1b]">
              1. Scan QR Ticket
            </h2>
            <button
              type="button"
              onClick={toggleCamera}
              className="px-3 py-1.5 rounded-lg border border-[#c7c4d8] hover:border-[#3525cd] text-[12px] font-bold cursor-pointer"
            >
              {cameraActive ? 'Close Camera' : 'Open Camera Scanner'}
            </button>
          </div>

          {cameraActive && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-52 object-cover rounded-xl border border-[#e3e2e0] bg-black"
            />
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleVerifyTicket();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={ticketIdInput}
              onChange={(e) => setTicketIdInput(e.target.value)}
              placeholder="Enter or scan Ticket ID (e.g. TX-99420-ALX)"
              className="flex-1 h-11 px-3.5 rounded-xl bg-[#f4f3f1] border border-[#e3e2e0] font-mono text-[13px] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
            />
            <button
              type="submit"
              disabled={verifying}
              className="px-5 h-11 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white font-bold text-[13px] cursor-pointer"
            >
              {verifying ? 'Verifying...' : 'Verify Ticket'}
            </button>
          </form>

          {eventTickets.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="text-[12px] font-bold text-[#777587]">
                Issued Tickets for {selectedEvent?.title}:
              </div>
              <div className="flex flex-wrap gap-2">
                {eventTickets.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => void handleVerifyTicket(t.ticketId)}
                    className="px-3 py-1.5 rounded-lg bg-[#f4f3f1] hover:bg-[#e2dfff] border border-[#e3e2e0] text-[12px] font-mono font-bold text-[#1a1c1b] cursor-pointer"
                  >
                    {t.ticketId} ({t.status})
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Step 3 & 4: Blockchain Verification + Facial Recognition + Check-In */}
        <section className="lg:col-span-6 bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-6 space-y-5">
          <h2 className="text-[17px] font-bold text-[#1a1c1b]">
            2. Blockchain &amp; Facial Verification
          </h2>

          {!verification ? (
            <p className="text-[14px] text-[#777587]">
              Scan or enter a Ticket ID on the left to query the smart contract
              and check ticket status.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Contract Read Result */}
              <div className="p-4 rounded-xl bg-[#faf9f7] border border-[#e3e2e0] space-y-2 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#3525cd]">
                    {verification.ticketId}
                  </span>
                  <span
                    className={`font-bold ${
                      !verification.existsOnChain ||
                      !verification.matchesSelectedEvent ||
                      verification.onChainData.status === 'Used'
                        ? 'text-[#ba1a1a]'
                        : 'text-[#006c49]'
                    }`}
                  >
                    {!verification.existsOnChain
                      ? 'Invalid / Not on Contract'
                      : !verification.matchesSelectedEvent
                      ? 'Wrong Event'
                      : verification.onChainData.status === 'Used'
                      ? 'Already Used (Entry Blocked)'
                      : 'Valid on Smart Contract'}
                  </span>
                </div>

                {verification.existsOnChain && (
                  <div className="space-y-1 text-[#464555]">
                    <div>
                      <strong>Holder:</strong> {verification.holderName}
                    </div>
                    <div>
                      <strong>Tier:</strong>{' '}
                      {verification.onChainData.ticketType}
                    </div>
                    <div className="font-mono text-[12px] break-all">
                      <strong>Owner Wallet:</strong>{' '}
                      {verification.onChainData.owner}
                    </div>
                  </div>
                )}
              </div>

              {/* Facial Recognition Step (FR-25) */}
              {verification.existsOnChain &&
                verification.matchesSelectedEvent &&
                verification.onChainData.status === 'Valid' && (
                  <div className="p-4 rounded-xl bg-[#faf9f7] border border-[#e3e2e0] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold text-[#1a1c1b]">
                        3. Off-Chain Facial Recognition
                      </span>
                      <span
                        className={`text-[12px] font-bold ${
                          faceMatchStatus === 'matched'
                            ? 'text-[#006c49]'
                            : faceMatchStatus === 'mismatch'
                            ? 'text-[#ba1a1a]'
                            : 'text-[#777587]'
                        }`}
                      >
                        {faceMatchStatus === 'matched'
                          ? 'Face Matched'
                          : faceMatchStatus === 'mismatch'
                          ? 'Face Mismatch'
                          : verification.faceEnrolled
                          ? 'Template Ready'
                          : 'No Face Enrolled'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleFaceVerify(true)}
                        className="px-3.5 py-2 rounded-lg bg-[#006c49] text-white text-[12px] font-bold cursor-pointer"
                      >
                        Verify Face Match
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFaceVerify(false)}
                        className="px-3.5 py-2 rounded-lg border border-[#ba1a1a] text-[#ba1a1a] text-[12px] font-bold cursor-pointer"
                      >
                        Report Mismatch
                      </button>
                    </div>
                  </div>
                )}

              {/* Check-In Button / Double-Entry Block Button */}
              {verification.existsOnChain &&
                verification.matchesSelectedEvent && (
                  <button
                    type="button"
                    disabled={
                      checkingIn ||
                      (verification.onChainData.status === 'Valid' &&
                        !canCheckIn)
                    }
                    onClick={handleCompleteCheckIn}
                    className={`w-full h-11 rounded-xl font-bold text-[14px] cursor-pointer ${
                      verification.onChainData.status === 'Used'
                        ? 'bg-[#ba1a1a] text-white'
                        : 'bg-[#3525cd] hover:bg-[#4f46e5] disabled:opacity-40 text-white'
                    }`}
                  >
                    {checkingIn
                      ? 'Updating Smart Contract...'
                      : verification.onChainData.status === 'Used'
                      ? 'Test Double-Entry Scan (Contract Will Reject)'
                      : 'Complete Check-In (Mark Used On-Chain)'}
                  </button>
                )}
            </div>
          )}
        </section>
      </div>

      {/* Check-In History Log */}
      <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#efeeec]">
          <h2 className="text-[17px] font-bold text-[#1a1c1b]">
            Recent Gate Verification Log ({gateLogs.length})
          </h2>
        </div>
        {gateLogs.length === 0 ? (
          <div className="p-6 text-center text-[14px] text-[#777587]">
            No gate scans performed yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#f4f3f1] text-[12px] font-bold uppercase text-[#464555]">
                  <th className="py-2.5 px-4">Ticket ID</th>
                  <th className="py-2.5 px-4">Visitor</th>
                  <th className="py-2.5 px-4">Result</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-4">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efeeec]">
                {gateLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-3 px-4 font-mono font-bold text-[#3525cd]">
                      {log.ticketId}
                    </td>
                    <td className="py-3 px-4 font-medium">{log.visitorName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-bold ${
                          log.result === 'Approved'
                            ? 'text-[#006c49]'
                            : 'text-[#ba1a1a]'
                        }`}
                      >
                        {log.result}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#464555]">{log.reason}</td>
                    <td className="py-3 px-4 text-[#777587]">{log.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
