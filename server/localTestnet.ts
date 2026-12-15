import type { Express, Request, Response } from 'express';
import { ethers } from 'ethers';
import {
  TIXCHAIN_CONTRACT_ABI,
  TIXCHAIN_CONTRACT_BYTECODE,
  TIXCHAIN_CONTRACT_NAME,
} from '../src/contracts/TixChainTicket.ts';

export const LOCAL_CHAIN_ID = 31337;
export const LOCAL_CHAIN_ID_HEX = '0x7a69';
export const LOCAL_TEST_MNEMONIC =
  'test test test test test test test test test test test junk';

interface EvmLog {
  address: string;
  topics: string[];
  data: string;
  blockNumber: string;
  transactionHash: string;
  transactionIndex: string;
  blockHash: string;
  logIndex: string;
  removed: boolean;
}

interface MinedTx {
  hash: string;
  nonce: string;
  blockHash: string;
  blockNumber: string;
  transactionIndex: string;
  from: string;
  to: string | null;
  value: string;
  gas: string;
  gasPrice: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  input: string;
  type: string;
  chainId: string;
  r: string;
  s: string;
  v: string;
  yParity: string;
}

interface MinedReceipt {
  transactionHash: string;
  transactionIndex: string;
  blockHash: string;
  blockNumber: string;
  from: string;
  to: string | null;
  cumulativeGasUsed: string;
  gasUsed: string;
  effectiveGasPrice: string;
  contractAddress: string | null;
  logs: EvmLog[];
  logsBloom: string;
  status: string;
  type: string;
}

interface MinedBlock {
  number: string;
  hash: string;
  parentHash: string;
  nonce: string;
  sha3Uncles: string;
  logsBloom: string;
  transactionsRoot: string;
  stateRoot: string;
  receiptsRoot: string;
  miner: string;
  difficulty: string;
  totalDifficulty: string;
  extraData: string;
  size: string;
  gasLimit: string;
  gasUsed: string;
  timestamp: string;
  baseFeePerGas: string;
  transactions: MinedTx[];
}

interface ContractEventRecord {
  exists: boolean;
  organizer: string;
}

interface ContractTicketRecord {
  exists: boolean;
  eventId: string;
  owner: string;
  ticketType: string;
  faceValueCents: bigint;
  status: number; // 0 = Valid, 1 = Used
  transferCount: bigint;
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method: string;
  params?: unknown[];
}

const GAS_PRICE_WEI = 1_000_000_000n;
const DEFAULT_PREFUND_WEI = ethers.parseEther('10000');
const EMPTY_BLOOM = '0x' + '0'.repeat(512);
const contractInterface = new ethers.Interface(TIXCHAIN_CONTRACT_ABI);

class ContractRevertError extends Error {
  public readonly data: string;

  constructor(message: string, data: string) {
    super(message);
    this.data = data;
  }
}

class LocalTestnetEngine {
  private balances = new Map<string, bigint>();
  private nonces = new Map<string, number>();
  private codeByAddress = new Map<string, string>();
  private blocks: MinedBlock[] = [];
  private blocksByHash = new Map<string, MinedBlock>();
  private txsByHash = new Map<string, MinedTx>();
  private receiptsByHash = new Map<string, MinedReceipt>();
  private coinbaseAddress: string;

  public contractAddress = '';
  public deployTxHash = '';
  private platformAdmin = '';
  private totalEvents = 0n;
  private totalMinted = 0n;
  private contractEvents = new Map<string, ContractEventRecord>();
  private contractTickets = new Map<string, ContractTicketRecord>();

