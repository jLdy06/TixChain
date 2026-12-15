import { ethers } from 'ethers';
import {
  TIXCHAIN_CONTRACT_ABI,
  TIXCHAIN_CONTRACT_NAME,
} from '../contracts/TixChainTicket';

const LOCAL_CHAIN_ID = 31337;
const LOCAL_TEST_MNEMONIC =
  'test test test test test test test test test test test junk';

export interface ContractSummary {
  contractName: string;
  contractAddress: string;
  deployTxHash: string;
  blockNumber: number;
  totalEvents: number;
  totalMinted: number;
}

export interface VerifiedTicketChainData {
  exists: boolean;
  ticketId: string;
  eventId: string;
  owner: string;
  ticketType: string;
  faceValueUsd: number;
  status: 'Valid' | 'Used';
  transferCount: number;
}

export interface OnChainTxLookup {
  found: boolean;
  txHash: string;
  blockNumber?: number;
  actionSummary?: string;
  from?: string;
  to?: string;
  status?: 'Confirmed' | 'Pending' | 'Failed';
  error?: string;
}

function getRpcUrl(): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/api/testnet/rpc`;
  }
  return 'http://127.0.0.1:3000/api/testnet/rpc';
}

function getProvider(): ethers.JsonRpcProvider {
  return new ethers.JsonRpcProvider(getRpcUrl(), LOCAL_CHAIN_ID, {
    staticNetwork: true,
    cacheTimeout: -1,
  });
}

function getLocalTestAccount(accountIndex = 0): {
  address: string;
  privateKey: string;
} {
  const mnemonic = ethers.Mnemonic.fromPhrase(LOCAL_TEST_MNEMONIC);
  const wallet = ethers.HDNodeWallet.fromMnemonic(
    mnemonic,
    `m/44'/60'/0'/0/${accountIndex}`
  );
  return {
    address: wallet.address,
    privateKey: wallet.privateKey,
  };
}

let cachedContractAddress = '';

async function getActiveContractAddress(
  provider: ethers.JsonRpcProvider
): Promise<string> {
  if (cachedContractAddress) {
    try {
      const code = await provider.getCode(cachedContractAddress);
      if (code && code !== '0x') return cachedContractAddress;
    } catch {
      // Refetch below
    }
  }
  const res = await fetch('/api/testnet/status');
  if (!res.ok) {
    throw new Error('Unable to connect to the local blockchain.');
  }
  const data = (await res.json()) as { contractAddress?: string };
  if (!data.contractAddress) {
    throw new Error('Smart contract is not deployed yet.');
  }
  cachedContractAddress = data.contractAddress;
  return cachedContractAddress;
}

export interface LedgerEntry {
  blockNumber: number;
  txHash: string;
  action: string;
  summary: string;
  from: string;
  ticketId?: string;
}

export interface BlockchainLedgerResponse {
  status: ContractSummary;
  entries: LedgerEntry[];
}

export async function fetchBlockchainLedger(): Promise<BlockchainLedgerResponse> {
  const res = await fetch('/api/testnet/ledger');
  if (!res.ok) {
    throw new Error('Unable to load local blockchain ledger.');
  }
  return (await res.json()) as BlockchainLedgerResponse;
}

export async function fetchContractSummary(): Promise<ContractSummary> {
  const res = await fetch('/api/testnet/status');
  if (!res.ok) {
    throw new Error('Unable to fetch local blockchain status.');
  }
  const status = (await res.json()) as {
    contractName?: string;
    contractAddress?: string;
    deployTxHash?: string;
    blockNumber?: number;
    totalEvents?: number;
    totalMinted?: number;
  };
  cachedContractAddress = status.contractAddress || '';
  return {
    contractName: status.contractName || TIXCHAIN_CONTRACT_NAME,
    contractAddress: status.contractAddress || '',
    deployTxHash: status.deployTxHash || '',
    blockNumber: status.blockNumber ?? 0,
    totalEvents: status.totalEvents ?? 0,
    totalMinted: status.totalMinted ?? 0,
  };
}

let txQueue: Promise<unknown> = Promise.resolve();

function enqueueTx<T>(fn: () => Promise<T>): Promise<T> {
  const next = txQueue.then(fn, fn);
  txQueue = next.catch(() => {});
  return next;
}

