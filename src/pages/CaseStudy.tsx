import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, GraduationCap, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { chapters } from '../data/caseStudy';
import { computeExecutionAnalytics } from '../simulation/matchingEngine';
import { computePortfolioMetrics } from '../simulation/portfolioEngine';
import { createClassroomRun, selectMarketMetrics, type TradeSimState } from '../store/useTradeSimStore';
import { formatINR as money, formatPriceINR as price, formatPct } from '../utils/format';
import './caseStudy.css';

function Rows({ items }: { items: [string, ReactNode][] }) {
  return <dl className="cs-rows">{items.map(([name, value]) =>
    <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
  )}</dl>;
}

function Result({ label, children }: { label: string; children: ReactNode }) {
  return <div className="cs-result"><span>{label}</span><strong>{children}</strong></div>;
}

function Risk({ settled }: { settled: TradeSimState }) {
  const [quote, setQuote] = useState(11000);
  const p = computePortfolioMetrics(settled.holding, quote, settled.account);
  return <>
    <div className="cs-presets">
      {([['Bearish', 9500], ['Break-even', p.avgBuyPricePaise], ['Bullish', 11000]] as const).map(([name, value]) =>
        <button key={name} aria-pressed={quote === value} onClick={() => setQuote(value)}>{name} {money(value)}</button>
      )}
    </div>
    <input className="w-full accent-cyan-300 my-4" type="range" min={9000} max={12000} step={1}
      value={quote} onChange={event => setQuote(Number(event.target.value))}
      aria-label="Scenario share price" aria-valuetext={price(quote)} />
    <Rows items={[
      [p.settledQuantity + ' × ' + price(quote), money(p.marketValuePaise)],
      ['Purchase cost', money(p.costBasisPaise)],
    ]} />
    <Result label="Unrealized P&L">
      <span className={p.unrealizedPnlPaise < 0 ? 'text-rose-300' : 'text-emerald-300'}>
        {money(p.unrealizedPnlPaise, { showSign: true })} · {formatPct(p.returnPct)}
      </span>
    </Result>
  </>;
}

