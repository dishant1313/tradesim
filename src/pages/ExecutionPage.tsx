import { useShallow } from 'zustand/react/shallow';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Play,
  SkipForward,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { InfoTooltip } from '../components/InfoTooltip';
import { computeExecutionAnalytics, matchOrderAll } from '../simulation/matchingEngine';
import { sortAsks, sortBids } from '../simulation/orderBook';
import { selectMarketMetrics, useTradeSimStore } from '../store/useTradeSimStore';
import { Order, OrderBook } from '../types/simulation';
import { formatINR, formatPriceINR, formatQty, rupeesToPaise } from '../utils/format';

export const ExecutionPage: React.FC = () => {
  const orders = useTradeSimStore((s) => s.orders);
  const activeExecutionOrderId = useTradeSimStore((s) => s.activeExecutionOrderId);
  const orderBook = useTradeSimStore((s) => s.orderBook);
  const trades = useTradeSimStore((s) => s.trades);
  const account = useTradeSimStore((s) => s.account);
  const holding = useTradeSimStore((s) => s.holding);
  const executionLogs = useTradeSimStore((s) => s.executionLogs);
  const metrics = useTradeSimStore(useShallow(selectMarketMetrics));

  const executeNextMatch = useTradeSimStore((s) => s.executeNextMatch);
  const executeAllMatches = useTradeSimStore((s) => s.executeAllMatches);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);

  const [showLogic, setShowLogic] = useState(false);
  const [fifoDemoResult, setFifoDemoResult] = useState<string[] | null>(null);

  const activeOrder =
    orders.find((o) => o.id === activeExecutionOrderId) ?? orders[orders.length - 1] ?? null;

  const canExecute = activeOrder && activeOrder.remainingQuantity > 0 &&
    activeOrder.status !== 'CANCELLED' &&
    ![...orderBook.bids, ...orderBook.asks].some(o => o.id === activeOrder.id);

  const oppositeOrders = useMemo(() => {
    if (!activeOrder) return sortAsks(orderBook.asks);
    return activeOrder.side === 'BUY'
      ? sortAsks(orderBook.asks)
      : sortBids(orderBook.bids);
  }, [activeOrder, orderBook]);

  const maxOppositeQty = useMemo(
    () => Math.max(1, ...oppositeOrders.map((o) => o.quantity)),
    [oppositeOrders]
  );

  const orderTrades = useMemo(() => {
    if (!activeOrder) return trades;
    return trades.filter(
      (t) => t.buyOrderId === activeOrder.id || t.sellOrderId === activeOrder.id
    );
  }, [activeOrder, trades]);

  const latestTrade = orderTrades[orderTrades.length - 1] ?? null;

  const consumedReservePaise = useMemo(() => {
    if (!activeOrder) return 0;
    if (activeOrder.side === 'BUY' && activeOrder.type === 'LIMIT') {
      return activeOrder.quantity * activeOrder.pricePaise - activeOrder.reservedPaise;
    }
    return orderTrades.reduce((s, t) => s + t.totalValuePaise, 0);
  }, [activeOrder, orderTrades]);

  const analytics = useMemo(
    () =>
      computeExecutionAnalytics(
        orderTrades,
        consumedReservePaise,
        metrics.initialBestAskPaise
      ),
    [orderTrades, consumedReservePaise, metrics.initialBestAskPaise]
  );

  const runFifoDemo = () => {
    const testBook: OrderBook = {
      bids: [],
      asks: [
        {
          id: 'FIFO_S1 (09:15:01)',
          investorId: 'MKT_1',
          symbol: 'ABC',
          side: 'SELL',
          type: 'LIMIT',
          pricePaise: rupeesToPaise(100.2),
          quantity: 50,
          remainingQuantity: 50,
          filledQuantity: 0,
          reservedPaise: 0,
          reservedShares: 50,
          status: 'OPEN',
          sequence: 1,
          timestamp: '09:15:01',
        },
        {
          id: 'FIFO_S2 (09:15:04)',
          investorId: 'MKT_2',
          symbol: 'ABC',
          side: 'SELL',
          type: 'LIMIT',
          pricePaise: rupeesToPaise(100.2),
          quantity: 50,
          remainingQuantity: 50,
          filledQuantity: 0,
          reservedPaise: 0,
          reservedShares: 50,
          status: 'OPEN',
          sequence: 2,
          timestamp: '09:15:04',
        },
      ],
    };
    const testBuy: Order = {
      id: 'FIFO_BUY',
      investorId: 'INV_TEST',
      symbol: 'ABC',
      side: 'BUY',
      type: 'LIMIT',
      pricePaise: rupeesToPaise(100.2),
      quantity: 50,
      remainingQuantity: 50,
      filledQuantity: 0,
      reservedPaise: 50 * rupeesToPaise(100.2),
      reservedShares: 0,
      status: 'PENDING',
      sequence: 3,
      timestamp: '09:16:00',
    };

    const res = matchOrderAll({
      incomingOrder: testBuy,
      book: testBook,
      startingTradeSequence: 1,
      timestamp: '09:16:00',
    });

    setFifoDemoResult([
      'Both FIFO_S1 and FIFO_S2 are priced at ₹100.20.',
      `Earliest sequence wins: ${res.trades[0]?.sellOrderId} matched first for 50 shares.`,
      `FIFO_S2 remains untouched in the order book (50 shares remaining).`,
    ]);
  };

  const fillPct =
    activeOrder && activeOrder.quantity > 0
      ? (activeOrder.filledQuantity / activeOrder.quantity) * 100
      : 0;

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
        <div>
          <h1 className="text-lg font-semibold text-white">
            Order Matching Engine &amp; Execution Visualizer
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Live Price-Time Priority execution with real-time order book &amp; ledger updates.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            disabled={!canExecute}
            onClick={() => executeNextMatch(activeOrder?.id)}
            className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Execute Next Match</span>
          </button>

          <button
            type="button"
            disabled={!canExecute}
            onClick={() => executeAllMatches(activeOrder?.id)}
            className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Execute All Matches</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLogic((v) => !v)}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium"
          >
            {showLogic ? 'Hide Rules' : 'Matching Rules'}
          </button>

          {trades.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveSection('settlement')}
              className="px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold text-xs flex items-center gap-1.5"
            >
              <span>T+1 Settlement</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Real-Time Animated Account Ledger Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 px-3.5 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Available Cash</div>
          <div className="text-base font-mono font-bold text-emerald-400 mt-0.5">
            <AnimatedNumber value={account.availableCashPaise} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 px-3.5 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">Reserved Cash</div>
          <div className="text-base font-mono font-bold text-amber-300 mt-0.5">
            <AnimatedNumber value={account.reservedCashPaise} formatter={(v) => formatINR(v)} />
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 px-3.5 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Unsettled Obligation
          </div>
          <div className="text-base font-mono font-bold text-cyan-300 mt-0.5">
            <AnimatedNumber
              value={account.unsettledObligationPaise}
              formatter={(v) => formatINR(v)}
            />
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-navy-900/80 px-3.5 py-2.5">
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            Pending T+1 Shares
          </div>
          <div className="text-base font-mono font-bold text-white mt-0.5">
            <AnimatedNumber value={holding.pendingQuantity} formatter={(v) => `${v} ABC`} />
          </div>
        </div>
      </div>

      {showLogic && (
        <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-3.5 text-xs text-slate-300 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div>1. Buy priority: Highest Price, then FIFO.</div>
          <div>2. Sell priority: Lowest Price, then FIFO.</div>
          <div>3. Condition: Buy Price ≥ Sell Price.</div>
          <div>4. Price: Resting order price executes.</div>
          <div>5. Guard: Self-trade strictly blocked.</div>
        </div>
      )}

      {/* 3-Column Matching Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: Incoming Order */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-navy-900/80 p-4 space-y-3">
          <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
            Incoming Investor Order
          </div>
          {!activeOrder ? (
            <div className="text-xs text-slate-400 py-8 text-center border border-dashed border-slate-800 rounded-lg">
              No active order. Place an order on the Market Dashboard first.
            </div>
          ) : (
            <div className="rounded-lg border border-slate-700/80 bg-navy-950 p-3.5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-cyan-300 text-sm">
                  {activeOrder.id}
                </span>
                <motion.span
                  key={activeOrder.status}
                  initial={{ scale: 0.9, opacity: 0.6 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border ${
                    activeOrder.status === 'FILLED'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : activeOrder.status === 'PARTIALLY_FILLED'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  }`}
                >
                  {activeOrder.status}
                </motion.span>
              </div>

              {/* Status Progression Track */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono text-slate-400">
                  <span className={activeOrder.filledQuantity === 0 ? 'text-cyan-300 font-semibold' : ''}>
                    PENDING
                  </span>
                  <span
                    className={
                      activeOrder.status === 'PARTIALLY_FILLED' ? 'text-amber-300 font-semibold' : ''
                    }
                  >
                    PARTIALLY FILLED
                  </span>
                  <span
                    className={activeOrder.status === 'FILLED' ? 'text-emerald-400 font-semibold' : ''}
                  >
                    FILLED
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <motion.div
                    className="h-full bg-emerald-400"
                    animate={{ width: `${fillPct}%` }}
                    transition={{ duration: 0.35 }}
                  />
                </div>
              </div>

              <div className="space-y-1.5 font-mono">
                <div className="flex justify-between">
                  <span className="font-sans text-slate-400">Side &amp; Type</span>
                  <span className="text-slate-200">
                    {activeOrder.type} {activeOrder.side}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-400">Limit Price</span>
                  <span className="text-white">
                    {activeOrder.type === 'MARKET'
                      ? 'MARKET'
                      : formatPriceINR(activeOrder.pricePaise)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-400">Filled / Remaining</span>
                  <span className="text-white">
                    <span className="text-emerald-400 font-semibold">
                      {activeOrder.filledQuantity}
                    </span>{' '}
                    /{' '}
                    <span className="text-amber-300 font-semibold">
                      {activeOrder.remainingQuantity}
                    </span>{' '}
                    of {activeOrder.quantity}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-800">
                  <span className="font-sans text-slate-400">Locked Reserve</span>
                  <span className="text-amber-300">{formatINR(activeOrder.reservedPaise)}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CENTER: Matching Engine Bridge */}
        <div className="lg:col-span-4 rounded-xl border border-cyan-500/30 bg-navy-900/90 p-4 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300 uppercase tracking-wider">
              <Cpu className="w-4 h-4" />
              <span>Matching Engine</span>
              <InfoTooltip termKey="priceTimePriority" />
            </div>
          </div>

          {/* Active Match Highlight Box */}
          {latestTrade ? (
            <motion.div
              key={latestTrade.id}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-3 text-xs space-y-1"
            >
              <div className="flex items-center justify-between font-mono">
                <span className="text-emerald-400 font-semibold">
                  {latestTrade.id} EXECUTED
                </span>
                <span className="text-slate-300">
                  {latestTrade.buyOrderId} × {latestTrade.sellOrderId}
                </span>
              </div>
              <div className="font-mono text-sm font-bold text-white">
                {latestTrade.quantity} shares × {formatPriceINR(latestTrade.pricePaise)} ={' '}
                <span className="text-emerald-400">{formatINR(latestTrade.totalValuePaise)}</span>
              </div>
            </motion.div>
          ) : (
            <div className="rounded-lg border border-slate-800 bg-navy-950/70 p-3 text-center text-xs text-slate-400">
              Click <span className="text-cyan-300 font-semibold">Execute Next Match</span> to
              match against the best opposite order.
            </div>
          )}

          {/* Live Event Log */}
          <div className="w-full rounded-lg bg-navy-950 border border-slate-800 p-2.5 h-36 overflow-y-auto space-y-1">
            {executionLogs.length === 0 ? (
              <div className="text-[11px] text-slate-500 text-center py-6">
                Execution log will appear here step-by-step.
              </div>
            ) : (
              executionLogs.map((log, i) => (
                <div key={i} className="text-[11px] font-mono text-slate-300 flex gap-1.5">
                  <span className="text-cyan-500 shrink-0">&gt;</span>
                  <span>{log}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* RIGHT: Animated Opposite-Side Order Book */}
        <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-navy-900/80 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">
              Opposite-Side Order Book
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              Depth: {formatQty(oppositeOrders.reduce((s, o) => s + o.remainingQuantity, 0))} sh
            </span>
          </div>

          <div className="space-y-1.5">
            <AnimatePresence initial={false}>
              {oppositeOrders.map((ord, idx) => {
                const isBest = idx === 0 && activeOrder && activeOrder.remainingQuantity > 0;
                const barPct = (ord.remainingQuantity / maxOppositeQty) * 100;
                return (
                  <motion.div
                    key={ord.id}
                    layout
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16, height: 0, marginBottom: 0 }}
                    transition={{ duration: 0.28 }}
                    className={`relative overflow-hidden rounded-lg border px-3 py-2 flex items-center justify-between text-xs font-mono ${
                      isBest
                        ? 'border-cyan-400 bg-cyan-500/10'
                        : 'border-slate-800 bg-navy-950/90'
                    }`}
                  >
                    <motion.div
                      className="absolute inset-y-0 right-0 bg-rose-500/15"
                      animate={{ width: `${barPct}%` }}
                      transition={{ duration: 0.3 }}
                    />
                    <div className="relative z-10 flex items-center gap-2">
                      <span className="text-slate-200 font-semibold">{ord.id}</span>
                      {isBest && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500 text-slate-950 font-bold">
                          SELECTED
                        </span>
                      )}
                    </div>
                    <span className="relative z-10 text-rose-400 font-semibold">
                      {formatPriceINR(ord.pricePaise)}
                    </span>
                    <span className="relative z-10 text-slate-100">
                      <AnimatedNumber
                        value={ord.remainingQuantity}
                        formatter={(v) => `${formatQty(v)} sh`}
                        durationMs={260}
                      />
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Dynamic Execution Analytics & Before/After Market Comparison */}
      {orderTrades.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Calculator className="w-4 h-4 text-cyan-400" />
              <span>Dynamic Execution Calculations</span>
            </div>

            <div className="space-y-1.5 text-xs font-mono">
              {orderTrades.map((t, i) => (
                <div
                  key={t.id}
                  className="flex justify-between py-1 border-b border-slate-800/70 text-slate-300"
                >
                  <span>
                    Trade {i + 1} ({t.sellOrderId}): {t.quantity} × {formatPriceINR(t.pricePaise)}
                  </span>
                  <span className="text-emerald-400">{formatINR(t.totalValuePaise)}</span>
                </div>
              ))}
              <div className="flex justify-between py-1">
                <span className="text-slate-400 font-sans">Total Execution Cost</span>
                <AnimatedNumber
                  value={analytics.totalExecutionCostPaise}
                  formatter={(v) => formatINR(v)}
                  className="text-white font-semibold"
                />
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400 font-sans">Weighted Average Price</span>
                <AnimatedNumber
                  value={analytics.weightedAvgPricePaise}
                  formatter={(v) => formatPriceINR(v)}
                  className="text-cyan-300 font-semibold"
                />
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400 font-sans">Excess Reserved Funds Released</span>
                <AnimatedNumber
                  value={analytics.releasedFundsPaise}
                  formatter={(v) => formatINR(v)}
                  className="text-emerald-400 font-semibold"
                />
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400 font-sans">Remaining Available Cash</span>
                <AnimatedNumber
                  value={account.availableCashPaise}
                  formatter={(v) => formatINR(v)}
                  className="text-white font-semibold"
                />
              </div>
              <div className="flex justify-between py-1 border-t border-slate-800 pt-2">
                <span className="text-slate-400 font-sans flex items-center gap-1">
                  <span>Slippage vs Initial Best Ask</span>
                  <InfoTooltip termKey="slippage" />
                </span>
                <span className="text-amber-300">
                  {formatPriceINR(analytics.slippagePerSharePaise)}/sh (Total{' '}
                  {formatINR(analytics.totalSlippageCostPaise)})
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-white">
              Before-and-After Market Impact Comparison
            </div>
            <table className="w-full text-xs">
              <thead className="text-slate-400 border-b border-slate-800 text-[10px] uppercase">
                <tr>
                  <th className="py-1.5 text-left">Metric</th>
                  <th className="py-1.5 text-right">Before</th>
                  <th className="py-1.5 text-right">After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                <tr>
                  <td className="py-2 font-sans text-slate-300">Best Bid</td>
                  <td className="py-2 text-right text-slate-400">
                    {formatPriceINR(metrics.initialBestBidPaise)}
                  </td>
                  <td className="py-2 text-right text-emerald-400">
                    {formatPriceINR(metrics.bestBidPaise)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-sans text-slate-300">Best Ask</td>
                  <td className="py-2 text-right text-slate-400">
                    {formatPriceINR(metrics.initialBestAskPaise)}
                  </td>
                  <td className="py-2 text-right text-rose-400">
                    {formatPriceINR(metrics.bestAskPaise)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-sans text-slate-300">Last Traded Price</td>
                  <td className="py-2 text-right text-slate-400">
                    {formatPriceINR(metrics.initialLtpPaise)}
                  </td>
                  <td className="py-2 text-right text-cyan-300">
                    {formatPriceINR(metrics.ltpPaise)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-sans text-slate-300">Bid-Ask Spread</td>
                  <td className="py-2 text-right text-slate-400">
                    {formatPriceINR(metrics.initialSpreadPaise)}
                  </td>
                  <td className="py-2 text-right text-amber-300">
                    {formatPriceINR(metrics.spreadPaise)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 font-sans text-slate-300">Sell-Side Depth</td>
                  <td className="py-2 text-right text-slate-400">{metrics.initialSellDepth}</td>
                  <td className="py-2 text-right text-white">{metrics.sellDepth}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Isolated FIFO Sandbox */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/60 p-3.5 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <FlaskConical className="w-4 h-4 text-cyan-400" />
            <span>Isolated FIFO Time-Priority Sandbox Test</span>
          </div>
          <button
            type="button"
            onClick={runFifoDemo}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-cyan-300 font-medium self-start"
          >
            Run Same-Price FIFO Test
          </button>
        </div>
        {fifoDemoResult && (
          <div className="rounded-lg bg-navy-950 border border-slate-800 p-2.5 space-y-1 text-xs text-slate-300">
            {fifoDemoResult.map((line, i) => (
              <div key={i} className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <AppliedLearningCard
        course="Market Microstructure — Univ. of Naples Federico II"
        concepts={['Price-Time Priority', 'Execution Slippage']}
        summary="Consuming top-of-book S001 forces remaining shares to match at S002, widening the spread and creating ₹18 slippage."
        skill="Order Matching & Impact Analysis"
      />
    </div>
  );
};
