import { selectSettlement } from '../simulation/settlementEngine';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Database,
  Info,
  Landmark,
  Scale,
} from 'lucide-react';
import React, { useState } from 'react';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { InfoTooltip } from '../components/InfoTooltip';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { formatINR } from '../utils/format';

export const SettlementPage: React.FC = () => {
  const settlements = useTradeSimStore((s) => s.settlements);
  const holding = useTradeSimStore((s) => s.holding);
  const pendingCount = settlements.filter(s => s.status !== 'SETTLED').length;
  const advanceToT1 = useTradeSimStore((s) => s.advanceToT1);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);

  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const current = selectSettlement(settlements);
  const isSettled = current?.status === 'SETTLED';

  const handleAdvance = () => {
    const res = advanceToT1(current?.id);
    setFeedback({ ok: res.success, msg: res.message });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-white flex items-center gap-2">
            <span>Clearing and T+1 Settlement</span>
            <InfoTooltip termKey="tPlusOne" />
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Separating trade execution (Day T) from final funds &amp; securities settlement (Day T+1).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!current}
            onClick={handleAdvance}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors"
          >
            {isSettled ? 'Test Duplicate Settlement Guard' : 'Advance to T+1'}
          </button>

          {isSettled && (
            <button
              type="button"
              onClick={() => setActiveSection('portfolio')}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
            >
              <span>View Portfolio</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Status Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Trade Status</div>
          <div className="text-xs font-mono font-semibold text-emerald-400 mt-1">
            {current ? 'EXECUTED' : 'NO TRADES'}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Settlement Status</div>
          <div
            className={`text-xs font-mono font-semibold mt-1 ${
              isSettled ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {current ? current.status : '—'}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Committed Funds</div>
          <div className="text-xs font-mono font-semibold text-white mt-1">
            {current ? formatINR(current.committedFundsPaise) : '₹0'}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Pending Purchases</div>
          <div className="text-xs font-mono font-semibold text-amber-300 mt-1">
            {holding.pendingQuantity} ABC shares
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Settled Securities</div>
          <div className="text-xs font-mono font-semibold text-emerald-400 mt-1">
            {holding.settledQuantity} ABC shares
          </div>
        </div>
      </div>

      {/* Interactive T -> Clearing -> T+1 Timeline */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-4">
        <div className="text-xs font-semibold text-slate-200">T+1 Settlement Timeline
          {current && <span className="ml-2 text-cyan-300">{current.id} · {current.side} {current.quantity} ABC · {pendingCount} pending</span>}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              day: 'Trading Day (T)',
              desc: 'The exchange matches orders and records the price and quantity of each trade.',
              done: Boolean(current),
              icon: Clock,
            },
            {
              day: 'Clearing',
              desc: current
                ? `The buyer owes ${formatINR(current.committedFundsPaise)}. The seller must deliver ${current.quantity} ABC shares.`
                : 'Clearing determines the funds and securities owed.',
              done: Boolean(current),
              icon: Scale,
            },
            {
              day: 'Settlement Day (T+1)',
              desc: current ? `Seller receives funds and buyer receives ${current.quantity} ABC shares.` : 'Funds and securities transfer on T+1.',
              done: isSettled,
              icon: CheckCircle2,
            },
          ].map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.day}
                className={`rounded-lg border p-3.5 ${
                  step.done
                    ? 'border-emerald-500/30 bg-emerald-950/15'
                    : 'border-slate-800 bg-navy-950/90'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <Icon
                    className={`w-4 h-4 ${step.done ? 'text-emerald-400' : 'text-slate-500'}`}
                  />
                  <span className="text-xs font-semibold text-white">{step.day}</span>
                </div>
                <p className="text-[11px] text-slate-400">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dual-Track Funds & Securities Flows */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-3">
          <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            Funds Settlement Flow
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex-1 rounded border border-slate-800 bg-navy-950 p-2.5 text-center">
              <Landmark className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="font-semibold text-slate-200">Buyer Clearing Member</div>
              <div className="text-slate-400 font-mono">
                {formatINR(current?.committedFundsPaise ?? 0)} {isSettled ? 'paid' : 'due'}
              </div>
            </div>
            <motion.div
              animate={isSettled ? { scale: [1, 1.15, 1] } : {}}
              className="text-emerald-400"
            >
              <ArrowRight className="w-4 h-4" />
            </motion.div>
            <div className="flex-1 rounded border border-slate-800 bg-navy-950 p-2.5 text-center">
              <Scale className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
              <div className="font-semibold text-slate-200">Clearing Corporation</div>
              <div className="text-slate-400">Central Counterparty</div>
            </div>
            <ArrowRight className="w-4 h-4 text-emerald-400" />
            <div className="flex-1 rounded border border-slate-800 bg-navy-950 p-2.5 text-center">
              <Building2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="font-semibold text-slate-200">Seller Clearing Member</div>
              <div className="text-slate-400">Receives Pay-out</div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-3">
          <div className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
            Securities Settlement Flow
          </div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <div className="flex-1 rounded border border-slate-800 bg-navy-950 p-2.5 text-center">
              <Database className="w-4 h-4 text-purple-400 mx-auto mb-1" />
              <div className="font-semibold text-slate-200">Seller Depository Participant</div>
              <div className="text-slate-400">Shares Debited</div>
            </div>
            <ArrowRight className="w-4 h-4 text-purple-400" />
            <div className="flex-1 rounded border border-slate-800 bg-navy-950 p-2.5 text-center">
              <Scale className="w-4 h-4 text-cyan-400 mx-auto mb-1" />
              <div className="font-semibold text-slate-200">Settlement System</div>
              <div className="text-slate-400">Delivery-vs-Payment</div>
            </div>
            <ArrowRight className="w-4 h-4 text-purple-400" />
            <div className="flex-1 rounded border border-slate-800 bg-navy-950 p-2.5 text-center">
              <Database className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
              <div className="font-semibold text-slate-200">Buyer Demat Account</div>
              <div className="text-emerald-400 font-mono">
                {current?.quantity ?? 0} ABC {isSettled ? 'settled' : 'pending'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-xs ${
            feedback.ok
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Educational Disclaimer */}
      <div className="rounded-lg border border-slate-800 bg-navy-950/80 px-4 py-2.5 flex items-start gap-2.5 text-xs text-slate-400">
        <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
        <span>
          This is a simplified educational representation of regular T+1 equity settlement, not a
          reproduction of actual NSE Clearing (NCL) or depository (NSDL/CDSL) production
          infrastructure.
        </span>
      </div>

      <AppliedLearningCard
        course="Financial Intermediation — University of Naples Federico II"
        concepts={[
          'Clearing & Settlement',
          'Central Counterparty (CCP)',
          'Movement of Funds & Securities',
          'Settlement Risk Mitigation',
        ]}
        summary="Illustrates why execution on Day T does not immediately confer settled share ownership, and how T+1 clearing coordinates simultaneous funds and securities delivery."
      />
    </div>
  );
};
