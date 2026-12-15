import { useShallow } from 'zustand/react/shallow';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { InfoTooltip } from '../components/InfoTooltip';
import { selectMarketMetrics, useTradeSimStore } from '../store/useTradeSimStore';
import { OrderSide, OrderType } from '../types/simulation';
import { formatINR, formatPriceINR, formatQty, rupeesToPaise } from '../utils/format';

export const MarketDashboardPage: React.FC = () => {
  const orderBook = useTradeSimStore((s) => s.orderBook);
  const orders = useTradeSimStore((s) => s.orders);
  const trades = useTradeSimStore((s) => s.trades);
  const account = useTradeSimStore((s) => s.account);
  const holding = useTradeSimStore((s) => s.holding);
  const priceHistory = useTradeSimStore((s) => s.priceHistory);
  const lastValidation = useTradeSimStore((s) => s.lastValidation);
  const metrics = useTradeSimStore(useShallow(selectMarketMetrics));

  const placeOrder = useTradeSimStore((s) => s.placeOrder);
  const cancelOrder = useTradeSimStore((s) => s.cancelOrder);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);

  const [side, setSide] = useState<OrderSide>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('LIMIT');
  const [quantity, setQuantity] = useState<string>('100');
  const [limitPrice, setLimitPrice] = useState<string>('100.50');
  const [orderFeedback, setOrderFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const maxBidQty = useMemo(
    () => Math.max(1, ...orderBook.bids.map((b) => b.remainingQuantity)),
    [orderBook.bids]
  );
  const maxAskQty = useMemo(
    () => Math.max(1, ...orderBook.asks.map((a) => a.remainingQuantity)),
    [orderBook.asks]
  );

  const depthData = useMemo(() => {
    const bidsSorted = [...orderBook.bids].sort((a, b) => b.pricePaise - a.pricePaise);
    const asksSorted = [...orderBook.asks].sort((a, b) => a.pricePaise - b.pricePaise);

    let cumBid = 0;
    const bidPoints = bidsSorted
      .map((b) => {
        cumBid += b.remainingQuantity;
        return {
          price: b.pricePaise / 100,
          bidDepth: cumBid,
          askDepth: null as number | null,
        };
      })
      .reverse();

    let cumAsk = 0;
    const askPoints = asksSorted.map((a) => {
      cumAsk += a.remainingQuantity;
      return {
        price: a.pricePaise / 100,
        bidDepth: null as number | null,
        askDepth: cumAsk,
      };
    });

    return [...bidPoints, ...askPoints];
  }, [orderBook]);

  const parsedQty = Number(quantity);
  const parsedPrice = Number(limitPrice);
  const estimatedCostPaise =
    orderType === 'LIMIT' && Number.isSafeInteger(parsedQty) && parsedQty > 0 && parsedPrice > 0
      ? parsedQty * rupeesToPaise(parsedPrice)
      : 0;

  const handlePlaceOrder = (autoMatch: boolean) => {
    const res = placeOrder({
      side,
      type: orderType,
      quantity: parsedQty,
      limitPriceRupees: Number(limitPrice),
      autoMatch,
    });
    setOrderFeedback({ ok: res.accepted, msg: res.message });
  };

  return (
    <div className="space-y-4">
      {/* Top Market Header Strip */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/80 p-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-white text-sm">{metrics.companyName}</span>
              <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">
                {metrics.symbol}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                SIMULATED MARKET DATA
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              NSE-Inspired Continuous Limit Order Book · Delivery Equity
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <span>LTP</span>
              <InfoTooltip termKey="ltp" />
            </div>
            <div className="font-mono font-bold text-base text-white">
              <AnimatedNumber value={metrics.ltpPaise} formatter={(v) => formatPriceINR(v)} />
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <span>Best Bid</span>
              <InfoTooltip termKey="bidPrice" />
            </div>
            <div className="font-mono font-semibold text-emerald-400 tabular-nums">
              {formatPriceINR(metrics.bestBidPaise)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <span>Best Ask</span>
              <InfoTooltip termKey="askPrice" />
            </div>
            <div className="font-mono font-semibold text-rose-400 tabular-nums">
              {formatPriceINR(metrics.bestAskPaise)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <span>Spread</span>
              <InfoTooltip termKey="spread" />
            </div>
            <div className="font-mono font-semibold text-cyan-300 tabular-nums">
              {formatPriceINR(metrics.spreadPaise)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <span>Depth (B / S)</span>
              <InfoTooltip termKey="depth" />
            </div>
            <div className="font-mono font-semibold text-slate-200 tabular-nums">
              <span className="text-emerald-400">{formatQty(metrics.buyDepth)}</span>
              <span className="text-slate-500"> / </span>
              <span className="text-rose-400">{formatQty(metrics.sellDepth)}</span>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">Volume</div>
            <div className="font-mono font-semibold text-slate-200 tabular-nums">
              {formatQty(metrics.volume)}
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-Column Terminal Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Charts (Price + Depth + Liquidity Comparison) */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <span>ABC Price History (Simulated)</span>
                <InfoTooltip termKey="priceDiscovery" />
              </div>
              <span className="text-[10px] font-mono text-slate-400">15m Intraday</span>
            </div>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={priceHistory}>
                  <defs>
                    <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="time" stroke="#64748b" fontSize={10} />
                  <YAxis
                    domain={['auto', 'auto']}
                    stroke="#64748b"
                    fontSize={10}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      fontSize: '11px',
                    }}
                    formatter={(val: number) => [`₹${val.toFixed(2)}`, 'Price']}
                  />
                  <Area
                    type="monotone"
                    dataKey="price"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    fill="url(#priceFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <span>Cumulative Market Depth</span>
                <InfoTooltip termKey="liquidity" />
              </div>
              <div className="flex items-center gap-3 text-[10px]">
                <span className="text-emerald-400">● Bid Liquidity</span>
                <span className="text-rose-400">● Ask Liquidity</span>
              </div>
            </div>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={depthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="price"
                    stroke="#64748b"
                    fontSize={10}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      fontSize: '11px',
                    }}
                  />
                  <Area
                    type="stepAfter"
                    dataKey="bidDepth"
                    name="Bid Cum. Qty"
                    stroke="#10b981"
                    fill="#10b981"
                    fillOpacity={0.22}
                    connectNulls={false}
                  />
                  <Area
                    type="stepAfter"
                    dataKey="askDepth"
                    name="Ask Cum. Qty"
                    stroke="#f43f5e"
                    fill="#f43f5e"
                    fillOpacity={0.22}
                    connectNulls={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Before-and-After Liquidity Comparison */}
          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200">
                Before-and-After Liquidity Depth
              </span>
              <span className="text-[10px] font-mono text-slate-400">Shares</span>
            </div>
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    {
                      side: 'Buy Depth',
                      Initial: metrics.initialBuyDepth,
                      Current: metrics.buyDepth,
                    },
                    {
                      side: 'Sell Depth',
                      Initial: metrics.initialSellDepth,
                      Current: metrics.sellDepth,
                    },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="side" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: '#334155',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="Initial" fill="#475569" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Current" fill="#22d3ee" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Middle: Order Book & Recent Trades */}
        <div className="xl:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">
                Central Limit Order Book (CLOB)
              </span>
              <span className="text-[10px] text-slate-400 font-mono">Price-Time Priority</span>
            </div>

            {/* Sell Side (Asks) */}
            <div>
              <div className="text-[10px] uppercase tracking-wider text-rose-400 font-semibold mb-1.5 flex justify-between">
                <span>Sell Orders (Asks)</span>
                <span>Total: {formatQty(metrics.sellDepth)}</span>
              </div>
              <div className="space-y-1">
                {orderBook.asks.map((ask) => {
                  const pct = (ask.remainingQuantity / maxAskQty) * 100;
                  return (
                    <div
                      key={ask.id}
                      className="relative overflow-hidden rounded bg-navy-950/90 border border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between text-xs font-mono"
                    >
                      <motion.div
                        className="absolute inset-y-0 right-0 bg-rose-500/15"
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.3 }}
                      />
                      <span className="relative z-10 text-slate-400">{ask.id}</span>
                      <span className="relative z-10 text-rose-400 font-semibold">
                        {formatPriceINR(ask.pricePaise)}
                      </span>
                      <span className="relative z-10 text-slate-200">
                        {formatQty(ask.remainingQuantity)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Spread Divider */}
            <div className="py-1 px-2.5 rounded bg-slate-800/60 border border-slate-700/70 flex items-center justify-between text-[11px] font-mono">
              <span className="text-slate-400">Bid-Ask Spread</span>
              <span className="text-cyan-300 font-semibold">
                {formatPriceINR(metrics.spreadPaise)}
              </span>
            </div>

            {/* Buy Side (Bids) */}
            <div>
              <div className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold mb-1.5 flex justify-between">
                <span>Buy Orders (Bids)</span>
                <span>Total: {formatQty(metrics.buyDepth)}</span>
              </div>
              <div className="space-y-1">
                {orderBook.bids.map((bid) => {
                  const pct = (bid.remainingQuantity / maxBidQty) * 100;
                  return (
                    <div
                      key={bid.id}
                      className="relative overflow-hidden rounded bg-navy-950/90 border border-slate-800/80 px-2.5 py-1.5 flex items-center justify-between text-xs font-mono"
                    >
                      <motion.div
                        className="absolute inset-y-0 left-0 bg-emerald-500/15"
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.3 }}
                      />
                      <span className="relative z-10 text-slate-400">{bid.id}</span>
                      <span className="relative z-10 text-emerald-400 font-semibold">
                        {formatPriceINR(bid.pricePaise)}
                      </span>
                      <span className="relative z-10 text-slate-200">
                        {formatQty(bid.remainingQuantity)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Trades */}
          <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-4">
            <div className="text-xs font-semibold text-slate-200 mb-2">Recent Executed Trades</div>
            {trades.length === 0 ? (
              <div className="text-[11px] text-slate-500 py-3 text-center">
                No trades executed yet in this session.
              </div>
            ) : (
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {[...trades].reverse().map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between text-xs font-mono py-1 border-b border-slate-800/60"
                  >
                    <span className="text-cyan-300">{t.id}</span>
                    <span className="text-emerald-400">{formatPriceINR(t.pricePaise)}</span>
                    <span className="text-slate-200">{t.quantity} sh</span>
                    <span className="text-slate-400">{formatINR(t.totalValuePaise)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Placement Panel + Broker RMS */}
        <div className="xl:col-span-3 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-navy-900/80 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-white">Place Order</span>
              <span className="text-[10px] font-mono text-slate-400">DELIVERY (CNC)</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-navy-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setSide('BUY')}
                className={`py-1.5 rounded text-xs font-semibold transition-colors ${
                  side === 'BUY'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setSide('SELL')}
                className={`py-1.5 rounded text-xs font-semibold transition-colors ${
                  side === 'SELL'
                    ? 'bg-rose-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                SELL
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(['LIMIT', 'MARKET'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setOrderType(t)}
                  className={`py-1.5 rounded border text-xs font-medium transition-colors ${
                    orderType === t
                      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                      : 'bg-navy-950 border-slate-800 text-slate-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Quantity (Shares)</label>
                <input
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full px-3 py-1.5 rounded bg-navy-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              {orderType === 'LIMIT' && (
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Limit Price (₹)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={limitPrice}
                    onChange={(e) => setLimitPrice(e.target.value)}
                    className="w-full px-3 py-1.5 rounded bg-navy-950 border border-slate-700 text-xs font-mono text-white focus:outline-none focus:border-cyan-400"
                  />
                </div>
              )}
            </div>

            <div className="rounded-lg bg-navy-950/90 border border-slate-800 p-2.5 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Available Cash</span>
                <AnimatedNumber
                  value={account.availableCashPaise}
                  formatter={(v) => formatINR(v)}
                  className="font-mono text-slate-200"
                />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Reserved Cash</span>
                <AnimatedNumber
                  value={account.reservedCashPaise}
                  formatter={(v) => formatINR(v)}
                  className="font-mono text-amber-300"
                />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Settled Shares</span>
                <span className="font-mono text-slate-200">{holding.settledQuantity} ABC</span>
              </div>
              {side === 'BUY' && orderType === 'LIMIT' && (
                <div className="flex justify-between pt-1 border-t border-slate-800">
                  <span className="text-slate-300 font-medium">Required Reserve</span>
                  <AnimatedNumber
                    value={estimatedCostPaise}
                    formatter={(v) => formatINR(v)}
                    className="font-mono font-semibold text-cyan-300"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handlePlaceOrder(false)}
                className={`w-full py-2 rounded-lg font-semibold text-xs transition-colors ${
                  side === 'BUY'
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    : 'bg-rose-500 hover:bg-rose-400 text-white'
                }`}
              >
                Validate &amp; Route to Matching Visualizer
              </button>

              <button
                type="button"
                onClick={() => handlePlaceOrder(true)}
                className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-medium text-xs transition-colors"
              >
                Submit &amp; Execute Immediately
              </button>
            </div>

            {orderFeedback && (
              <div
                className={`rounded-lg border p-2.5 text-[11px] flex items-start gap-2 ${
                  orderFeedback.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                }`}
              >
                {orderFeedback.ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div>{orderFeedback.msg}</div>
                  {orderFeedback.ok && (
                    <button
                      type="button"
                      onClick={() => setActiveSection('execution')}
                      className="inline-flex items-center gap-1 text-cyan-300 font-semibold hover:underline"
                    >
                      <span>Open Order Execution Visualizer</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {lastValidation && (
            <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Broker RMS Validation</span>
              </div>
              <div className="space-y-1">
                {lastValidation.steps.map((st) => (
                  <div key={st.id} className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{st.label}</span>
                    {st.passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-rose-400" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {orders.length > 0 && (
            <div className="rounded-xl border border-slate-800 bg-navy-900/70 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-slate-200">Your Orders</div>
              <div className="space-y-1.5">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded bg-navy-950 border border-slate-800 p-2 text-[11px] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-mono text-cyan-300">
                        {ord.id} · {ord.side} {ord.quantity}
                      </div>
                      <div className="text-slate-400">
                        Filled {ord.filledQuantity}/{ord.quantity} · {ord.status}
                      </div>
                    </div>
                    {ord.remainingQuantity > 0 && (ord.status === 'OPEN' ||
                      ord.status === 'PENDING' ||
                      ord.status === 'PARTIALLY_FILLED') && (
                      <button
                        type="button"
                        onClick={() => cancelOrder(ord.id)}
                        className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <AppliedLearningCard
        course="Market Microstructure — Univ. of Naples Federico II"
        concepts={['Order Books & Spread', 'Market Depth & Liquidity']}
        summary="Limit and market orders interact with resting liquidity while Broker RMS reserves funds prior to routing."
        skill="Order Book Microstructure"
      />
    </div>
  );
};