  constructor() {
    const root = ethers.Mnemonic.fromPhrase(LOCAL_TEST_MNEMONIC);
    const deployer = ethers.HDNodeWallet.fromMnemonic(root, "m/44'/60'/0'/0/0");
    this.coinbaseAddress = deployer.address.toLowerCase();
    this.platformAdmin = ethers.getAddress(deployer.address);

    for (let i = 0; i < 5; i++) {
      const acct = ethers.HDNodeWallet.fromMnemonic(
        root,
        `m/44'/60'/0'/0/${i}`
      );
      this.balances.set(acct.address.toLowerCase(), DEFAULT_PREFUND_WEI);
      this.nonces.set(acct.address.toLowerCase(), 0);
    }

    const genesisHash = ethers.keccak256(
      ethers.toUtf8Bytes('tixchain-local-testnet-genesis-31337')
    );
    const genesis: MinedBlock = {
      number: '0x0',
      hash: genesisHash,
      parentHash: ethers.ZeroHash,
      nonce: '0x0000000000000000',
      sha3Uncles: ethers.ZeroHash,
      logsBloom: EMPTY_BLOOM,
      transactionsRoot: ethers.ZeroHash,
      stateRoot: ethers.ZeroHash,
      receiptsRoot: ethers.ZeroHash,
      miner: this.coinbaseAddress,
      difficulty: '0x0',
      totalDifficulty: '0x0',
      extraData: '0x',
      size: '0x200',
      gasLimit: ethers.toQuantity(30_000_000n),
      gasUsed: '0x0',
      timestamp: ethers.toQuantity(Math.floor(Date.now() / 1000) - 12),
      baseFeePerGas: ethers.toQuantity(GAS_PRICE_WEI),
      transactions: [],
    };
    this.blocks.push(genesis);
    this.blocksByHash.set(genesisHash, genesis);

    this.bootstrapDeployContract(deployer);
  }

  private signTxSync(
    wallet: ethers.HDNodeWallet,
    txLike: ethers.TransactionLike
  ): string {
    const tx = ethers.Transaction.from(txLike);
    tx.signature = wallet.signingKey.sign(tx.unsignedHash);
    return tx.serialized;
  }

  private bootstrapDeployContract(deployer: ethers.HDNodeWallet): void {
    const signedDeployTx = this.signTxSync(deployer, {
      type: 2,
      chainId: LOCAL_CHAIN_ID,
      nonce: 0,
      maxFeePerGas: GAS_PRICE_WEI * 2n,
      maxPriorityFeePerGas: GAS_PRICE_WEI,
      gasLimit: 2_000_000n,
      value: 0n,
      data: TIXCHAIN_CONTRACT_BYTECODE,
    });
    this.deployTxHash = this.sendRawTransaction(signedDeployTx);
    const deployReceipt = this.receiptsByHash.get(this.deployTxHash.toLowerCase());
    this.contractAddress = deployReceipt?.contractAddress || '';

    let nonce = 1;

    // Seed initial catalog events on-chain
    const seedEvents = [
      'evt-symphony',
      'evt-aura',
      'evt-tech-summit',
      'evt-soccer',
      'evt-jazz',
      'evt-family',
      'evt-ballet',
    ];

    for (const eventId of seedEvents) {
      const calldata = contractInterface.encodeFunctionData('createEvent', [
        eventId,
      ]);
      const signedCreate = this.signTxSync(deployer, {
        type: 2,
        chainId: LOCAL_CHAIN_ID,
        nonce,
        to: this.contractAddress,
        maxFeePerGas: GAS_PRICE_WEI * 2n,
        maxPriorityFeePerGas: GAS_PRICE_WEI,
        gasLimit: 250_000n,
        value: 0n,
        data: calldata,
      });
      this.sendRawTransaction(signedCreate);
      nonce += 1;
    }

    // Pre-mint the 2 seeded demo customer passes on-chain
    const seedPasses: Array<[string, string, string, bigint]> = [
      ['TX-99420-ALX', 'evt-symphony', 'Standard Lawn Seating', 4500n],
      ['TX-99421-GST', 'evt-symphony', 'Standard Lawn Seating', 4500n],
    ];

    for (const [ticketId, eventId, ticketType, cents] of seedPasses) {
      const calldata = contractInterface.encodeFunctionData('mintTicket', [
        ticketId,
        eventId,
        ticketType,
        cents,
      ]);
      const signedMint = this.signTxSync(deployer, {
        type: 2,
        chainId: LOCAL_CHAIN_ID,
        nonce,
        to: this.contractAddress,
        maxFeePerGas: GAS_PRICE_WEI * 2n,
        maxPriorityFeePerGas: GAS_PRICE_WEI,
        gasLimit: 250_000n,
        value: 0n,
        data: calldata,
      });
      this.sendRawTransaction(signedMint);
      nonce += 1;
    }
  }

  private getKey(value: string): string {
    return ethers.solidityPackedKeccak256(['string'], [value]);
  }

  public getBalance(address: string): bigint {
    return this.balances.get(address.toLowerCase()) ?? DEFAULT_PREFUND_WEI;
  }

