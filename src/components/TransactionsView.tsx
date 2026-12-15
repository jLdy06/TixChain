import React, { useEffect, useState } from 'react';
import { useTixChain } from '../context/TixChainContext';
import {
  BlockchainLedgerResponse,
  fetchBlockchainLedger,
} from '../services/blockchainTracker';

export const TransactionsView: React.FC = () => {
  const { transactions, user, setRoute } = useTixChain();
  const isCustomer = user.role === 'customer';

  const [activeTab, setActiveTab] = useState<'history' | 'ledger'>(
    isCustomer ? 'history' : 'ledger'
  );
  const [ledger, setLedger] = useState<BlockchainLedgerResponse | null>(null);
  const [loadingLedger, setLoadingLedger] = useState(false);

  const loadLedger = async () => {
    setLoadingLedger(true);
    try {
      const data = await fetchBlockchainLedger();
      setLedger(data);
    } catch {
      // Ignore transient error
    } finally {
      setLoadingLedger(false);
    }
  };

  useEffect(() => {
    void loadLedger();
  }, [transactions.length]);

  return (
    <div className="max-w-[1120px] mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#1a1c1b]">
            {isCustomer ? 'Transactions & Local Blockchain' : 'Local Blockchain Ledger'}
          </h1>
          <p className="text-[14px] text-[#464555]">
            View your purchases, transferred tickets, and live blocks recorded on
            the Local Testnet.
          </p>
        </div>
        {isCustomer && (
          <button
            type="button"
            onClick={() => setRoute('my-tickets')}
            className="px-4 py-2 rounded-xl border border-[#c7c4d8] hover:border-[#3525cd] text-[13px] font-bold text-[#1a1c1b] cursor-pointer self-start"
          >
            Back to My Tickets
          </button>
        )}
      </div>

      {/* Tabs */}
      {isCustomer && (
        <div className="flex gap-2 border-b border-[#e3e2e0] pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#e2dfff] text-[#0f0069]'
                : 'text-[#464555] hover:bg-[#efeeec]'
            }`}
          >
            My Transactions &amp; Transfers ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('ledger');
              void loadLedger();
            }}
            className={`px-4 py-2 rounded-lg text-[13px] font-bold cursor-pointer ${
              activeTab === 'ledger'
                ? 'bg-[#e2dfff] text-[#0f0069]'
                : 'text-[#464555] hover:bg-[#efeeec]'
            }`}
          >
            Local Blockchain Ledger ({ledger?.entries.length ?? 0} Blocks)
          </button>
        </div>
      )}

      {/* Tab 1: Personal Transaction & Transfer History */}
      {activeTab === 'history' && isCustomer && (
        <>
          {transactions.length === 0 ? (
            <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-10 text-center space-y-2">
              <p className="text-[16px] font-bold text-[#1a1c1b]">
                No transactions yet
              </p>
              <p className="text-[14px] text-[#464555]">
                Your ticket purchases, transfers, and check-ins will appear here.
              </p>
            </div>
          ) : (
            <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[14px]">
                  <thead>
                    <tr className="bg-[#f4f3f1] border-b border-[#e3e2e0] text-[12px] font-bold uppercase text-[#464555]">
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Ticket ID</th>
                      <th className="py-3 px-4">Event &amp; Details</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                      <th className="py-3 px-4">Receipt ID (Tx Hash)</th>
                      <th className="py-3 px-4">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#efeeec]">
                    {transactions.map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3.5 px-4 font-bold text-[#1a1c1b]">
                          {tx.type}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[13px] text-[#3525cd] font-bold">
                          {tx.ticketId}
                        </td>
                        <td className="py-3.5 px-4 text-[#1a1c1b]">
                          <div>{tx.eventTitle}</div>
                          <div className="text-[12px] text-[#777587]">
                            {tx.details}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#464555]">
                          {tx.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold tabular-nums">
                          ${tx.amountUsd.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] text-[#464555]">
                          {tx.txHash
                            ? `${tx.txHash.slice(0, 10)}...${tx.txHash.slice(-6)}`
                            : 'Genesis Seed'}
                        </td>
                        <td className="py-3.5 px-4 text-[#777587] text-[13px]">
                          {tx.timestamp}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Tab 2: Live Local Blockchain Ledger */}
      {(activeTab === 'ledger' || !isCustomer) && (
        <div className="space-y-4">
          {ledger && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-[#777587]">
                  Network
                </div>
                <div className="text-[16px] font-extrabold text-[#1a1c1b] mt-0.5">
                  Local Testnet (Chain 31337)
                </div>
              </div>
              <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-[#777587]">
                  Smart Contract
                </div>
                <div className="text-[13px] font-mono font-bold text-[#3525cd] mt-1 truncate">
                  {ledger.status.contractAddress}
                </div>
              </div>
              <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl p-4">
                <div className="text-[11px] font-bold uppercase text-[#777587]">
                  Blocks &amp; Tickets On-Chain
                </div>
                <div className="text-[16px] font-extrabold text-[#006c49] tabular-nums mt-0.5">
                  Block #{ledger.status.blockNumber} · {ledger.status.totalMinted}{' '}
                  Tickets
                </div>
              </div>
            </div>
          )}

          <div className="bg-[#ffffff] border border-[#e3e2e0] rounded-2xl overflow-hidden">
            <div className="p-4 border-b border-[#efeeec] flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#1a1c1b]">
                Recorded Blockchain Transactions
              </h2>
              <button
                type="button"
                onClick={loadLedger}
                disabled={loadingLedger}
                className="px-3.5 py-1.5 rounded-lg border border-[#c7c4d8] hover:border-[#3525cd] text-[12px] font-bold cursor-pointer"
              >
                {loadingLedger ? 'Refreshing...' : 'Refresh Ledger'}
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#f4f3f1] border-b border-[#e3e2e0] text-[12px] font-bold uppercase text-[#464555]">
                    <th className="py-3 px-4">Block</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">What Happened</th>
                    <th className="py-3 px-4">Sender Wallet</th>
                    <th className="py-3 px-4">Receipt ID (Tx Hash)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#efeeec]">
                  {(ledger?.entries || []).map((entry) => (
                    <tr key={entry.txHash}>
                      <td className="py-3 px-4 font-bold tabular-nums text-[#1a1c1b]">
                        #{entry.blockNumber}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#3525cd]">
                        {entry.action}
                      </td>
                      <td className="py-3 px-4 text-[#1a1c1b]">
                        {entry.summary}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[#464555]">
                        {entry.from.slice(0, 8)}...{entry.from.slice(-6)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12px] text-[#464555]">
                        {entry.txHash.slice(0, 12)}...{entry.txHash.slice(-6)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
