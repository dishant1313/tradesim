import { useReducedMotion } from 'framer-motion';
import {
  Building2,
  CreditCard,
  Database,
  Landmark,
  Play,
  Scale,
  Server,
  ShieldAlert,
  User,
} from 'lucide-react';
import React, { useState } from 'react';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { ECOSYSTEM_NODES } from '../data/education';
import { useTradeSimStore } from '../store/useTradeSimStore';

interface NetworkNode {
  id: string;
  label: string;
  sub: string;
  x: number;
  y: number;
  icon: React.FC<{ className?: string }>;
}

const NETWORK_NODES: NetworkNode[] = [
  { id: 'investor', label: 'Investor', sub: 'INV001', x: 130, y: 110, icon: User },
  { id: 'broker', label: 'Stockbroker', sub: 'Zerodha · Kite', x: 390, y: 110, icon: Building2 },
  { id: 'exchange', label: 'Stock Exchange', sub: 'NSE · Matching', x: 630, y: 110, icon: Server },
  { id: 'clearing', label: 'Clearing Corp', sub: 'NSE Clearing', x: 870, y: 110, icon: Scale },
  { id: 'bank', label: 'Bank', sub: 'Linked account', x: 170, y: 230, icon: Landmark },
  { id: 'upi', label: 'UPI Network', sub: 'Payment rail', x: 390, y: 230, icon: CreditCard },
  { id: 'depository', label: 'Depository', sub: 'Demat custody', x: 870, y: 230, icon: Database },
];

// The same path draws the connector and guides its moving indicator.
const ROUTES = [
  {
    id: 'INFO', color: '#22d3ee', dash: '6 4',
    paths: ['M208 110 H307', 'M468 110 H547', 'M708 110 H787'],
  },
  {
    id: 'FUNDS', color: '#34d399', dash: undefined,
    paths: [
      'M170 142 V193', 'M248 230 H307', 'M390 198 V147',
      'M390 78 V68 Q390 51 407 51 H853 Q870 51 870 68 V73',
    ],
  },
  {
    id: 'SECURITIES', color: '#c084fc', dash: '3 5',
    paths: [
      'M870 142 V193',
      'M870 262 V274 Q870 294 850 294 H87 Q67 294 67 274 V147',
    ],
  },
] as const;

const ROUTE_LABELS = [
  { type: 'INFO', x: 260, y: 98, text: 'Buy order' },
  { type: 'INFO', x: 510, y: 98, text: 'Route' },
  { type: 'INFO', x: 750, y: 98, text: 'Trades' },
  { type: 'FUNDS', x: 630, y: 69, text: 'Clearing pay-in' },
  { type: 'FUNDS', x: 278, y: 218, text: 'UPI' },
  { type: 'SECURITIES', x: 630, y: 281, text: 'T+1 · Demat credit' },
];


