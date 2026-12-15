import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Building,
  CheckCircle2,
  CopyCheck,
  CreditCard,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import React, { useState } from 'react';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { HowItWorksPanel } from '../components/HowItWorksPanel';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { formatINR } from '../utils/format';

export const PaymentsPage: React.FC = () => {
  const investor = useTradeSimStore((s) => s.investor);
  const account = useTradeSimStore((s) => s.account);
  const payments = useTradeSimStore((s) => s.payments);
  const depositFunds = useTradeSimStore((s) => s.depositFunds);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);

  const [amountInput, setAmountInput] = useState<string>('15000');
  const [upiHandle, setUpiHandle] = useState<string>('demo.investor@upi');
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [animatingFlow, setAnimatingFlow] = useState(false);

  const handleDeposit = (forceFail = false) => {
    const parsed = Number(amountInput);
    setAnimatingFlow(true);
    const res = depositFunds({
      amountRupees: Number.isNaN(parsed) ? -1 : parsed,
      upiHandle,
      forceFail,
    });
    setFeedback({ ok: res.success, msg: res.message });
    window.setTimeout(() => setAnimatingFlow(false), 900);
  };

  const handleDuplicateDemo = () => {
    const lastConfirmed = [...payments].reverse().find((p) => p.status === 'CONFIRMED');
    if (!lastConfirmed) {
      setFeedback({
        ok: false,
        msg: 'Make at least one successful deposit first, then test duplicate rejection.',
      });
      return;
    }
    const res = depositFunds({
      amountRupees: lastConfirmed.amountPaise / 100,
      customPaymentId: lastConfirmed.id,
      upiHandle: lastConfirmed.upiHandle,
    });
    setFeedback({ ok: res.success, msg: res.message });
  };

  const lastConfirmed = [...payments].reverse().find((p) => p.status === 'CONFIRMED');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Digital Payments (Simulated UPI)</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Transfer funds from your verified bank account into your TradeSim trading ledger.
          </p>
        </div>

        {account.availableCashPaise > 0 && (
          <button
            type="button"
            onClick={() => setActiveSection('market')}
            className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors self-start"
          >
            <span>Open Market Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Animated Payment Pipeline */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-4">
        <div className="text-xs font-semibold text-slate-200">
          Electronic Funds Transfer Pipeline
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
          {[
            { label: 'Investor Bank Account', sub: investor.bankMasked, icon: Building },
            { label: 'UPI Payment Network', sub: upiHandle, icon: CreditCard },
            { label: 'Payment Verification', sub: 'Idempotency & Bank Auth', icon: ShieldCheck },
            {
              label: 'Trading Account',
              sub: `Available: ${formatINR(account.availableCashPaise)}`,
              icon: Wallet,
            },
          ].map((node, idx) => {
            const Icon = node.icon;
            return (
              <div key={node.label} className="relative flex items-center gap-2">
                <motion.div
                  animate={
                    animatingFlow
                      ? { scale: [1, 1.03, 1], borderColor: ['#1e293b', '#10b981', '#1e293b'] }
                      : {}
                  }
                  transition={{ duration: 0.6, delay: idx * 0.15 }}
                  className="w-full rounded-lg border border-slate-800 bg-navy-950/90 p-3"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-semibold text-slate-100">{node.label}</span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">{node.sub}</div>
                </motion.div>
                {idx < 3 && (
                  <ArrowRight className="hidden md:block w-4 h-4 text-emerald-500/60 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Deposit Form + Latest Receipt */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-4">
          <div className="text-sm font-semibold text-white">Initiate UPI Deposit</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Deposit Amount (₹)
              </label>
              <input
                type="number"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Simulated UPI ID</label>
              <input
                type="text"
                value={upiHandle}
                onChange={(e) => setUpiHandle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-navy-950 border border-slate-700 text-sm font-mono text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleDeposit(false)}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors"
            >
              Deposit ₹{Number(amountInput) > 0 ? Number(amountInput).toLocaleString('en-IN') : amountInput} via UPI
            </button>

            <button
              type="button"
              onClick={handleDuplicateDemo}
              className="px-3 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-medium text-xs flex items-center gap-1.5 transition-colors"
            >
              <CopyCheck className="w-3.5 h-3.5" />
              <span>Test Duplicate Payment Rejection</span>
            </button>

            <button
              type="button"
              onClick={() => handleDeposit(true)}
              className="px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-medium text-xs transition-colors"
            >
              Simulate Failed Payment
            </button>
          </div>

          {feedback && (
            <div
              className={`rounded-lg border px-3 py-2.5 text-xs flex items-start gap-2 ${
                feedback.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span>{feedback.msg}</span>
            </div>
          )}
        </div>

        {/* Latest Payment Summary */}
        <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-3">
          <div className="text-sm font-semibold text-white">Latest Payment Verification</div>
          {payments.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center border border-dashed border-slate-800 rounded-lg">
              No UPI transactions yet. Deposit ₹15,000 to fund your trading account.
            </div>
          ) : (
            (() => {
              const latest = payments[payments.length - 1];
              return (
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-800/70">
                    <span className="text-slate-400">Payment ID</span>
                    <span className="font-mono text-cyan-300">{latest.id}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/70">
                    <span className="text-slate-400">Payment Amount</span>
                    <span className="font-mono text-white">{formatINR(latest.amountPaise)}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/70">
                    <span className="text-slate-400">Status</span>
                    <span
                      className={`font-mono font-semibold ${
                        latest.status === 'CONFIRMED' ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {latest.status}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/70">
                    <span className="text-slate-400">Previous Trading Balance</span>
                    <span className="font-mono text-slate-300">
                      {formatINR(latest.previousBalancePaise)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-800/70">
                    <span className="text-slate-400">Updated Trading Balance</span>
                    <span className="font-mono font-semibold text-emerald-400">
                      {formatINR(latest.updatedBalancePaise)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Timestamp</span>
                    <span className="font-mono text-slate-400">{latest.timestamp}</span>
                  </div>
                </div>
              );
            })()
          )}
          {lastConfirmed && (
            <div className="text-[11px] text-slate-400 pt-1">
              Idempotency key active for <span className="font-mono text-cyan-300">{lastConfirmed.id}</span>.
            </div>
          )}
        </div>
      </div>

      {/* Payment Ledger History */}
      {payments.length > 0 && (
        <div className="rounded-xl border border-slate-800 bg-navy-900/70 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-800 text-xs font-semibold text-slate-200">
            Payment Transaction Log
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-navy-950/80 text-slate-400 uppercase text-[10px]">
                <tr>
                  <th className="px-4 py-2">Payment ID</th>
                  <th className="px-4 py-2">Time</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                  <th className="px-4 py-2 text-right">Prev Bal</th>
                  <th className="px-4 py-2 text-right">New Bal</th>
                  <th className="px-4 py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {payments.map((p, idx) => (
                  <tr key={`${p.id}-${idx}`} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2 font-mono text-cyan-300">{p.id}</td>
                    <td className="px-4 py-2 font-mono text-slate-400">{p.timestamp}</td>
                    <td className="px-4 py-2 font-mono text-right">{formatINR(p.amountPaise)}</td>
                    <td className="px-4 py-2 font-mono text-right text-slate-400">
                      {formatINR(p.previousBalancePaise)}
                    </td>
                    <td className="px-4 py-2 font-mono text-right text-slate-200">
                      {formatINR(p.updatedBalancePaise)}
                    </td>
                    <td className="px-4 py-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                          p.status === 'CONFIRMED'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <HowItWorksPanel
        title="UPI Idempotency & Ledger Crediting"
        steps={[
          'Payment engine verifies that the investor’s bank account is verified and the deposit amount is positive.',
          'Each transaction is assigned a unique Payment ID. Re-submitting a confirmed ID triggers an idempotency rejection so the balance is never credited twice.',
          'Upon confirmation, Available Cash increases atomically in integer paise.',
        ]}
      />

      <AppliedLearningCard
        course="The Future of Payment Technologies — University of Michigan"
        concepts={[
          'Digital Payment Infrastructure',
          'Electronic Fund Transfers',
          'Payment Processing',
          'Transaction Verification',
        ]}
        summary="Illustrates how real-time payment rails (like UPI) settle funds between a retail bank and a broker’s client ledger while enforcing idempotency and failure handling."
      />
    </div>
  );
};