function decodeRevertMessage(
  err: unknown,
  iface: ethers.Interface
): string {
  const obj = err as {
    revert?: { name?: string; args?: unknown[] };
    data?: string;
    error?: { data?: string; message?: string };
    info?: { error?: { data?: string; message?: string } };
    shortMessage?: string;
    message?: string;
  };

  let name = obj?.revert?.name;
  let args = obj?.revert?.args;

  const candidateData =
    obj?.data || obj?.error?.data || obj?.info?.error?.data;

  if (!name && typeof candidateData === 'string' && candidateData.startsWith('0x')) {
    try {
      const parsed = iface.parseError(candidateData);
      if (parsed) {
        name = parsed.name;
        args = [...parsed.args];
      }
    } catch {
      // Ignore
    }
  }

  if (name === 'TicketAlreadyUsed') {
    return `Ticket ${String(args?.[0] || '')} was already used at the gate (double entry blocked).`;
  }
  if (name === 'TicketNotFound') {
    return `Ticket ${String(args?.[0] || '')} is not recorded on the smart contract.`;
  }
  if (name === 'EventAlreadyExists') {
    return `Event ${String(args?.[0] || '')} is already registered.`;
  }
  return (
    obj?.info?.error?.message ||
    obj?.error?.message ||
    obj?.shortMessage ||
    obj?.message ||
    String(err)
  );
}

export function createEventOnChain(params: {
  eventId: string;
}): Promise<{ txHash: string; blockNumber: number; contractAddress: string }> {
  return enqueueTx(async () => {
    const provider = getProvider();
    const { privateKey } = getLocalTestAccount(1);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contractAddress = await getActiveContractAddress(provider);
    const contract = new ethers.Contract(
      contractAddress,
      TIXCHAIN_CONTRACT_ABI,
      wallet
    );
    const nonce = await provider.getTransactionCount(wallet.address, 'latest');
    try {
      const tx = (await contract.createEvent(params.eventId, {
        nonce,
        gasPrice: 1_000_000_000n,
        gasLimit: 250_000n,
      })) as ethers.TransactionResponse;
      const receipt = await tx.wait(1);
      return {
        txHash: tx.hash,
        blockNumber: receipt?.blockNumber ?? (await provider.getBlockNumber()),
        contractAddress,
      };
    } catch (err) {
      throw new Error(decodeRevertMessage(err, contract.interface));
    }
  });
}

export function mintTicketOnChain(params: {
  ticketId: string;
  eventId: string;
  ticketType: string;
  faceValueUsd: number;
  accountIndex?: number;
}): Promise<{ txHash: string; blockNumber: number; owner: string }> {
  return enqueueTx(async () => {
    const provider = getProvider();
    const { privateKey } = getLocalTestAccount(params.accountIndex ?? 0);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contractAddress = await getActiveContractAddress(provider);
    const contract = new ethers.Contract(
      contractAddress,
      TIXCHAIN_CONTRACT_ABI,
      wallet
    );
    const nonce = await provider.getTransactionCount(wallet.address, 'latest');
    const faceCents = BigInt(Math.max(100, Math.round(params.faceValueUsd * 100)));
    try {
      const tx = (await contract.mintTicket(
        params.ticketId,
        params.eventId,
        params.ticketType,
        faceCents,
        { nonce, gasPrice: 1_000_000_000n, gasLimit: 250_000n }
      )) as ethers.TransactionResponse;
      const receipt = await tx.wait(1);
      return {
        txHash: tx.hash,
        blockNumber: receipt?.blockNumber ?? (await provider.getBlockNumber()),
        owner: wallet.address,
      };
    } catch (err) {
      throw new Error(decodeRevertMessage(err, contract.interface));
    }
  });
}

export function transferTicketOnChain(params: {
  ticketId: string;
  toAddress: string;
}): Promise<{ txHash: string; blockNumber: number }> {
  return enqueueTx(async () => {
    const provider = getProvider();
    const { privateKey } = getLocalTestAccount(0);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contractAddress = await getActiveContractAddress(provider);
    const contract = new ethers.Contract(
      contractAddress,
      TIXCHAIN_CONTRACT_ABI,
      wallet
    );
    const nonce = await provider.getTransactionCount(wallet.address, 'latest');
    try {
      const tx = (await contract.transferTicket(
        params.ticketId,
        ethers.getAddress(params.toAddress),
        { nonce, gasPrice: 1_000_000_000n, gasLimit: 250_000n }
      )) as ethers.TransactionResponse;
      const receipt = await tx.wait(1);
      return {
        txHash: tx.hash,
        blockNumber: receipt?.blockNumber ?? (await provider.getBlockNumber()),
      };
    } catch (err) {
      throw new Error(decodeRevertMessage(err, contract.interface));
    }
  });
}

