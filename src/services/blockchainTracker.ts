import { ethers } from 'ethers';
import {
  PassItem,
  TicketChainAction,
  TicketChainEvent,
} from '../types/tixchain';

export type PolygonNetworkKey = 'amoy' | 'polygon';

export interface NetworkConfig {
  key: PolygonNetworkKey;
  label: 'Polygon Amoy' | 'Polygon PoS';
  chainId: number;
  rpcUrl: string;
  explorerUrl: string;
}

export const POLYGON_NETWORKS: Record<PolygonNetworkKey, NetworkConfig> = {
  amoy: {
    key: 'amoy',
    label: 'Polygon Amoy',
    chainId: 80002,
    rpcUrl: 'https://rpc-amoy.polygon.technology',
    explorerUrl: 'https://amoy.polygonscan.com',
  },
  polygon: {
    key: 'polygon',
    label: 'Polygon PoS',
    chainId: 137,
    rpcUrl: 'https://polygon-rpc.com',
    explorerUrl: 'https://polygonscan.com',
  },
};

export interface LiveBlockStatus {
  network: NetworkConfig['label'];
  chainId: number;
  blockNumber: number;
  blockHash: string;
  timestamp: number;
  online: boolean;
}

export interface ChainIntegrityReport {
  valid: boolean;
  checkedLinks: number;
  rootHash: string;
  brokenIndex?: number;
}

export interface OnChainTxLookup {
  found: boolean;
  txHash: string;
  blockNumber?: number;
  from?: string;
  to?: string;
  status?: 'Confirmed' | 'Pending' | 'Failed';
  decodedPayload?: string;
  explorerUrl?: string;
  error?: string;
}

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
}

function getInjectedEthereum(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as { ethereum?: Eip1193Provider };
  return win.ethereum ?? null;
}

export function hasInjectedWallet(): boolean {
  return getInjectedEthereum() !== null;
}

export function computeRecordHash(params: {
  tokenNumber: string;
  action: TicketChainAction;
  actor: string;
  details: string;
  timestamp: string;
  blockNumber: number;
  previousHash: string;
}): string {
  const canonical = JSON.stringify({
    tokenNumber: params.tokenNumber,
    action: params.action,
    actor: params.actor,
    details: params.details,
    timestamp: params.timestamp,
    blockNumber: params.blockNumber,
    previousHash: params.previousHash,
  });
  return ethers.keccak256(ethers.toUtf8Bytes(canonical));
}

export function createChainEvent(params: {
  tokenNumber: string;
  action: TicketChainAction;
  label: string;
  actor: string;
  details: string;
  timestamp?: string;
  blockNumber?: number;
  network?: 'Polygon Amoy' | 'Polygon PoS';
  previousHash?: string;
  txHash?: string;
  signature?: string;
  onChainConfirmed?: boolean;
}): TicketChainEvent {
  const timestamp = params.timestamp || new Date().toISOString();
  const blockNumber = params.blockNumber ?? 19482100;
  const previousHash = params.previousHash || ethers.ZeroHash;
  const recordHash = computeRecordHash({
    tokenNumber: params.tokenNumber,
    action: params.action,
    actor: params.actor,
    details: params.details,
    timestamp,
    blockNumber,
    previousHash,
  });

  return {
    id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    action: params.action,
    label: params.label,
    actor: params.actor,
    details: params.details,
    timestamp,
    blockNumber,
    network: params.network || 'Polygon Amoy',
    previousHash,
    recordHash,
    txHash: params.txHash || recordHash,
    signature: params.signature,
    onChainConfirmed: params.onChainConfirmed ?? false,
  };
}