export const OverviewPage: React.FC<{ onPresent: () => void }> = ({ onPresent }) => {
  const [selectedId, setSelectedId] = useState<string>('broker');
  const [activeFlow, setActiveFlow] = useState<'ALL' | 'INFO' | 'FUNDS' | 'SECURITIES'>('ALL');
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);
  const startGuidedDemo = useTradeSimStore((s) => s.startGuidedDemo);

  const lookupId = selectedId === 'upi' ? 'bank' : selectedId;
  const selectedNode = ECOSYSTEM_NODES.find((n) => n.id === lookupId) ?? ECOSYSTEM_NODES[0];

  const reducedMotion = useReducedMotion();

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-cyan-800/60 bg-gradient-to-r from-cyan-950/70 to-slate-900 p-5 flex flex-wrap gap-4 items-center justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-widest text-cyan-300 uppercase">Case study · Zerodha Kite &amp; NSE</p>
          <h2 className="mt-1 text-xl font-semibold text-white">What happens after you click Buy?</h2>
          <p className="mt-1 text-sm text-slate-300">Follow ₹15,000 through two trades and T+1 settlement. Explain why 100 ABC shares cost ₹10,038 and how they reach the investor’s demat account.</p>
        </div>
        <button onClick={onPresent} className="rounded-lg bg-cyan-300 text-slate-950 px-4 py-2.5 font-semibold text-sm hover:bg-cyan-200">
          Start presentation →
        </button>
      </section>
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div>
          <h1 className="text-lg font-semibold text-white">
            Equity Purchase &amp; T+1 Settlement Architecture
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Interactive institutional network illustrating order routing, UPI payment processing,
            and T+1 securities settlement under SEBI oversight.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveSection('verification')}
            className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Simulation</span>
          </button>
          <button
            type="button"
            onClick={startGuidedDemo}
            className="px-3.5 py-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 font-semibold text-xs transition-colors"
          >
            Guided Demo
          </button>
        </div>
      </div>

      {/* Institutional Network Visualization */}
      <div className="rounded-xl border border-slate-800 bg-[#090f1a] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedId('sebi')}
            className={`px-3 py-1 rounded-md border text-[11px] font-medium flex items-center gap-2 transition-colors self-start ${
              selectedId === 'sebi'
                ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                : 'border-slate-800 bg-navy-950 text-amber-300/90 hover:border-slate-700'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>SEBI Regulatory Oversight (Click to Inspect)</span>
          </button>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(
              [
                { id: 'ALL', label: 'All Flows' },
                { id: 'INFO', label: '● Information (Orders)' },
                { id: 'FUNDS', label: '● Funds (UPI/Cash)' },
                { id: 'SECURITIES', label: '● Securities (Demat)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                aria-pressed={activeFlow === tab.id}
                type="button"
                onClick={() => setActiveFlow(tab.id)}
                className={`px-2.5 py-1 rounded border transition-colors ${
                  activeFlow === tab.id
                    ? 'bg-slate-800 border-cyan-500/40 text-white font-medium'
                    : 'bg-navy-950 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#070b12]">
          <svg viewBox="0 0 1000 320" role="group" aria-label="Equity purchase flows"
            className="block w-full min-w-[760px]">
            <rect x="12" y="12" width="976" height="296" rx="12" fill="none"
              stroke="#43536a" strokeDasharray="5 5" />
            <text x="500" y="34" textAnchor="middle" fill="#fbbf24" fontSize="11"
              fontWeight="600" letterSpacing="1.6">SEBI REGULATORY OVERSIGHT</text>
            {ROUTES.map(route => {
              if (activeFlow !== 'ALL' && activeFlow !== route.id) return null;
              const marker = 'arrow-' + route.id;
              return (
                <g key={route.id} data-flow={route.id} fill={route.color}>
                  <defs>
                    <marker id={marker} markerWidth="10" markerHeight="10" refX="9" refY="5"
                      markerUnits="userSpaceOnUse" orient="auto">
                      <path d="M0 0 L10 5 L0 10 Z" fill={route.color} />
                    </marker>
                  </defs>
                  {route.paths.map(d => (
                    <g key={d}>
                      <path d={d} fill="none" stroke={route.color} strokeWidth="2"
                        strokeDasharray={route.dash} markerEnd={'url(#' + marker + ')'} />
                      {!reducedMotion && (
                        <circle r="3.6" stroke="#070b12" strokeWidth="1">
                          <animateMotion path={d} dur={d.includes('Q') ? '5s' : '1.8s'} repeatCount="indefinite" />
                        </circle>
                      )}
                    </g>
                  ))}
                  {ROUTE_LABELS.filter(item => item.type === route.id).map(item => (
                    <text key={item.text} x={item.x} y={item.y} textAnchor="middle" fontSize="11.5"
                      fontWeight="500">{item.text}</text>
                  ))}
                </g>
              );
            })}

            {NETWORK_NODES.map(node => {
              const selected = selectedId === node.id;
              const Icon = node.icon;
              return (
                <g key={node.id} transform={`translate(${node.x} ${node.y})`}
                  role="button" tabIndex={0} aria-label={node.label} aria-pressed={selected}
                  className="group cursor-pointer outline-none"
                  onClick={() => setSelectedId(node.id)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}>
                  <rect x="-78" y="-32" width="156" height="64" rx="9"
                    className="group-hover:stroke-cyan-300 group-focus-visible:stroke-white"
                    fill={selected ? '#0e283e' : '#101b2c'}
                    stroke={selected ? '#22d3ee' : '#374961'} strokeWidth={selected ? 2 : 1} />
                  <g transform="translate(-66 -10)">
                    <Icon className="h-5 w-5 text-cyan-300" />
                  </g>
                  <text x="-37" y="-4" fill="#f8fafc" fontSize="13" fontWeight="600">{node.label}</text>
                  <text x="-37" y="15" fill="#b3c5dc" fontSize="11.5">{node.sub}</text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-1">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-cyan-400 inline-block" />
              <span>Information Flow (Orders &amp; Trade Feeds)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-emerald-400 inline-block" />
              <span>Funds Flow (UPI Deposit &amp; Clearing Pay-in)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-purple-400 inline-block" />
              <span>Securities Flow (T+1 Demat Credit)</span>
            </span>
          </div>
          <span className="text-slate-500">Click any institution node to inspect its role</span>
        </div>
      </div>

      {/* Concise Institution Inspector + Benchmark */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-cyan-400 font-semibold">
            Institution Inspector
          </div>
          <div className="text-sm font-semibold text-white">
            {selectedId === 'upi' ? 'UPI Payment Network' : selectedNode.name}
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {selectedId === 'upi'
              ? 'Processes real-time electronic funds transfers from the investor’s verified bank account into the broker’s client trading ledger with transaction ID idempotency.'
              : selectedNode.description}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-1.5 text-xs">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Use-Case Parameters
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Equity</span>
            <span className="font-mono text-white">ABC Technologies (ABC)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Deposit</span>
            <span className="font-mono text-emerald-400">₹15,000 (UPI)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Order</span>
            <span className="font-mono text-cyan-300">LIMIT BUY 100 @ ₹100.50</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Settlement</span>
            <span className="font-mono text-amber-300">T+1 Delivery</span>
          </div>
        </div>
      </div>

      <AppliedLearningCard
        course="Financial Markets & FinTech Specializations"
        concepts={['Market Architecture', 'Financial Intermediation']}
        summary="Maps how retail trading platforms coordinate with banks, UPI, exchanges, clearing corporations, and depositories under SEBI oversight."
        skill="Financial Systems Architecture"
      />
    </div>
  );
};
