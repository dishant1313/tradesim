import {
  AlertTriangle,
  Briefcase,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { buildMarketScenarioSnapshot } from '../simulation/marketSimulator';
import { computePortfolioMetrics } from '../simulation/portfolioEngine';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { MarketScenarioId } from '../types/simulation';
import { formatINR, formatPct, formatPriceINR } from '../utils/format';

const RISK_TESTS = [
  { id: 'NO_KYC', label: '1. Trading without KYC' },
  { id: 'INSUFFICIENT_FUNDS', label: '2. Insufficient Funds (₹4,962 vs ₹10,000)' },
  { id: 'INSUFFICIENT_HOLDINGS', label: '3. Insufficient Holdings (100 vs 150 sell)' },
  { id: 'INVALID_QTY', label: '4. Invalid Order Quantity (−25)' },
  { id: 'INVALID_PRICE', label: '5. Invalid Limit Price (₹0.00)' },
  { id: 'DUPLICATE_UPI', label: '6. Duplicate UPI Payment' },
  { id: 'DUPLICATE_ORDER', label: '7. Duplicate Order Request' },
  { id: 'DUPLICATE_SETTLEMENT', label: '8. Duplicate Settlement' },
  { id: 'SELF_TRADE', label: '9. Self-Trading Attempt' },
  { id: 'INSUFFICIENT_LIQUIDITY', label: '10. Insufficient Market Liquidity' },
];

export const PortfolioRiskPage: React.FC = () => {
  const settlements = useTradeSimStore(s => s.settlements);
  const holding = useTradeSimStore((s) => s.holding);
  const account = useTradeSimStore((s) => s.account);
  const ltpPaise = useTradeSimStore((s) => s.ltpPaise);
  const runRiskLabTest = useTradeSimStore((s) => s.runRiskLabTest);

  const [selectedScenario, setSelectedScenario] = useState<MarketScenarioId>('BASE');
  const [customPrice, setCustomPrice] = useState<string>('105');
  const [customQty, setCustomQty] = useState<string>('120');
  const [customSide, setCustomSide] = useState<'BUY' | 'SELL'>('BUY');
  const [riskResult, setRiskResult] = useState<{ test: string; reason: string; rejected: boolean } | null>(null);

  const portfolio = useMemo(
    () => computePortfolioMetrics(holding, ltpPaise, account, settlements),
    [holding, ltpPaise, account, settlements]
  );

  // Independent scenario snapshots
  const activeSnapshot = useMemo(
    () =>
      buildMarketScenarioSnapshot({
        scenarioId: selectedScenario,
        baseHolding: holding, settlements,
        baseCashPaise: account.availableCashPaise,
        baseReservedPaise: account.reservedCashPaise,
        baseLtpPaise: ltpPaise,
        customPriceRupees: Number(customPrice) || 105,
        customOrderQty: Number(customQty) || 120,
        customOrderSide: customSide,
      }),
    [selectedScenario, holding, account, settlements, ltpPaise, customPrice, customQty, customSide]
  );

  const comparisonChartData = useMemo(() => {
    const base = buildMarketScenarioSnapshot({
      scenarioId: 'BASE',
      baseHolding: holding, settlements,
      baseCashPaise: account.availableCashPaise,
      baseReservedPaise: account.reservedCashPaise,
      baseLtpPaise: ltpPaise,
    });
    const bull = buildMarketScenarioSnapshot({
      scenarioId: 'BULLISH',
      baseHolding: holding, settlements,
      baseCashPaise: account.availableCashPaise,
      baseReservedPaise: account.reservedCashPaise,
      baseLtpPaise: ltpPaise,
    });
    const bear = buildMarketScenarioSnapshot({
      scenarioId: 'BEARISH',
      baseHolding: holding, settlements,
      baseCashPaise: account.availableCashPaise,
      baseReservedPaise: account.reservedCashPaise,
      baseLtpPaise: ltpPaise,
    });
    return [
      {
        name: 'Bearish (₹95)',
        pnl: bear.portfolio.unrealizedPnlPaise / 100,
        value: bear.portfolio.marketValuePaise / 100,
      },
      {
        name: 'Current',
        pnl: base.portfolio.unrealizedPnlPaise / 100,
        value: base.portfolio.marketValuePaise / 100,
      },
      {
        name: 'Bullish (₹110)',
        pnl: bull.portfolio.unrealizedPnlPaise / 100,
        value: bull.portfolio.marketValuePaise / 100,
      },
    ];
  }, [holding, account, settlements, ltpPaise]);

  const handleRiskTest = (id: string, label: string) => {
    const res = runRiskLabTest(id);
    setRiskResult({ test: label, ...res });
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-800/80 pb-4">
        <h1 className="text-lg font-semibold text-white">
          Portfolio Management, Market Scenarios &amp; Risk Lab
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          Real-time equity valuation, independent bullish/bearish/liquidity scenarios, and
          pre-trade risk rejection testing.
        </p>
      </div>

      {settlements.some(s => s.status !== 'SETTLED') && (
        <p className="text-xs text-amber-300">Valuation includes pending purchases and sale proceeds. Only settled, unreserved shares can be sold.</p>
      )}
      {/* Portfolio KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Settled Holdings</div>
          <div className="text-sm font-mono font-bold text-white mt-1">
            {portfolio.settledQuantity} ABC
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Avg Purchase Price</div>
          <div className="text-sm font-mono font-semibold text-cyan-300 mt-1">
            {formatPriceINR(portfolio.avgBuyPricePaise)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Invested Capital</div>
          <div className="text-sm font-mono font-semibold text-white mt-1">
            {formatINR(portfolio.costBasisPaise)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Market Value</div>
          <div className="text-sm font-mono font-semibold text-white mt-1">
            <AnimatedNumber value={portfolio.marketValuePaise} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Unrealized P&amp;L</div>
          <div
            className={`text-sm font-mono font-semibold mt-1 ${
              portfolio.unrealizedPnlPaise >= 0 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            <AnimatedNumber
              value={portfolio.unrealizedPnlPaise}
              formatter={(v) => formatINR(v, { showSign: true })}
            />{' '}
            ({formatPct(portfolio.returnPct)})
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 p-3">
          <div className="text-[10px] uppercase text-slate-500">Total Account Equity</div>
          <div className="text-sm font-mono font-bold text-emerald-400 mt-1">
            <AnimatedNumber value={portfolio.totalEquityPaise} formatter={(v) => formatINR(v)} />
          </div>
        </div>
      </div>

      {/* Holdings Table */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/70 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200 flex items-center gap-2">
            <Briefcase className="w-3.5 h-3.5 text-cyan-400" />
            <span>Demat Holdings (Delivery Equity)</span>
          </span>
          <span className="text-xs font-mono text-slate-400">
            Available Cash: <span className="text-white">{formatINR(account.availableCashPaise)}</span>
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-navy-950/80 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2">Stock</th>
                <th className="px-4 py-2 text-right">Settled Qty</th>
                <th className="px-4 py-2 text-right">Pending T+1</th>
                <th className="px-4 py-2 text-right">Avg Price</th>
                <th className="px-4 py-2 text-right">LTP</th>
                <th className="px-4 py-2 text-right">Invested</th>
                <th className="px-4 py-2 text-right">Market Value</th>
                <th className="px-4 py-2 text-right">Unrealized P&amp;L</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-slate-800/70 font-mono">
                <td className="px-4 py-2.5 font-sans font-semibold text-white">
                  ABC Technologies <span className="text-cyan-400 font-mono">(ABC)</span>
                </td>
                <td className="px-4 py-2.5 text-right">{holding.settledQuantity}</td>
                <td className="px-4 py-2.5 text-right text-amber-300">{holding.pendingQuantity}</td>
                <td className="px-4 py-2.5 text-right">
                  {formatPriceINR(portfolio.avgBuyPricePaise)}
                </td>
                <td className="px-4 py-2.5 text-right">{formatPriceINR(ltpPaise)}</td>
                <td className="px-4 py-2.5 text-right">{formatINR(portfolio.costBasisPaise)}</td>
                <td className="px-4 py-2.5 text-right">{formatINR(portfolio.marketValuePaise)}</td>
                <td
                  className={`px-4 py-2.5 text-right font-semibold ${
                    portfolio.unrealizedPnlPaise >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {formatINR(portfolio.unrealizedPnlPaise, { showSign: true })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Market Scenario Simulator */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-white">
              Market Scenario Simulator (Independent Snapshots)
            </div>
            <div className="text-[11px] text-slate-400">
              Demonstrates basic portfolio &amp; liquidity analytics (not AI-based predictions).
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'BASE', label: 'Current' },
                { id: 'BULLISH', label: 'Bullish (₹110)' },
                { id: 'BEARISH', label: 'Bearish (₹95)' },
                { id: 'HIGH_LIQUIDITY', label: 'High Liquidity' },
                { id: 'LOW_LIQUIDITY', label: 'Low Liquidity' },
                { id: 'CUSTOM', label: 'Custom Order' },
              ] as const
            ).map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedScenario(sc.id)}
                className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                  selectedScenario === sc.id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-semibold'
                    : 'bg-navy-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {selectedScenario === 'CUSTOM' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-lg bg-navy-950 border border-slate-800">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Simulated Price (₹)</label>
              <input
                type="number"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Incoming Order Qty</label>
              <input
                type="number"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
                className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1">Side</label>
              <select
                value={customSide}
                onChange={(e) => setCustomSide(e.target.value as 'BUY' | 'SELL')}
                className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
          <div className="rounded-lg border border-slate-800 bg-navy-950/90 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">{activeSnapshot.title}</span>
              {activeSnapshot.portfolio.unrealizedPnlPaise >= 0 ? (
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              ) : (
                <TrendingDown className="w-4 h-4 text-rose-400" />
              )}
            </div>
            <p className="text-slate-400 text-[11px]">{activeSnapshot.description}</p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 font-mono">
              <div>
                <div className="text-[10px] text-slate-500">Market Value</div>
                <div className="text-white font-semibold">
                  {formatINR(activeSnapshot.portfolio.marketValuePaise)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Unrealized P&amp;L</div>
                <div
                  className={`font-semibold ${
                    activeSnapshot.portfolio.unrealizedPnlPaise >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {formatINR(activeSnapshot.portfolio.unrealizedPnlPaise, { showSign: true })} (
                  {formatPct(activeSnapshot.portfolio.returnPct)})
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Bid-Ask Spread</div>
                <div className="text-cyan-300">
                  {formatPriceINR(activeSnapshot.spreadPaise)}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">Book Depth (B / S)</div>
                <div className="text-slate-200">
                  {activeSnapshot.buyDepth} / {activeSnapshot.sellDepth}
                </div>
              </div>
            </div>
          </div>

          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    fontSize: '11px',
                  }}
                  formatter={(val: number) => [`₹${val.toFixed(0)}`, 'Unrealized P&L']}
                />
                <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                  {comparisonChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.pnl >= 0 ? '#10b981' : '#f43f5e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Risk Management Simulator */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-semibold text-white">
              Risk Management Simulator (Pre-Trade &amp; Ledger Guardrails)
            </span>
          </div>
          <span className="text-[10px] text-slate-400">
            Delivery-only · Short selling prohibited
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {RISK_TESTS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => handleRiskTest(t.id, t.label)}
              className="text-left px-3 py-2 rounded-lg bg-navy-950 hover:bg-slate-800/80 border border-slate-800 hover:border-rose-500/40 text-[11px] text-slate-200 transition-colors"
            >
              {t.label}
            </button>
          ))}
        </div>

        {riskResult && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-950/20 p-3 flex items-start gap-2.5 text-xs">
            <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-rose-300">{riskResult.test}</div>
              <div className="text-slate-200 mt-0.5">{riskResult.reason}</div>
              <div className="text-[11px] text-slate-400 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-400" />
                <span>{riskResult.rejected ? 'Rejected in simulation. Account balances are unchanged.' : 'Warning: the simulation did not reject this test.'}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AppliedLearningCard
          course="Innovations in Investment Technology: AI — Univ. of Michigan"
          concepts={['Investment Analytics', 'Portfolio Management', 'Market & Liquidity Risk']}
          summary="Calculates real-time cost basis, unrealized P&L, and scenario stress tests without claiming AI/ML forecasting."
        />
        <AppliedLearningCard
          course="FinTech Law and Policy — Duke University"
          concepts={['Investor Protection', 'Operational Risk', 'Financial Governance']}
          summary="Demonstrates automated pre-trade risk controls that block unverified trading, over-spending, short-selling, and self-trading."
        />
      </div>
    </div>
  );
};