  public getNonce(address: string): number {
    return this.nonces.get(address.toLowerCase()) ?? 0;
  }

  public getBlockNumber(): number {
    return this.blocks.length - 1;
  }

  private mineBlockWithFixedHash(
    txs: MinedTx[],
    hash: string,
    gasUsed: bigint
  ): MinedBlock {
    const nextNum = this.blocks.length;
    const parent = this.blocks[nextNum - 1];
    const block: MinedBlock = {
      number: ethers.toQuantity(nextNum),
      hash,
      parentHash: parent.hash,
      nonce: '0x0000000000000000',
      sha3Uncles: ethers.ZeroHash,
      logsBloom: EMPTY_BLOOM,
      transactionsRoot: txs.length > 0 ? txs[0].hash : ethers.ZeroHash,
      stateRoot: ethers.keccak256(ethers.toUtf8Bytes(`state|${nextNum}`)),
      receiptsRoot: txs.length > 0 ? txs[0].hash : ethers.ZeroHash,
      miner: this.coinbaseAddress,
      difficulty: '0x0',
      totalDifficulty: '0x0',
      extraData: '0x',
      size: '0x400',
      gasLimit: ethers.toQuantity(30_000_000n),
      gasUsed: ethers.toQuantity(gasUsed),
      timestamp: ethers.toQuantity(Math.floor(Date.now() / 1000)),
      baseFeePerGas: ethers.toQuantity(GAS_PRICE_WEI),
      transactions: txs,
    };
    this.blocks.push(block);
    this.blocksByHash.set(hash, block);
    return block;
  }

  private estimateDataGas(dataHex?: string): bigint {
    if (!dataHex || dataHex === '0x') return 21000n;
    const bytes = ethers.getBytes(dataHex);
    let dataCost = 0n;
    for (const b of bytes) {
      dataCost += b === 0 ? 4n : 16n;
    }
    return 25000n + dataCost;
  }