export function ensurePassChainHistory(
  pass: PassItem,
  ownerAddress: string
): TicketChainEvent[] {
  if (pass.chainHistory && pass.chainHistory.length > 0) {
    return pass.chainHistory;
  }

  const mintTimestamp = '2025-11-01T14:20:00.000Z';
  const genesis = createChainEvent({
    tokenNumber: pass.tokenNumber,
    action: 'MINT',
    label: 'Genesis Pass Minted',
    actor: ownerAddress,
    details: `${pass.tierName} (${pass.seatLabel}) · $${pass.pricePaid.toFixed(2)} USD Fiat Settled`,
    timestamp: mintTimestamp,
    blockNumber: 19482104,
    network: 'Polygon Amoy',
    previousHash: ethers.ZeroHash,
    txHash: pass.polygonTxHash,
    onChainConfirmed: Boolean(pass.anchoredTxHash),
  });

  const history: TicketChainEvent[] = [genesis];

  if (pass.assignedGuestName) {
    const transferEvent = createChainEvent({
      tokenNumber: pass.tokenNumber,
      action: 'TRANSFER',
      label: 'Zero-Fee Pass Transfer',
      actor: `${pass.holderName} -> ${pass.assignedGuestName}`,
      details: `Transferred to ${pass.assignedGuestEmail || pass.assignedGuestName} ($0.00 fee)`,
      timestamp: '2025-11-02T10:15:00.000Z',
      blockNumber: 19485912,
      network: 'Polygon Amoy',
      previousHash: genesis.recordHash,
    });
    history.push(transferEvent);
  }

  if (pass.status === 'Checked In') {
    const prev = history[history.length - 1];
    history.push(
      createChainEvent({
        tokenNumber: pass.tokenNumber,
        action: 'CHECK_IN',
        label: 'Turnstile Face Pass Verified',
        actor: pass.gate,
        details: `Verified entry at ${pass.venue}`,
        timestamp: '2025-11-15T18:12:00.000Z',
        blockNumber: prev.blockNumber + 1840,
        network: 'Polygon Amoy',
        previousHash: prev.recordHash,
      })
    );
  }

  return history;
}

export function verifyPassChainIntegrity(
  pass: PassItem,
  ownerAddress: string
): ChainIntegrityReport {
  const history = ensurePassChainHistory(pass, ownerAddress);
  let expectedPrev = ethers.ZeroHash;

  for (let i = 0; i < history.length; i++) {
    const ev = history[i];
    if (ev.previousHash !== expectedPrev) {
      return {
        valid: false,
        checkedLinks: i,
        rootHash: ev.recordHash,
        brokenIndex: i,
      };
    }
    const recomputed = computeRecordHash({
      tokenNumber: pass.tokenNumber,
      action: ev.action,
      actor: ev.actor,
      details: ev.details,
      timestamp: ev.timestamp,
      blockNumber: ev.blockNumber,
      previousHash: ev.previousHash,
    });
    if (recomputed !== ev.recordHash) {
      return {
        valid: false,
        checkedLinks: i,
        rootHash: recomputed,
        brokenIndex: i,
      };
    }
    expectedPrev = ev.recordHash;
  }

  return {
    valid: true,
    checkedLinks: history.length,
    rootHash: history[history.length - 1]?.recordHash || ethers.ZeroHash,
  };
}

export async function fetchLiveBlockInfo(
  networkKey: PolygonNetworkKey = 'amoy'
): Promise<LiveBlockStatus> {
  const cfg = POLYGON_NETWORKS[networkKey];
  try {
    const provider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId, {
      staticNetwork: true,
    });
    const blockNumber = await Promise.race([
      provider.getBlockNumber(),
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('RPC timeout')), 4500)
      ),
    ]);
    const block = await provider.getBlock(blockNumber);
    return {
      network: cfg.label,
      chainId: cfg.chainId,
      blockNumber,
      blockHash: block?.hash || ethers.ZeroHash,
      timestamp: block?.timestamp || Math.floor(Date.now() / 1000),
      online: true,
    };
  } catch {
    return {
      network: cfg.label,
      chainId: cfg.chainId,
      blockNumber: 19488420,
      blockHash: ethers.keccak256(ethers.toUtf8Bytes(`fallback-${Date.now()}`)),
      timestamp: Math.floor(Date.now() / 1000),
      online: false,
    };
  }
}

