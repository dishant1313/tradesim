import { Check } from 'lucide-react';
import React from 'react';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { NavSection } from '../types/simulation';

interface StageDef {
  label: string;
  section: NavSection;
}

const STAGES: StageDef[] = [
  { label: 'KYC & Accounts', section: 'verification' },
  { label: 'UPI Funding', section: 'payments' },
  { label: 'Order & RMS', section: 'market' },
  { label: 'Matching', section: 'execution' },
  { label: 'T+1 Settlement', section: 'settlement' },
  { label: 'Portfolio', section: 'portfolio' },
];

export const LifecycleProgress: React.FC = () => {
  const investor = useTradeSimStore((s) => s.investor);
  const payments = useTradeSimStore((s) => s.payments);
  const orders = useTradeSimStore((s) => s.orders);
  const trades = useTradeSimStore((s) => s.trades);
  const settlements = useTradeSimStore((s) => s.settlements);
  const holding = useTradeSimStore((s) => s.holding);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);

  const completed = [
    investor.dematAccountStatus === 'ACTIVE',
    payments.some((p) => p.status === 'CONFIRMED'),
    orders.length > 0,
    trades.length > 0,
    settlements.some((s) => s.status === 'SETTLED'),
    holding.settledQuantity > 0,
  ];

  const currentIdx = completed.findIndex((c) => !c);

  return (
    <div className="border-b border-slate-800/80 bg-navy-950/80 px-4 py-2 flex items-center gap-2 overflow-x-auto shrink-0">
      <span className="text-[10px] uppercase tracking-wider font-semibold text-slate-500 shrink-0 mr-1">
        Trade Lifecycle:
      </span>
      <div className="flex items-center gap-1.5 flex-1 min-w-max">
        {STAGES.map((stage, idx) => {
          const isDone = completed[idx];
          const isCurrent = idx === currentIdx;
          return (
            <React.Fragment key={stage.section}>
              <button
                type="button"
                onClick={() => setActiveSection(stage.section)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  isDone
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : isCurrent
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/40'
                      : 'bg-slate-900 text-slate-500 border border-slate-800 hover:text-slate-300'
                }`}
              >
                {isDone ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <span className="font-mono text-[10px]">{idx + 1}</span>
                )}
                <span>{stage.label}</span>
              </button>
              {idx < STAGES.length - 1 && (
                <div
                  className={`h-px w-4 ${
                    isDone ? 'bg-emerald-500/50' : 'bg-slate-800'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