  private executeContractWrite(
    sender: string,
    data: string,
    txHash: string,
    blockNumber: number,
    blockHash: string
  ): EvmLog[] {
    const parsed = contractInterface.parseTransaction({ data });
    if (!parsed) {
      throw new Error('Unknown contract method selector.');
    }

    const emit = (eventName: string, values: unknown[]): EvmLog => {
      const encoded = contractInterface.encodeEventLog(eventName, values);
      return {
        address: this.contractAddress,
        topics: encoded.topics,
        data: encoded.data,
        blockNumber: ethers.toQuantity(blockNumber),
        transactionHash: txHash,
        transactionIndex: '0x0',
        blockHash,
        logIndex: '0x0',
        removed: false,
      };
    };

    switch (parsed.name) {
      case 'createEvent': {
        const eventId = String(parsed.args[0]);
        const eventKey = this.getKey(eventId);
        if (this.contractEvents.get(eventKey)?.exists) {
          throw new ContractRevertError(
            `execution reverted: EventAlreadyExists("${eventId}")`,
            contractInterface.encodeErrorResult('EventAlreadyExists', [eventId])
          );
        }
        const organizer = ethers.getAddress(sender);
        this.contractEvents.set(eventKey, {
          exists: true,
          organizer,
        });
        this.totalEvents += 1n;
        return [emit('EventCreated', [eventKey, eventId, organizer])];
      }

      case 'mintTicket': {
        const ticketId = String(parsed.args[0]);
        const eventId = String(parsed.args[1]);
        const ticketType = String(parsed.args[2]);
        const faceValueCents = BigInt(parsed.args[3]);
        const eventKey = this.getKey(eventId);
        if (!this.contractEvents.get(eventKey)?.exists) {
          throw new ContractRevertError(
            `execution reverted: EventNotFound("${eventId}")`,
            contractInterface.encodeErrorResult('EventNotFound', [eventId])
          );
        }
        const ticketKey = this.getKey(ticketId);
        if (this.contractTickets.get(ticketKey)?.exists) {
          throw new ContractRevertError(
            `execution reverted: TicketAlreadyExists("${ticketId}")`,
            contractInterface.encodeErrorResult('TicketAlreadyExists', [
              ticketId,
            ])
          );
        }
        const owner = ethers.getAddress(sender);
        this.contractTickets.set(ticketKey, {
          exists: true,
          eventId,
          owner,
          ticketType,
          faceValueCents,
          status: 0,
          transferCount: 0n,
        });
        this.totalMinted += 1n;
        return [
          emit('TicketMinted', [
            ticketKey,
            ticketId,
            eventId,
            owner,
            ticketType,
            faceValueCents,
          ]),
        ];
      }

      case 'transferTicket': {
        const ticketId = String(parsed.args[0]);
        const to = ethers.getAddress(String(parsed.args[1]));
        if (to === ethers.ZeroAddress) {
          throw new ContractRevertError(
            'execution reverted: InvalidRecipient()',
            contractInterface.encodeErrorResult('InvalidRecipient', [])
          );
        }
        const ticketKey = this.getKey(ticketId);
        const rec = this.contractTickets.get(ticketKey);
        if (!rec?.exists) {
          throw new ContractRevertError(
            `execution reverted: TicketNotFound("${ticketId}")`,
            contractInterface.encodeErrorResult('TicketNotFound', [ticketId])
          );
        }
        if (rec.status === 1) {
          throw new ContractRevertError(
            `execution reverted: TicketAlreadyUsed("${ticketId}")`,
            contractInterface.encodeErrorResult('TicketAlreadyUsed', [ticketId])
          );
        }

        const prevOwner = rec.owner;
        rec.owner = to;
        rec.transferCount += 1n;
        return [
          emit('TicketTransferred', [ticketKey, ticketId, prevOwner, to]),
        ];
      }

      case 'markAsUsed': {
        const ticketId = String(parsed.args[0]);
        const ticketKey = this.getKey(ticketId);
        const rec = this.contractTickets.get(ticketKey);
        if (!rec?.exists) {
          throw new ContractRevertError(
            `execution reverted: TicketNotFound("${ticketId}")`,
            contractInterface.encodeErrorResult('TicketNotFound', [ticketId])
          );
        }
        if (rec.status === 1) {
          throw new ContractRevertError(
            `execution reverted: TicketAlreadyUsed("${ticketId}")`,
            contractInterface.encodeErrorResult('TicketAlreadyUsed', [ticketId])
          );
        }
        rec.status = 1;
        return [
          emit('TicketUsed', [
            ticketKey,
            ticketId,
            rec.eventId,
            ethers.getAddress(sender),
          ]),
        ];
      }

      default:
        throw new Error(`Unsupported contract write function: ${parsed.name}`);
    }
  }

  private executeContractCall(to: string, data: string): string {
    if (
      !this.contractAddress ||
      to.toLowerCase() !== this.contractAddress.toLowerCase()
    ) {
      return '0x';
    }
    const parsed = contractInterface.parseTransaction({ data });
    if (!parsed) return '0x';

    switch (parsed.name) {
      case 'platformAdmin':
        return contractInterface.encodeFunctionResult('platformAdmin', [
          this.platformAdmin,
        ]);
      case 'totalEvents':
        return contractInterface.encodeFunctionResult('totalEvents', [
          this.totalEvents,
        ]);
      case 'totalMinted':
        return contractInterface.encodeFunctionResult('totalMinted', [
          this.totalMinted,
        ]);
      case 'getKey': {
        const val = String(parsed.args[0]);
        return contractInterface.encodeFunctionResult('getKey', [
          this.getKey(val),
        ]);
      }
      case 'verifyTicket': {
        const ticketId = String(parsed.args[0]);
        const rec = this.contractTickets.get(this.getKey(ticketId));
        if (!rec) {
          return contractInterface.encodeFunctionResult('verifyTicket', [
            false,
            '',
            ethers.ZeroAddress,
            '',
            0n,
            0,
            0n,
          ]);
        }
        return contractInterface.encodeFunctionResult('verifyTicket', [
          rec.exists,
          rec.eventId,
          rec.owner,
          rec.ticketType,
          rec.faceValueCents,
          rec.status,
          rec.transferCount,
        ]);
      }
      default:
        return '0x';
    }
  }