function Evidence({ step, run }: { step: number; run: TradeSimState[] }) {
  const [start, verified, funded, routed, partial, filled, settled] = run;
  const investor = verified.investor;
  const payment = funded.payments[0];
  const order = routed.orders[0];
  const before = selectMarketMetrics(start);
  const after = selectMarketMetrics(filled);
  const reserve = order.reservedPaise;
  const stats = computeExecutionAnalytics(filled.trades, reserve, before.bestAskPaise!);
  const cost = stats.totalExecutionCostPaise;
  const cash = filled.account.availableCashPaise;
  const obligation = filled.settlements[0];
  const trades = filled.trades;
  const avg = price(stats.weightedAvgPricePaise);
  const tradeRows = trades.map((t): [string, string] =>
    [t.sellOrderId + ' · ' + t.quantity + ' × ' + price(t.pricePaise), money(t.totalValuePaise)]
  );
  switch (step) {
    case 0:
      return <>
        <div className="cs-ticket">
          <div><small>ABC Technologies · Limit buy</small><strong>{order.quantity} shares × {price(order.pricePaise)}</strong></div>
          <div><small>Budget</small><strong>{money(payment.amountPaise)}</strong></div>
        </div>
        <ol className="cs-flow">
          <li><b>Zerodha · Kite</b>Checks the order and routes it</li>
          <li><b>NSE</b>Matches the buyer with sellers</li>
          <li><b>NSE Clearing</b>Coordinates payment and delivery</li>
          <li><b>Depository</b>Records shares in the demat account</li>
        </ol>
        <p className="cs-caption">SEBI regulates the market. This example uses a fictional stock and simulated funds, excluding fees and taxes.</p>
      </>;
    case 1:
      return <>
        <Rows items={[
          ['Investor identity', investor.identityStatus], ['Know your customer (KYC)', investor.kycStatus],
          ['Linked bank', investor.bankStatus], ['Trading account · orders', investor.tradingAccountStatus],
          ['Demat account · custody', investor.dematAccountStatus],
        ]} />
        <Result label="Ready to fund">{investor.id} <Check className="inline" /></Result>
      </>;
    case 2:
      return <>
        <div className="cs-route">Linked bank → UPI → Trading account</div>
        <Rows items={[
          ['Opening balance', money(payment.previousBalancePaise)],
          [payment.id + ' · ' + payment.status, '+ ' + money(payment.amountPaise)],
        ]} />
        <Result label="Available to trade">{money(payment.updatedBalancePaise)}</Result>
      </>;
    case 3:
      return <>
        <div className="cs-route">{order.quantity} shares × {price(order.pricePaise)} = {money(reserve)}</div>
        <Rows items={[
          ['Cash before order', money(payment.updatedBalancePaise)],
          ['Reserved by broker', money(reserve)],
          ['Risk checks passed', routed.lastValidation?.steps.filter(s => s.passed).length + ' / ' + routed.lastValidation?.steps.length],
        ]} />
        <Result label="Still available">{money(routed.account.availableCashPaise)}</Result>
      </>;
    case 4:
    case 5: {
      const snapshot = step === 4 ? partial : filled;
      const done = snapshot.orders[0].filledQuantity;
      return <>
        <div className="cs-fill" aria-label={done + ' of 100 shares filled'}>
          {snapshot.trades.map(t => <span key={t.id} style={{ width: t.quantity + '%' }}>{t.quantity} · {t.sellOrderId}</span>)}
          {done < order.quantity && <span className="cs-wait">{order.quantity - done} remaining</span>}
        </div>
        <Rows items={tradeRows.slice(0, snapshot.trades.length)} />
        {step === 4 ? <>
          <Rows items={[[ 'Next offer · S002', partial.orderBook.asks[0].remainingQuantity + ' at ' + price(partial.orderBook.asks[0].pricePaise) ]]} />
          <Result label="40 × (₹100.50 − ₹100.20) released">{money(partial.account.availableCashPaise - routed.account.availableCashPaise)}</Result>
        </> : <>
          <Rows items={[['Execution cost', money(cost)], ['Remaining cash', money(cash)]]} />
          <Result label={money(cost) + ' ÷ ' + done + ' shares'}>{avg}</Result>
        </>}
      </>;
    }
    case 6:
      return <>
        <Rows items={[
          ['Sell depth', before.sellDepth + ' → ' + after.sellDepth + ' shares'],
          ['Bid–ask spread', price(before.spreadPaise) + ' → ' + price(after.spreadPaise)],
          ['Last traded price', price(before.ltpPaise) + ' → ' + price(after.ltpPaise)],
        ]} />
        <div className="cs-pair">
          <div><small>Below the limit</small><strong className="text-emerald-300">{money(stats.releasedFundsPaise)} saved</strong>({price(order.pricePaise)} − {avg}) × 100</div>
          <div><small>Above the first ask</small><strong className="text-amber-300">{money(stats.totalSlippageCostPaise)} slippage</strong>({avg} − {price(before.bestAskPaise)}) × 100</div>
        </div>
      </>;
    case 7:
      return <>
        <div className="cs-route">Trade day · {obligation.tradeIds.join(' + ')} → {obligation.id}</div>
        <Rows items={[...tradeRows, ['Shares due to buyer', filled.holding.pendingQuantity + ' ABC']]} />
        <Result label="Funds committed">{money(obligation.committedFundsPaise)}</Result>
      </>;
    case 8:
      return <>
        <div className="cs-route">Buyer → {money(cost)} → Seller</div>
        <div className="cs-route">Seller → {obligation.quantity} shares → Buyer</div>
        <Rows items={[
          ['Pending · T → T+1', filled.holding.pendingQuantity + ' → ' + settled.holding.pendingQuantity],
          ['Available cash', money(cash) + ' → ' + money(settled.account.availableCashPaise)],
        ]} />
        <Result label="Settled in demat">{filled.holding.settledQuantity} → {settled.holding.settledQuantity} ABC</Result>
      </>;
    case 9:
      return <Risk settled={settled} />;
    default:
      return <>
        <div className="cs-route">{money(cost)} invested + {money(cash)} cash = {money(payment.amountPaise)}</div>
        <Rows items={[
          [payment.id + ' · Deposit', money(payment.amountPaise)],
          ...trades.map((t): [string, string] => [t.id + ' · ' + t.quantity + ' shares', money(t.totalValuePaise)]),
          [obligation.id + ' · ' + settled.settlements[0].status, settled.holding.settledQuantity + ' ABC'],
        ]} />
        <Result label="Average purchase price">{avg}</Result>
      </>;
  }
}

