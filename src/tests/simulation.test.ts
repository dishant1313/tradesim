import { beforeEach, describe, expect, it } from 'vitest';
import { buildMarketScenarioSnapshot } from '../simulation/marketSimulator';
import { computeExecutionAnalytics, matchOrderAll } from '../simulation/matchingEngine';
import { computeBookMetrics, createInitialOrderBook } from '../simulation/orderBook';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { Order, OrderBook } from '../types/simulation';
import { rupeesToPaise } from '../utils/format';

describe('TradeSim End-to-End Financial Simulation', () => {
  beforeEach(() => {
    useTradeSimStore.getState().resetSimulation();
  });

  it('executes the primary acceptance test with exact financial values', () => {
    const store = useTradeSimStore.getState();

    // 1. Investor Verification
    store.verifyAllSteps();
    let st = useTradeSimStore.getState();
    expect(st.investor.kycStatus).toBe('VERIFIED');
    expect(st.investor.bankStatus).toBe('VERIFIED');
    expect(st.investor.tradingAccountStatus).toBe('ACTIVE');
    expect(st.investor.dematAccountStatus).toBe('ACTIVE');

    // 2. UPI Deposit ₹15,000
    const dep = store.depositFunds({ amountRupees: 15000 });
    expect(dep.success).toBe(true);
    st = useTradeSimStore.getState();
    expect(st.account.availableCashPaise).toBe(rupeesToPaise(15000));

    // 3. Place LIMIT BUY 100 @ ₹100.50
    const orderRes = store.placeOrder({
      side: 'BUY',
      type: 'LIMIT',
      quantity: 100,
      limitPriceRupees: 100.5,
      autoMatch: false,
    });
    expect(orderRes.accepted).toBe(true);
    st = useTradeSimStore.getState();
    expect(st.account.reservedCashPaise).toBe(rupeesToPaise(10050));
    expect(st.account.availableCashPaise).toBe(rupeesToPaise(4950));

    // 4. Match Step 1: 40 shares @ ₹100.20 (S001)
    const m1 = store.executeNextMatch(orderRes.orderId);
    expect(m1.matched).toBe(true);
    st = useTradeSimStore.getState();
    expect(st.trades[0].quantity).toBe(40);
    expect(st.trades[0].pricePaise).toBe(rupeesToPaise(100.2));
    expect(st.trades[0].totalValuePaise).toBe(rupeesToPaise(4008));
    expect(st.orders[0].status).toBe('PARTIALLY_FILLED');
    expect(st.orders[0].remainingQuantity).toBe(60);

    // 5. Match Step 2: 60 shares @ ₹100.50 (S002)
    const m2 = store.executeNextMatch(orderRes.orderId);
    expect(m2.matched).toBe(true);
    st = useTradeSimStore.getState();
    expect(st.trades[1].quantity).toBe(60);
    expect(st.trades[1].pricePaise).toBe(rupeesToPaise(100.5));
    expect(st.trades[1].totalValuePaise).toBe(rupeesToPaise(6030));
    expect(st.orders[0].status).toBe('FILLED');

    // 6. Analytics & Order Book State
    const analytics = computeExecutionAnalytics(
      st.trades,
      rupeesToPaise(10050),
      rupeesToPaise(100.2)
    );
    expect(analytics.totalExecutionCostPaise).toBe(rupeesToPaise(10038));
    expect(analytics.weightedAvgPricePaise).toBe(rupeesToPaise(100.38));
    expect(analytics.releasedFundsPaise).toBe(rupeesToPaise(12));
    expect(analytics.totalSlippageCostPaise).toBe(rupeesToPaise(18));

    expect(st.account.availableCashPaise).toBe(rupeesToPaise(4962));
    expect(st.account.reservedCashPaise).toBe(0);

    const s002 = st.orderBook.asks.find((a) => a.id === 'S002');
    expect(s002?.remainingQuantity).toBe(20);

    const metrics = computeBookMetrics(st.orderBook, st.ltpPaise, st.volume);
    expect(metrics.bestAskPaise).toBe(rupeesToPaise(100.5));
    expect(metrics.spreadPaise).toBe(rupeesToPaise(0.5));
    expect(metrics.sellDepth).toBe(570);

    // 7. T+1 Settlement
    const stl = store.advanceToT1();
    expect(stl.success).toBe(true);
    st = useTradeSimStore.getState();
    expect(st.holding.settledQuantity).toBe(100);
    expect(st.holding.pendingQuantity).toBe(0);
    expect(st.holding.avgBuyPricePaise).toBe(rupeesToPaise(100.38));
    expect(st.holding.costBasisPaise).toBe(rupeesToPaise(10038));

    // Duplicate settlement prevention
    const dupStl = store.advanceToT1(st.settlements[0].id);
    expect(dupStl.success).toBe(false);

    // 8. Bullish (₹110) & Bearish (₹95) P&L
    const bullish = buildMarketScenarioSnapshot({
      scenarioId: 'BULLISH',
      baseHolding: st.holding,
      baseCashPaise: st.account.availableCashPaise,
      baseReservedPaise: st.account.reservedCashPaise,
      baseLtpPaise: st.ltpPaise,
    });
    expect(bullish.portfolio.marketValuePaise).toBe(rupeesToPaise(11000));
    expect(bullish.portfolio.unrealizedPnlPaise).toBe(rupeesToPaise(962));

    const bearish = buildMarketScenarioSnapshot({
      scenarioId: 'BEARISH',
      baseHolding: st.holding,
      baseCashPaise: st.account.availableCashPaise,
      baseReservedPaise: st.account.reservedCashPaise,
      baseLtpPaise: st.ltpPaise,
    });
    expect(bearish.portfolio.marketValuePaise).toBe(rupeesToPaise(9500));
    expect(bearish.portfolio.unrealizedPnlPaise).toBe(rupeesToPaise(-538));
  });

  it('rejects duplicate UPI payment IDs without double-crediting', () => {
    const store = useTradeSimStore.getState();
    store.verifyAllSteps();
    const first = store.depositFunds({ amountRupees: 15000, customPaymentId: 'UPI_DUP_1' });
    expect(first.success).toBe(true);

    const second = store.depositFunds({ amountRupees: 15000, customPaymentId: 'UPI_DUP_1' });
    expect(second.success).toBe(false);
    expect(useTradeSimStore.getState().account.availableCashPaise).toBe(rupeesToPaise(15000));
  });

  it('enforces FIFO time priority when two sell orders share the same price', () => {
    const book: OrderBook = {
      bids: [],
      asks: [
        {
          id: 'ASK_LATE',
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
          sequence: 20,
          timestamp: '09:15:20',
        },
        {
          id: 'ASK_EARLY',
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
          sequence: 10,
          timestamp: '09:15:10',
        },
      ],
    };

    const incoming: Order = {
      id: 'BUY_FIFO',
      investorId: 'INV001',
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
      sequence: 30,
      timestamp: '09:16:00',
    };

    const res = matchOrderAll({
      incomingOrder: incoming,
      book,
      startingTradeSequence: 1,
      timestamp: '09:16:00',
    });

    expect(res.trades.length).toBe(1);
    expect(res.trades[0].sellOrderId).toBe('ASK_EARLY');
    expect(res.updatedBook.asks.length).toBe(1);
    expect(res.updatedBook.asks[0].id).toBe('ASK_LATE');
  });

  it('places pending limit order on book and releases unused funds on cancellation', () => {
    const store = useTradeSimStore.getState();
    store.verifyAllSteps();
    store.depositFunds({ amountRupees: 15000 });

    // Limit buy at ₹99.50 (below best ask ₹100.20) -> rests on buy book
    const res = store.placeOrder({
      side: 'BUY',
      type: 'LIMIT',
      quantity: 50,
      limitPriceRupees: 99.5,
      autoMatch: true,
    });
    expect(res.accepted).toBe(true);

    let st = useTradeSimStore.getState();
    expect(st.trades.length).toBe(0);
    expect(st.orders[0].status).toBe('OPEN');
    expect(st.account.reservedCashPaise).toBe(rupeesToPaise(4975));
    expect(st.account.availableCashPaise).toBe(rupeesToPaise(10025));

    const cancelRes = store.cancelOrder(res.orderId!);
    expect(cancelRes.success).toBe(true);

    st = useTradeSimStore.getState();
    expect(st.account.reservedCashPaise).toBe(0);
    expect(st.account.availableCashPaise).toBe(rupeesToPaise(15000));
  });

  it('rejects insufficient funds, insufficient holdings, and prevents self-trading', () => {
    const store = useTradeSimStore.getState();
    store.verifyAllSteps();
    store.depositFunds({ amountRupees: 4962 });

    const fundsFail = store.placeOrder({
      side: 'BUY',
      type: 'LIMIT',
      quantity: 100,
      limitPriceRupees: 100,
    });
    expect(fundsFail.accepted).toBe(false);
    expect(fundsFail.message).toContain('Insufficient Funds');

    const holdFail = store.placeOrder({
      side: 'SELL',
      type: 'LIMIT',
      quantity: 150,
      limitPriceRupees: 100,
    });
    expect(holdFail.accepted).toBe(false);
    expect(holdFail.message).toContain('Insufficient Holdings');

    // Self-trade prevention in matching engine
    const selfBook = createInitialOrderBook();
    selfBook.asks = [
      {
        id: 'SELF_SELL',
        investorId: 'INV001',
        symbol: 'ABC',
        side: 'SELL',
        type: 'LIMIT',
        pricePaise: rupeesToPaise(100),
        quantity: 20,
        remainingQuantity: 20,
        filledQuantity: 0,
        reservedPaise: 0,
        reservedShares: 20,
        status: 'OPEN',
        sequence: 99,
        timestamp: '09:15:59',
      },
    ];
    const selfBuy: Order = {
      id: 'SELF_BUY',
      investorId: 'INV001',
      symbol: 'ABC',
      side: 'BUY',
      type: 'LIMIT',
      pricePaise: rupeesToPaise(100),
      quantity: 20,
      remainingQuantity: 20,
      filledQuantity: 0,
      reservedPaise: rupeesToPaise(2000),
      reservedShares: 0,
      status: 'PENDING',
      sequence: 100,
      timestamp: '09:16:00',
    };
    const matchRes = matchOrderAll({
      incomingOrder: selfBuy,
      book: selfBook,
      startingTradeSequence: 1,
      timestamp: '09:16:00',
    });
    expect(matchRes.trades.length).toBe(0);
    expect(matchRes.selfTradePrevented).toBe(true);
  });

  it('resets simulation cleanly to initial state', () => {
    const store = useTradeSimStore.getState();
    store.verifyAllSteps();
    store.depositFunds({ amountRupees: 15000 });
    store.resetSimulation();

    const st = useTradeSimStore.getState();
    expect(st.investor.kycStatus).toBe('PENDING');
    expect(st.account.availableCashPaise).toBe(0);
    expect(st.orders.length).toBe(0);
    expect(st.trades.length).toBe(0);
  });

  it('prevents cancelled or invalid orders from executing or modifying financial state', () => {
    const store = useTradeSimStore.getState();
    store.verifyAllSteps();
    store.depositFunds({ amountRupees: 15000 });

    // Invalid negative quantity order must not change cash or book
    const badOrder = store.placeOrder({
      side: 'BUY',
      type: 'LIMIT',
      quantity: -10,
      limitPriceRupees: 100,
    });
    expect(badOrder.accepted).toBe(false);
    expect(useTradeSimStore.getState().account.availableCashPaise).toBe(rupeesToPaise(15000));
    expect(useTradeSimStore.getState().orders.length).toBe(0);

    // Resting order cancelled -> cannot execute afterwards
    const placed = store.placeOrder({
      side: 'BUY',
      type: 'LIMIT',
      quantity: 20,
      limitPriceRupees: 99.5,
      autoMatch: true,
    });
    expect(placed.accepted).toBe(true);
    store.cancelOrder(placed.orderId!);

    const afterCancelStep = store.executeNextMatch(placed.orderId);
    expect(afterCancelStep.matched).toBe(false);
    const afterCancelAll = store.executeAllMatches(placed.orderId);
    expect(afterCancelAll.tradesCount).toBe(0);
    expect(useTradeSimStore.getState().account.availableCashPaise).toBe(rupeesToPaise(15000));
  });

  it('restores consistent state on Guided Demo backward and forward navigation', () => {
    const store = useTradeSimStore.getState();
    store.startGuidedDemo();

    // Jump to stage 6 (after 2nd match, entering T+1 settlement)
    store.setGuidedStageIndex(6);
    let st = useTradeSimStore.getState();
    expect(st.trades.length).toBe(2);
    expect(st.account.availableCashPaise).toBe(rupeesToPaise(4962));
    expect(st.holding.pendingQuantity).toBe(100);

    // Navigate backward to stage 5 (after 1st match, before 2nd match)
    store.prevGuidedStage();
    st = useTradeSimStore.getState();
    expect(st.guidedStageIndex).toBe(5);
    expect(st.trades.length).toBe(1);
    expect(st.trades[0].quantity).toBe(40);
    expect(st.orderBook.asks.find((a) => a.id === 'S002')?.remainingQuantity).toBe(80);

    // Navigate backward to stage 2 (KYC verified, before ₹15,000 deposit)
    store.setGuidedStageIndex(2);
    st = useTradeSimStore.getState();
    expect(st.investor.dematAccountStatus).toBe('ACTIVE');
    expect(st.account.availableCashPaise).toBe(0);
    expect(st.trades.length).toBe(0);
  });
});
