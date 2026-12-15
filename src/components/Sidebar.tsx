import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Compass,
  CreditCard,
  FileText,
  GraduationCap,
  Landmark,
  UserCheck,
} from 'lucide-react';
import React from 'react';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { NavSection } from '../types/simulation';

interface NavItem {
  id: NavSection;
  num: string;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', num: '01', label: 'Overview', icon: Compass },
  { id: 'verification', num: '02', label: 'Investor Verification', icon: UserCheck },
  { id: 'payments', num: '03', label: 'Digital Payments', icon: CreditCard },
  { id: 'market', num: '04', label: 'Market Dashboard', icon: BarChart3 },
  { id: 'execution', num: '05', label: 'Order Execution', icon: ArrowLeftRight },
  { id: 'settlement', num: '06', label: 'Clearing and Settlement', icon: Landmark },
  { id: 'portfolio', num: '07', label: 'Portfolio and Risk', icon: Briefcase },
  { id: 'audit', num: '08', label: 'Audit History', icon: FileText },
  { id: 'learnings', num: '09', label: 'Course Learnings', icon: GraduationCap },
];

export const Sidebar: React.FC = () => {
  const activeSection = useTradeSimStore((s) => s.activeSection);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);
  const investor = useTradeSimStore((s) => s.investor);
  const account = useTradeSimStore((s) => s.account);
  const trades = useTradeSimStore((s) => s.trades);
  const settlements = useTradeSimStore((s) => s.settlements);
  const holding = useTradeSimStore((s) => s.holding);

  const isCompleted = (id: NavSection) => {
    if (id === 'verification') return investor.dematAccountStatus === 'ACTIVE';
    if (id === 'payments') return account.availableCashPaise > 0 || trades.length > 0;
    if (id === 'execution') return trades.length > 0;
    if (id === 'settlement') return settlements.some((s) => s.status === 'SETTLED');
    if (id === 'portfolio') return holding.settledQuantity > 0;
    return false;
  };

  return (
    <aside className="w-60 border-r border-slate-800/90 bg-[#080c14] flex flex-col justify-between shrink-0">
      <nav className="p-3 space-y-1">
        <div className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Simulation Modules
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const done = isCompleted(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                active
                  ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] text-slate-500">{item.num}</span>
                <Icon className={`w-4 h-4 ${active ? 'text-cyan-400' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </span>
              {done && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/80 text-[11px] text-slate-500 space-y-1">
        <div className="flex items-center justify-between">
          <span>Investor ID</span>
          <span className="font-mono text-slate-300">{investor.id}</span>
        </div>
        <div className="flex items-center justify-between">
          <span>Security</span>
          <span className="font-mono text-slate-300">ABC (Equity)</span>
        </div>
        <div className="pt-1 text-[10px] text-slate-500 leading-snug">
          Educational simulation only. Not affiliated with Zerodha, NSE, or SEBI.
        </div>
      </div>
    </aside>
  );
};