export function markTicketUsedOnChain(
  ticketId: string
): Promise<{ txHash: string; blockNumber: number }> {
  return enqueueTx(async () => {
    const provider = getProvider();
    const { privateKey } = getLocalTestAccount(2);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contractAddress = await getActiveContractAddress(provider);
    const contract = new ethers.Contract(
      contractAddress,
      TIXCHAIN_CONTRACT_ABI,
      wallet
    );
    const nonce = await provider.getTransactionCount(wallet.address, 'latest');
    try {
      const tx = (await contract.markAsUsed(ticketId, {
        nonce,
        gasPrice: 1_000_000_000n,
        gasLimit: 200_000n,
      })) as ethers.TransactionResponse;
      const receipt = await tx.wait(1);
      return {
        txHash: tx.hash,
        blockNumber: receipt?.blockNumber ?? (await provider.getBlockNumber()),
      };
    } catch (err) {
      throw new Error(decodeRevertMessage(err, contract.interface));
    }
  });
}

export async function verifyTicketOnChain(
  ticketId: string
): Promise<VerifiedTicketChainData> {
  const provider = getProvider();
  const contractAddress = await getActiveContractAddress(provider);
  const contract = new ethers.Contract(
    contractAddress,
    TIXCHAIN_CONTRACT_ABI,
    provider
  );
  const res = (await contract.verifyTicket(ticketId)) as [
    boolean,
    string,
    string,
    string,
    bigint,
    number,
    bigint
  ];
  const exists = Boolean(res[0]);
  return {
    exists,
    ticketId,
    eventId: String(res[1]),
    owner: String(res[2]),
    ticketType: String(res[3]),
    faceValueUsd: Number(res[4]) / 100,
    status: Number(res[5]) === 1 ? 'Used' : 'Valid',
    transferCount: Number(res[6]),
  };
}

function summarizeAction(fnName?: string): string {
  switch (fnName) {
    case 'createEvent':
      return 'Organizer registered event on-chain';
    case 'mintTicket':
      return 'Ticket created and marked Valid on-chain';
    case 'transferTicket':
      return 'Ticket ownership transferred on-chain';
    case 'markAsUsed':
      return 'Gate check-in completed — ticket permanently marked Used';
    default:
      return 'Smart contract record verified';
  }
}

export async function lookupTransactionOnChain(
  txHash: string
): Promise<OnChainTxLookup> {
  const cleanHash = txHash.trim();
  if (!/^0x[a-fA-F0-9]{64}$/.test(cleanHash)) {
    return {
      found: false,
      txHash: cleanHash,
      error: 'Enter a valid transaction ID starting with 0x.',
    };
  }
  try {
    const provider = getProvider();
    const tx = await provider.getTransaction(cleanHash);
    if (!tx) {
      return {
        found: false,
        txHash: cleanHash,
        error: 'Transaction not found on the local blockchain yet.',
      };
    }
    const receipt = await provider.getTransactionReceipt(cleanHash);
    const iface = new ethers.Interface(TIXCHAIN_CONTRACT_ABI);
    let fnName: string | undefined;

    if (tx.data && tx.data !== '0x') {
      try {
        const parsed = iface.parseTransaction({ data: tx.data });
        fnName = parsed?.name;
      } catch {
        // Not a contract call
      }
    }

    return {
      found: true,
      txHash: cleanHash,
      blockNumber: tx.blockNumber ?? undefined,
      actionSummary: summarizeAction(fnName),
      from: tx.from,
      to: receipt?.contractAddress ?? tx.to ?? undefined,
      status: receipt ? (receipt.status === 1 ? 'Confirmed' : 'Failed') : 'Pending',
    };
  } catch (err) {
    return {
      found: false,
      txHash: cleanHash,
      error: err instanceof Error ? err.message : 'Unable to check transaction.',
    };
  }
}