  public sendRawTransaction(rawHex: string): string {
    const parsed = ethers.Transaction.from(rawHex);
    if (!parsed.from || !parsed.hash) {
      throw new Error('Transaction is unsigned or malformed.');
    }
    if (
      parsed.chainId !== 0n &&
      Number(parsed.chainId) !== LOCAL_CHAIN_ID
    ) {
      throw new Error(
        `Invalid chainId ${parsed.chainId.toString()}; expected ${LOCAL_CHAIN_ID}.`
      );
    }

    const from = parsed.from.toLowerCase();
    const to = parsed.to ? parsed.to.toLowerCase() : null;
    const expectedNonce = this.getNonce(from);
    if (parsed.nonce !== expectedNonce) {
      throw new Error(
        `Nonce mismatch for ${parsed.from}: got ${parsed.nonce}, expected ${expectedNonce}.`
      );
    }

    const gasUsed = this.estimateDataGas(parsed.data);
    const effectiveGasPrice =
      parsed.gasPrice ?? parsed.maxFeePerGas ?? GAS_PRICE_WEI;
    const gasLimit = parsed.gasLimit > gasUsed ? parsed.gasLimit : gasUsed;

    if (!this.balances.has(from)) {
      this.balances.set(from, DEFAULT_PREFUND_WEI);
    }
    const currentBalance = this.getBalance(from);
    const totalNeeded = parsed.value + gasUsed * effectiveGasPrice;

    const nextNum = this.blocks.length;
    const parent = this.blocks[nextNum - 1];
    const blockHash = ethers.keccak256(
      ethers.toUtf8Bytes(
        `block|${nextNum}|${parent.hash}|${parsed.hash}|${Date.now()}`
      )
    );

    let deployedAddress: string | null = null;
    let logs: EvmLog[] = [];

    if (to === null && parsed.data && parsed.data !== '0x') {
      deployedAddress = ethers.getCreateAddress({
        from: parsed.from,
        nonce: parsed.nonce,
      });
      this.codeByAddress.set(
        deployedAddress.toLowerCase(),
        TIXCHAIN_CONTRACT_BYTECODE
      );
    } else if (
      to &&
      this.contractAddress &&
      to === this.contractAddress.toLowerCase() &&
      parsed.data &&
      parsed.data !== '0x'
    ) {
      logs = this.executeContractWrite(
        parsed.from,
        parsed.data,
        parsed.hash,
        nextNum,
        blockHash
      );
    }

    this.balances.set(
      from,
      currentBalance > totalNeeded ? currentBalance - totalNeeded : 0n
    );
    if (to && parsed.value > 0n) {
      this.balances.set(to, this.getBalance(to) + parsed.value);
    }
    this.nonces.set(from, expectedNonce + 1);

    const minedTx: MinedTx = {
      hash: parsed.hash,
      nonce: ethers.toQuantity(parsed.nonce),
      blockHash,
      blockNumber: ethers.toQuantity(nextNum),
      transactionIndex: '0x0',
      from,
      to,
      value: ethers.toQuantity(parsed.value),
      gas: ethers.toQuantity(gasLimit),
      gasPrice: ethers.toQuantity(effectiveGasPrice),
      maxFeePerGas: parsed.maxFeePerGas
        ? ethers.toQuantity(parsed.maxFeePerGas)
        : undefined,
      maxPriorityFeePerGas: parsed.maxPriorityFeePerGas
        ? ethers.toQuantity(parsed.maxPriorityFeePerGas)
        : undefined,
      input: parsed.data || '0x',
      type: ethers.toQuantity(parsed.type ?? 2),
      chainId: LOCAL_CHAIN_ID_HEX,
      r: parsed.signature?.r || ethers.ZeroHash,
      s: parsed.signature?.s || ethers.ZeroHash,
      v: ethers.toQuantity(parsed.signature?.v ?? 27),
      yParity: ethers.toQuantity(parsed.signature?.yParity ?? 0),
    };

    const receipt: MinedReceipt = {
      transactionHash: parsed.hash,
      transactionIndex: '0x0',
      blockHash,
      blockNumber: ethers.toQuantity(nextNum),
      from,
      to,
      cumulativeGasUsed: ethers.toQuantity(gasUsed),
      gasUsed: ethers.toQuantity(gasUsed),
      effectiveGasPrice: ethers.toQuantity(effectiveGasPrice),
      contractAddress: deployedAddress,
      logs,
      logsBloom: EMPTY_BLOOM,
      status: '0x1',
      type: ethers.toQuantity(parsed.type ?? 2),
    };

    this.txsByHash.set(parsed.hash.toLowerCase(), minedTx);
    this.receiptsByHash.set(parsed.hash.toLowerCase(), receipt);
    this.mineBlockWithFixedHash([minedTx], blockHash, gasUsed);

    return parsed.hash;
  }