export default function CaseStudy({ onExit }: { onExit: () => void }) {
  const [run] = useState(createClassroomRun);
  const [step, setStep] = useState(0);
  const [notes, setNotes] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const chapter = chapters[step];
  const last = step === chapters.length - 1;
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    function navigate(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLSelectElement) return;
      if (e.key === 'Escape') onExit();
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === 'ArrowRight') setStep(i => Math.min(i + 1, chapters.length - 1));
      if (e.key === 'ArrowLeft') setStep(i => Math.max(i - 1, 0));
      if (e.key.toLowerCase() === 'n') setNotes(v => !v);
    }
    window.addEventListener('keydown', navigate);
    return () => window.removeEventListener('keydown', navigate);
  }, [onExit]);

  return <div className="case-study">
    <header>
      <div className="flex items-center gap-3"><b className="text-cyan-300">TradeSim</b><span className="hidden sm:inline">Case study · Digital stock trading and order execution</span></div>
      <div className="flex items-center gap-2">
        <button title="Show notes on this screen (N)" aria-pressed={notes} onClick={() => setNotes(!notes)}><BookOpen size={17} /> Speaker notes</button>
        <button title="Return to the simulator (Esc)" onClick={onExit}><X size={17} /> Exit</button>
      </div>
    </header>
    <main>
      <div className="cs-heading">
        <label><select aria-label="Jump to chapter" value={step} onChange={e => setStep(Number(e.target.value))}>
          {chapters.map((c, i) => <option key={c.name} value={i}>{String(i+1).padStart(2,'0')} · {c.name}</option>)}
        </select><ChevronDown size={16}/></label>
        <span>PPT {chapter.slides.includes('–') ? 'slides' : 'slide'} {chapter.slides}</span>
      </div>
      <div className="cs-layout">
        <section>
          <h1 ref={heading} tabIndex={-1}>{chapter.title}</h1>
          <p className="cs-point">{chapter.point}</p>
          <div className="cs-course"><GraduationCap size={22}/><div><b>{chapter.course}</b><p>{chapter.skill}</p></div></div>
        </section>
        <section className="cs-board" aria-label="Case study figures">
          <Evidence step={step} run={run} />
        </section>
      </div>
      {notes && <aside className="cs-notes">
        <div><small>What to say</small><p>{chapter.say}</p></div>
        <div><small>Viva question</small><b>{chapter.question}</b><p>{chapter.answer}</p></div>
      </aside>}
    </main>
    <footer>
      <button disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={18}/> Back</button>
      <div className="cs-progress">
        <span>{step + 1} / {chapters.length}</span>
        <div>{chapters.map((c, i) => <button key={c.name} title={c.name} aria-label={'Go to ' + c.name}
          aria-current={i === step ? 'step' : undefined} data-done={i <= step} onClick={() => setStep(i)}/>)}</div>
      </div>
      <button className="cs-next" onClick={() => setStep(last ? 0 : step + 1)}>
        {last ? <>Restart <RotateCcw size={17}/></> : <>Next <ArrowRight size={18}/></>}
      </button>
    </footer>
  </div>;
}