export async function verifyTransactionOnChain(
  txHash: string,
  networkKey: PolygonNetworkKey = 'amoy'
): Promise<OnChainTxLookup> {
  const cleanHash = txHash.trim();
  const cfg = POLYGON_NETWORKS[networkKey];

  if (!/^0x[a-fA-F0-9]{64}$/.test(cleanHash)) {
    return {
      found: false,
      txHash: cleanHash,
      error:
        'Hash format is a local/short stub rather than a full 66-char EVM transaction hash (0x + 64 hex). Connect MetaMask and click Anchor Proof On-Chain to mint a live Polygonscan tx hash.',
    };
  }

  try {
    const provider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId, {
      staticNetwork: true,
    });
    const tx = await Promise.race([
      provider.getTransaction(cleanHash),
      new Promise<never>((_, reject) =>
        window.setTimeout(() => reject(new Error('RPC timeout')), 5000)
      ),
    ]);

    if (!tx) {
      return {
        found: false,
        txHash: cleanHash,
        explorerUrl: `${cfg.explorerUrl}/tx/${cleanHash}`,
        error: `No transaction found for this hash on ${cfg.label} RPC. If it is a local Keccak-256 ledger digest, anchor it on-chain via MetaMask first.`,
      };
    }

    const receipt = await provider.getTransactionReceipt(cleanHash);
    let decodedPayload: string | undefined;
    if (tx.data && tx.data !== '0x') {
      try {
        decodedPayload = ethers.toUtf8String(tx.data);
      } catch {
        decodedPayload = tx.data;
      }
    }

    return {
      found: true,
      txHash: cleanHash,
      blockNumber: tx.blockNumber ?? undefined,
      from: tx.from,
      to: tx.to ?? undefined,
      status: receipt
        ? receipt.status === 1
          ? 'Confirmed'
          : 'Failed'
        : 'Pending',
      decodedPayload,
      explorerUrl: `${cfg.explorerUrl}/tx/${cleanHash}`,
    };
  } catch (err) {
    return {
      found: false,
      txHash: cleanHash,
      explorerUrl: `${cfg.explorerUrl}/tx/${cleanHash}`,
      error:
        err instanceof Error
          ? `RPC query failed: ${err.message}`
          : 'Could not reach Polygon RPC.',
    };
  }
}

export async function connectBrowserWallet(): Promise<{
  address: string;
  chainId: number;
  networkName: string;
}> {
  const eth = getInjectedEthereum();
  if (!eth) {
    throw new Error(
      'No Web3 wallet extension detected (e.g. MetaMask). Install MetaMask or use the built-in Keccak-256 provenance verifier.'
    );
  }
  const provider = new ethers.BrowserProvider(eth);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  return {
    address,
    chainId: Number(network.chainId),
    networkName: network.name || `Chain ${network.chainId}`,
  };
}

export async function signProvenanceProof(
  pass: PassItem,
  rootHash: string
): Promise<{
  address: string;
  signature: string;
  verifiedSigner: string;
}> {
  const eth = getInjectedEthereum();
  if (!eth) {
    throw new Error('No MetaMask/Web3 wallet extension found in this browser.');
  }
  const provider = new ethers.BrowserProvider(eth);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();

  const message = [
    'TixChain Ticket Provenance Attestation',
    `Token: ${pass.tokenNumber}`,
    `Security Code: ${pass.securityCode}`,
    `Event: ${pass.eventTitle}`,
    `Root Hash: ${rootHash}`,
    `Timestamp: ${new Date().toISOString()}`,
  ].join('\n');

  const signature = await signer.signMessage(message);
  const verifiedSigner = ethers.verifyMessage(message, signature);

  return { address, signature, verifiedSigner };
}

export async function anchorPassOnPolygon(
  pass: PassItem,
  rootHash: string
): Promise<{
  txHash: string;
  address: string;
  blockNumber: number;
  networkLabel: 'Polygon Amoy' | 'Polygon PoS';
  explorerUrl: string;
}> {
  const eth = getInjectedEthereum();
  if (!eth) {
    throw new Error('No MetaMask/Web3 wallet extension found in this browser.');
  }
  const provider = new ethers.BrowserProvider(eth);
  await provider.send('eth_requestAccounts', []);
  const signer = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  const chainId = Number(network.chainId);

  const payload = `TIXCHAIN_TRACK|${pass.tokenNumber}|${pass.securityCode}|${rootHash}`;
  const data = ethers.hexlify(ethers.toUtf8Bytes(payload));

  const tx = await signer.sendTransaction({
    to: address,
    value: 0n,
    data,
  });

  const receipt = await tx.wait(1);
  const isMainnet = chainId === 137;
  const explorerBase = isMainnet
    ? POLYGON_NETWORKS.polygon.explorerUrl
    : POLYGON_NETWORKS.amoy.explorerUrl;

  return {
    txHash: tx.hash,
    address,
    blockNumber: receipt?.blockNumber || (await provider.getBlockNumber()),
    networkLabel: isMainnet ? 'Polygon PoS' : 'Polygon Amoy',
    explorerUrl: `${explorerBase}/tx/${tx.hash}`,
  };
}