  private resolveBlock(
    tag: unknown,
    fullTransactions: boolean
  ): unknown | null {
    let block: MinedBlock | undefined;
    if (
      tag === 'latest' ||
      tag === 'pending' ||
      tag === 'safe' ||
      tag === 'finalized'
    ) {
      block = this.blocks[this.blocks.length - 1];
    } else if (tag === 'earliest') {
      block = this.blocks[0];
    } else if (typeof tag === 'string') {
      const idx = Number(BigInt(tag));
      block = this.blocks[idx];
    }
    if (!block) return null;
    if (fullTransactions) return block;
    return {
      ...block,
      transactions: block.transactions.map((t) => t.hash),
    };
  }

  public handleRpcCall(req: JsonRpcRequest): {
    jsonrpc: '2.0';
    id: string | number | null;
    result?: unknown;
    error?: { code: number; message: string; data?: string };
  } {
    const id = req.id ?? null;
    const params = Array.isArray(req.params) ? req.params : [];

    try {
      switch (req.method) {
        case 'eth_chainId':
          return { jsonrpc: '2.0', id, result: LOCAL_CHAIN_ID_HEX };
        case 'net_version':
          return { jsonrpc: '2.0', id, result: String(LOCAL_CHAIN_ID) };
        case 'web3_clientVersion':
          return {
            jsonrpc: '2.0',
            id,
            result: 'TixChain-LocalTestnet/2.0.0-solc',
          };
        case 'eth_blockNumber':
          return {
            jsonrpc: '2.0',
            id,
            result: ethers.toQuantity(this.getBlockNumber()),
          };
        case 'eth_getBlockByNumber':
          return {
            jsonrpc: '2.0',
            id,
            result: this.resolveBlock(params[0], Boolean(params[1])),
          };
        case 'eth_getBlockByHash': {
          const blk = this.blocksByHash.get(String(params[0]).toLowerCase());
          if (!blk) return { jsonrpc: '2.0', id, result: null };
          return {
            jsonrpc: '2.0',
            id,
            result: params[1]
              ? blk
              : { ...blk, transactions: blk.transactions.map((t) => t.hash) },
          };
        }
        case 'eth_getBalance': {
          const addr = String(params[0] || '');
          return {
            jsonrpc: '2.0',
            id,
            result: ethers.toQuantity(this.getBalance(addr)),
          };
        }
        case 'eth_getTransactionCount': {
          const addr = String(params[0] || '');
          return {
            jsonrpc: '2.0',
            id,
            result: ethers.toQuantity(this.getNonce(addr)),
          };
        }
        case 'eth_gasPrice':
        case 'eth_maxPriorityFeePerGas':
          return {
            jsonrpc: '2.0',
            id,
            result: ethers.toQuantity(GAS_PRICE_WEI),
          };
        case 'eth_feeHistory':
          return {
            jsonrpc: '2.0',
            id,
            result: {
              baseFeePerGas: [
                ethers.toQuantity(GAS_PRICE_WEI),
                ethers.toQuantity(GAS_PRICE_WEI),
              ],
              gasUsedRatio: [0.1],
              oldestBlock: ethers.toQuantity(Math.max(0, this.getBlockNumber())),
            },
          };
        case 'eth_estimateGas': {
          const txReq = (params[0] || {}) as { data?: string };
          return {
            jsonrpc: '2.0',
            id,
            result: ethers.toQuantity(this.estimateDataGas(txReq.data)),
          };
        }
        case 'eth_sendRawTransaction': {
          const txHash = this.sendRawTransaction(String(params[0] || ''));
          return { jsonrpc: '2.0', id, result: txHash };
        }
        case 'eth_getTransactionByHash': {
          const tx =
            this.txsByHash.get(String(params[0] || '').toLowerCase()) || null;
          return { jsonrpc: '2.0', id, result: tx };
        }
        case 'eth_getTransactionReceipt': {
          const receipt =
            this.receiptsByHash.get(String(params[0] || '').toLowerCase()) ||
            null;
          return { jsonrpc: '2.0', id, result: receipt };
        }
        case 'eth_call': {
          const callObj = (params[0] || {}) as { to?: string; data?: string };
          const result = this.executeContractCall(
            callObj.to || '',
            callObj.data || '0x'
          );
          return { jsonrpc: '2.0', id, result };
        }
        case 'eth_getCode': {
          const addr = String(params[0] || '').toLowerCase();
          return {
            jsonrpc: '2.0',
            id,
            result: this.codeByAddress.get(addr) || '0x',
          };
        }
        default:
          return {
            jsonrpc: '2.0',
            id,
            error: {
              code: -32601,
              message: `Method ${req.method} not implemented`,
            },
          };
      }
    } catch (err) {
      if (err instanceof ContractRevertError) {
        return {
          jsonrpc: '2.0',
          id,
          error: {
            code: 3,
            message: err.message,
            data: err.data,
          },
        };
      }
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32000,
          message: err instanceof Error ? err.message : 'Local RPC error',
        },
      };
    }
  }

  public getStatusSummary() {
    return {
      chainId: LOCAL_CHAIN_ID,
      network: 'Local Testnet',
      blockNumber: this.getBlockNumber(),
      totalTransactions: this.txsByHash.size,
      contractName: TIXCHAIN_CONTRACT_NAME,
      contractAddress: this.contractAddress,
      deployTxHash: this.deployTxHash,
      totalEvents: Number(this.totalEvents),
      totalMinted: Number(this.totalMinted),
    };
  }

  public getLedger() {
    const entries: Array<{
      blockNumber: number;
      txHash: string;
      action: string;
      summary: string;
      from: string;
      ticketId?: string;
    }> = [];

    for (let i = this.blocks.length - 1; i >= 1; i--) {
      const blk = this.blocks[i];
      const blockNumber = Number(BigInt(blk.number));
      for (const tx of blk.transactions) {
        let action = 'Contract Transaction';
        let summary = 'Smart contract state updated';
        let ticketId: string | undefined;

        if (tx.to === null) {
          action = 'Contract Deployed';
          summary = `Deployed ${TIXCHAIN_CONTRACT_NAME} smart contract`;
        } else if (tx.input && tx.input !== '0x') {
          try {
            const parsed = contractInterface.parseTransaction({
              data: tx.input,
            });
            if (parsed?.name === 'createEvent') {
              action = 'Event Created';
              summary = `Registered event ${String(parsed.args[0])}`;
            } else if (parsed?.name === 'mintTicket') {
              ticketId = String(parsed.args[0]);
              action = 'Ticket Issued';
              summary = `Issued ${ticketId} (${String(
                parsed.args[2]
              )}) · Status: Valid`;
            } else if (parsed?.name === 'transferTicket') {
              ticketId = String(parsed.args[0]);
              action = 'Ticket Transferred';
              summary = `Transferred ${ticketId} to ${String(parsed.args[1]).slice(
                0,
                8
              )}...`;
            } else if (parsed?.name === 'markAsUsed') {
              ticketId = String(parsed.args[0]);
              action = 'Gate Check-In';
              summary = `Marked ${ticketId} as Used (double-entry locked)`;
            }
          } catch {
            // Keep default label
          }
        }

        entries.push({
          blockNumber,
          txHash: tx.hash,
          action,
          summary,
          from: ethers.getAddress(tx.from),
          ticketId,
        });
      }
    }

    return {
      status: this.getStatusSummary(),
      entries,
    };
  }
}

const localTestnet = new LocalTestnetEngine();

export function registerLocalTestnetRoutes(app: Express): void {
  app.post('/api/testnet/rpc', (req: Request, res: Response) => {
    const body = req.body as JsonRpcRequest | JsonRpcRequest[];
    if (Array.isArray(body)) {
      res.status(200).json(body.map((item) => localTestnet.handleRpcCall(item)));
      return;
    }
    if (!body || typeof body.method !== 'string') {
      res.status(400).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid JSON-RPC request' },
      });
      return;
    }
    res.status(200).json(localTestnet.handleRpcCall(body));
  });

  app.get('/api/testnet/status', (_req: Request, res: Response) => {
    res.status(200).json(localTestnet.getStatusSummary());
  });

  app.get('/api/testnet/ledger', (_req: Request, res: Response) => {
    res.status(200).json(localTestnet.getLedger());
  });
}
