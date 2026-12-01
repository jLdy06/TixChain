import React, { useEffect, useMemo, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import {
  anchorPassOnPolygon,
  ensurePassChainHistory,
  fetchLiveBlockInfo,
  hasInjectedWallet,
  LiveBlockStatus,
  OnChainTxLookup,
  POLYGON_NETWORKS,
  PolygonNetworkKey,
  signProvenanceProof,
  verifyPassChainIntegrity,
  verifyTransactionOnChain,
} from '../services/blockchainTracker';
import { PassItem } from '../types/tixchain';

interface BlockchainTrackerPanelProps {
  pass: PassItem;
}

export const BlockchainTrackerPanel: React.FC<BlockchainTrackerPanelProps> = ({
  pass,
}) => {
  const { user, appendPassChainEvent, connectLiveWallet, pushToast } =
    useTixChain();

  const [networkKey, setNetworkKey] = useState<PolygonNetworkKey>('amoy');
  const [liveBlock, setLiveBlock] = useState<LiveBlockStatus | null>(null);
  const [loadingBlock, setLoadingBlock] = useState(false);

  const [signing, setSigning] = useState(false);
  const [anchoring, setAnchoring] = useState(false);

  const [lookupHash, setLookupHash] = useState(
    pass.anchoredTxHash || pass.polygonTxHash
  );
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<OnChainTxLookup | null>(null);

  useEffect(() => {
    setLookupHash(pass.anchoredTxHash || pass.polygonTxHash);
    setLookupResult(null);
  }, [pass.id, pass.anchoredTxHash, pass.polygonTxHash]);

  const loadBlockStatus = async (net: PolygonNetworkKey) => {
    setLoadingBlock(true);
    const status = await fetchLiveBlockInfo(net);
    setLiveBlock(status);
    setLoadingBlock(false);
  };

  useEffect(() => {
    void loadBlockStatus(networkKey);
  }, [networkKey]);

  const chainHistory = useMemo(
    () => ensurePassChainHistory(pass, user.walletAddress),
    [pass, user.walletAddress]
  );

  const integrity = useMemo(
    () => verifyPassChainIntegrity(pass, user.walletAddress),
    [pass, user.walletAddress]
  );

  const walletAvailable = hasInjectedWallet();
  const networkCfg = POLYGON_NETWORKS[networkKey];

  const handleSignProof = async () => {
    setSigning(true);
    try {
      const res = await signProvenanceProof(pass, integrity.rootHash);
      appendPassChainEvent(pass.id, {
        action: 'SIGNED_PROOF',
        label: 'EIP-191 Wallet Attestation Signed',
        actor: res.verifiedSigner,
        details: `Verified ownership signature for #${pass.securityCode}`,
        blockNumber: liveBlock?.blockNumber,
        network: networkCfg.label,
        signature: res.signature,
      });
      pushToast(
        'Cryptographic Proof Signed',
        `EIP-191 signature verified for ${res.verifiedSigner.slice(
          0,
          6
        )}...${res.verifiedSigner.slice(-4)}.`,
        'success'
      );
    } catch (err) {
      pushToast(
        'Wallet Signature Cancelled',
        err instanceof Error ? err.message : 'Unable to sign provenance proof.',
        'warning'
      );
    } finally {
      setSigning(false);
    }
  };

  const handleAnchorOnChain = async () => {
    setAnchoring(true);
    try {
      const res = await anchorPassOnPolygon(pass, integrity.rootHash);
      appendPassChainEvent(pass.id, {
        action: 'ONCHAIN_ANCHOR',
        label: `Anchored on ${res.networkLabel}`,
        actor: res.address,
        details: `Immutable calldata checkpoint confirmed at block #${res.blockNumber.toLocaleString()}`,
        blockNumber: res.blockNumber,
        network: res.networkLabel,
        txHash: res.txHash,
        onChainConfirmed: true,
        setAnchoredTxHash: res.txHash,
      });
      setLookupHash(res.txHash);
      pushToast(
        'Ticket Anchored On-Chain',
        `Transaction ${res.txHash.slice(0, 12)}... confirmed on ${res.networkLabel}.`,
        'success'
      );
    } catch (err) {
      pushToast(
        'On-Chain Anchor Cancelled',
        err instanceof Error
          ? err.message
          : 'Transaction was rejected or wallet has insufficient gas.',
        'warning'
      );
    } finally {
      setAnchoring(false);
    }
  };

  const handleRpcLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupHash.trim()) return;
    setLookingUp(true);
    const res = await verifyTransactionOnChain(lookupHash, networkKey);
    setLookupResult(res);
    setLookingUp(false);
  };

  return (
    <section className="bg-[#ffffff] rounded-3xl p-6 sm:p-7 shadow-sm border border-[#efeeec] space-y-6 no-print">
      {/* Header & Network Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#efeeec] pb-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#e2dfff] text-[#3525cd] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">
              deployed_code
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[20px] font-extrabold text-[#1a1c1b]">
                Blockchain Provenance Tracker
              </h3>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  integrity.valid
                    ? 'bg-[#6cf8bb]/40 text-[#005236]'
                    : 'bg-[#ffdad6] text-[#93000a]'
                }`}
              >
                {integrity.valid
                  ? `Keccak-256 Verified (${integrity.checkedLinks}/${chainHistory.length})`
                  : 'Hash Mismatch Detected'}
              </span>
            </div>
            <p className="text-[13px] text-[#464555] mt-0.5">
              Track every mint, transfer, check-in, and anti-scalp guard on an
              immutable hash-linked Polygon ledger.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={networkKey}
            onChange={(e) =>
              setNetworkKey(e.target.value as PolygonNetworkKey)
            }
            aria-label="Select Polygon RPC network"
            className="h-9 px-3 rounded-xl bg-[#f4f3f1] text-[12px] font-bold text-[#1a1c1b] focus:outline-none focus:ring-2 focus:ring-[#3525cd]"
          >
            <option value="amoy">Polygon Amoy (80002)</option>
            <option value="polygon">Polygon PoS (137)</option>
          </select>
          <button
            type="button"
            onClick={() => void loadBlockStatus(networkKey)}
            disabled={loadingBlock}
            className="h-9 px-3 rounded-xl bg-[#efeeec] hover:bg-[#e3e2e0] text-[12px] font-bold text-[#1a1c1b] flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">
              refresh
            </span>
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* Live Polygon Node & Root Hash Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#f4f3f1] space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#464555] flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                liveBlock?.online ? 'bg-[#006c49]' : 'bg-[#885500]'
              }`}
            />
            <span>
              {liveBlock?.online ? 'Live Polygon RPC' : 'Local Enclave Cache'}
            </span>
          </div>
          <div className="text-[18px] font-extrabold font-mono text-[#1a1c1b] tabular-nums">
            #{liveBlock ? liveBlock.blockNumber.toLocaleString() : 'Syncing...'}
          </div>
          <div className="text-[11px] text-[#777587] truncate">
            {networkCfg.label} · Chain ID {networkCfg.chainId}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#f4f3f1] space-y-1 md:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#464555]">
              Latest Provenance Root (Keccak-256)
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(integrity.rootHash).catch(() => {});
                pushToast(
                  'Root Hash Copied',
                  `${integrity.rootHash.slice(0, 14)}... copied to clipboard.`,
                  'info'
                );
              }}
              className="text-[11px] font-bold text-[#3525cd] hover:underline"
            >
              Copy Hash
            </button>
          </div>
          <div className="text-[13px] font-mono font-bold text-[#3525cd] break-all">
            {integrity.rootHash}
          </div>
          <div className="text-[11px] text-[#464555]">
            Token: <strong>{pass.tokenNumber}</strong> ·{' '}
            {pass.anchoredTxHash ? (
              <a
                href={`${networkCfg.explorerUrl}/tx/${pass.anchoredTxHash}`}
                target="_blank"
                rel="noreferrer"
                className="text-[#006c49] font-bold hover:underline"
              >
                Anchored Tx: {pass.anchoredTxHash.slice(0, 14)}... ↗
              </a>
            ) : (
              <span>Ready for on-chain anchoring</span>
            )}
          </div>
        </div>
      </div>

      {/* Hash-Linked Provenance Timeline */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-[15px] font-bold text-[#1a1c1b]">
            Ticket Lifecycle Chain ({chainHistory.length} Checkpoints)
          </h4>
          <span className="text-[12px] font-mono text-[#777587]">
            previousHash → keccak256
          </span>
        </div>

        <div className="space-y-2.5">
          {chainHistory.map((ev, index) => (
            <div
              key={ev.id}
              className="p-4 rounded-2xl bg-[#faf9f7] border border-[#efeeec] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-[12px] font-extrabold shrink-0 ${
                    ev.action === 'RESALE_BLOCKED'
                      ? 'bg-[#ffdad6] text-[#93000a]'
                      : ev.onChainConfirmed
                      ? 'bg-[#6cf8bb] text-[#005236]'
                      : 'bg-[#e2dfff] text-[#3525cd]'
                  }`}
                >
                  {index + 1}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[14px] font-bold text-[#1a1c1b]">
                      {ev.label}
                    </span>
                    <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-[#efeeec] text-[#464555]">
                      {ev.action}
                    </span>
                    {ev.onChainConfirmed && (
                      <span className="text-[11px] font-bold text-[#006c49]">
                        ● On-Chain Confirmed
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-[#464555]">{ev.details}</p>
                  <div className="text-[11px] font-mono text-[#777587] truncate">
                    Block #{ev.blockNumber.toLocaleString()} · Actor:{' '}
                    {ev.actor.length > 22
                      ? `${ev.actor.slice(0, 10)}...${ev.actor.slice(-6)}`
                      : ev.actor}
                  </div>
                </div>
              </div>

              <div className="sm:text-right shrink-0 space-y-1">
                <div className="text-[11px] font-mono text-[#3525cd]">
                  Hash: {ev.recordHash.slice(0, 12)}...
                </div>
                <div className="text-[11px] text-[#777587]">
                  {new Date(ev.timestamp).toLocaleString()}
                </div>
                {ev.onChainConfirmed && /^0x[a-fA-F0-9]{64}$/.test(ev.txHash) && (
                  <a
                    href={`${networkCfg.explorerUrl}/tx/${ev.txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-[11px] font-bold text-[#006c49] hover:underline"
                  >
                    View on Polygonscan ↗
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MetaMask Signing & On-Chain Anchoring Controls */}
      <div className="p-4 rounded-2xl bg-[#f4f3f1] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-[14px] font-bold text-[#1a1c1b]">
            Web3 Wallet Proof &amp; On-Chain Anchoring
          </div>
          <p className="text-[12px] text-[#464555]">
            {walletAvailable
              ? `MetaMask detected · Sign an EIP-191 attestation or broadcast immutable ticket calldata to ${networkCfg.label}.`
              : 'No browser wallet extension detected — local Keccak-256 hash chaining remains active. Install MetaMask to broadcast on-chain transactions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void connectLiveWallet()}
            className="h-10 px-4 rounded-xl bg-[#ffffff] hover:bg-[#e9e8e6] text-[#1a1c1b] text-[13px] font-bold flex items-center gap-1.5 shadow-xs"
          >
            <span className="material-symbols-outlined text-[17px] text-[#e2761b]">
              account_balance_wallet
            </span>
            <span>Connect Wallet</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSignProof()}
            disabled={signing}
            className="h-10 px-4 rounded-xl bg-[#e2dfff] hover:bg-[#c3c0ff] text-[#0f0069] text-[13px] font-bold flex items-center gap-1.5 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[17px]">
              draw
            </span>
            <span>{signing ? 'Signing...' : 'Sign EIP-191 Proof'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleAnchorOnChain()}
            disabled={anchoring}
            className="h-10 px-4 rounded-xl bg-[#3525cd] hover:bg-[#4f46e5] text-white text-[13px] font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[17px]">
              publish
            </span>
            <span>{anchoring ? 'Anchoring...' : 'Anchor On-Chain'}</span>
          </button>
        </div>
      </div>

      {/* Live Polygon RPC Transaction Inspector */}
      <div className="space-y-3 pt-1">
        <div className="text-[13px] font-bold text-[#1a1c1b]">
          Verify Any Transaction Hash on {networkCfg.label} RPC
        </div>
        <form onSubmit={handleRpcLookup} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={lookupHash}
            onChange={(e) => setLookupHash(e.target.value)}
            placeholder="0x... (66-character Polygon transaction hash)"
            className="flex-1 h-11 px-3.5 rounded-xl bg-[#f4f3f1] font-mono text-[13px] text-[#1a1c1b] focus:bg-[#ffffff] focus:ring-2 focus:ring-[#3525cd] focus:outline-none"
          />
          <button
            type="submit"
            disabled={lookingUp}
            className="h-11 px-5 rounded-xl bg-[#006c49] hover:bg-[#00714d] text-white font-bold text-[13px] shrink-0 disabled:opacity-60"
          >
            {lookingUp ? 'Querying RPC...' : 'Verify on Polygon RPC'}
          </button>
        </form>

        {lookupResult && (
          <div
            className={`p-4 rounded-2xl text-[13px] space-y-1.5 ${
              lookupResult.found
                ? 'bg-[#6cf8bb]/25 text-[#002113]'
                : 'bg-[#f4f3f1] text-[#464555]'
            }`}
          >
            {lookupResult.found ? (
              <>
                <div className="font-bold text-[#005236] flex items-center justify-between flex-wrap gap-2">
                  <span>
                    ✓ On-Chain Transaction {lookupResult.status} · Block #
                    {lookupResult.blockNumber?.toLocaleString() ?? 'Pending'}
                  </span>
                  {lookupResult.explorerUrl && (
                    <a
                      href={lookupResult.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#3525cd] hover:underline"
                    >
                      Open Polygonscan ↗
                    </a>
                  )}
                </div>
                <div className="font-mono text-[12px]">
                  From: {lookupResult.from}
                </div>
                {lookupResult.decodedPayload && (
                  <div className="font-mono text-[12px] break-all bg-[#ffffff]/70 p-2 rounded-lg">
                    Calldata: {lookupResult.decodedPayload}
                  </div>
                )}
              </>
            ) : (
              <div>{lookupResult.error}</div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
