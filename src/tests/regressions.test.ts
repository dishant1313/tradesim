import { beforeEach, expect, it } from 'vitest';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { computePortfolioMetrics } from '../simulation/portfolioEngine';
import { selectSettlement } from '../simulation/settlementEngine';

const state = useTradeSimStore.getState;
const limit = { side: 'BUY', type: 'LIMIT', quantity: 100, limitPriceRupees: 100.2 } as const;
function portfolio() {
  const { holding, account, ltpPaise, settlements } = state();
  return computePortfolioMetrics(holding, ltpPaise, account, settlements);
}

beforeEach(() => state().setGuidedStageIndex(3));

it('persists the funded account and navigation', () => {
  const saved = JSON.parse(localStorage.getItem('tradesim-state-v1')!);
  expect(saved.state.activeSection).toBe('market');
  expect(saved.state.account.availableCashPaise).toBe(1500000);
});

it('keeps one resting bid after repeated execution attempts', () => {
  const { orderId } = state().placeOrder({ ...limit, limitPriceRupees: 99, autoMatch: true });
  state().executeAllMatches();
  state().executeNextMatch();
  expect(state().orderBook.bids.filter(o => o.id === orderId)).toHaveLength(1);
  expect(state().account.reservedCashPaise).toBe(990000);
});

it.each([true, false])('rests and cancels exactly the unfilled 60 shares (autoMatch %s)', autoMatch => {
  const { orderId } = state().placeOrder({ ...limit, autoMatch });
  if (!autoMatch) state().executeNextMatch();
  expect(state().orderBook.bids.find(o => o.id === orderId)?.remainingQuantity).toBe(60);
  expect(state().account.reservedCashPaise).toBe(601200);
  state().cancelOrder(orderId!);
  expect(state().account.reservedCashPaise).toBe(0);
  expect(state().account.availableCashPaise).toBe(1099200);
  expect(state().holding.pendingQuantity).toBe(40);
});

it('values purchases before T+1 without making them available for sale', () => {
  state().setGuidedStageIndex(6);
  expect(portfolio()).toMatchObject({
    totalEquityPaise: 1501200, marketValuePaise: 1005000, unrealizedPnlPaise: 1200,
  });
  expect(state().placeOrder({ ...limit, side: 'SELL' }).accepted).toBe(false);
  state().advanceToT1();
  expect(portfolio().totalEquityPaise).toBe(1501200);
});

it('settles buys and sales in sequence and preserves equity at each step', () => {
  state().setGuidedStageIndex(7);
  state().placeOrder({ ...limit, quantity: 1, limitPriceRupees: 101, autoMatch: true });
  state().placeOrder({ ...limit, quantity: 10, side: 'SELL', limitPriceRupees: 99, autoMatch: true });
  expect(selectSettlement(state().settlements)?.side).toBe('BUY');
  const equity = portfolio().totalEquityPaise;
  expect(state().advanceToT1().success).toBe(true);
  expect(portfolio().totalEquityPaise).toBe(equity);
  expect(selectSettlement(state().settlements)?.side).toBe('SELL');
  expect(state().advanceToT1().success).toBe(true);
  expect(state().holding.settledQuantity).toBe(91);
  expect(portfolio().totalEquityPaise).toBe(equity);
  expect(state().advanceToT1().success).toBe(false);
});

it('cancels excess market demand after stepped fills exhaust liquidity', () => {
  state().depositFunds({ amountRupees: 100000 });
  state().placeOrder({ ...limit, type: 'MARKET', quantity: 1000 });
  const levels = state().orderBook.asks.length;
  for (let i = 0; i < levels; i++) state().executeNextMatch();
  expect(state().orders[0].remainingQuantity).toBe(0);
  expect(state().account.reservedCashPaise).toBe(0);
  expect(state().orderBook.asks).toHaveLength(0);
});

it('runs all rejection scenarios independently of a well-funded account', () => {
  state().depositFunds({ amountRupees: 50000 });
  state().placeOrder({ ...limit, quantity: 160, limitPriceRupees: 105, autoMatch: true });
  state().advanceToT1();
  const { account, holding, orderBook } = state();
  expect(holding.settledQuantity).toBe(160);
  for (const scenario of ['NO_KYC', 'INSUFFICIENT_FUNDS', 'INSUFFICIENT_HOLDINGS', 'INVALID_QTY',
    'INVALID_PRICE', 'DUPLICATE_UPI', 'DUPLICATE_ORDER', 'DUPLICATE_SETTLEMENT',
    'SELF_TRADE', 'INSUFFICIENT_LIQUIDITY']) {
    expect(state().runRiskLabTest(scenario).rejected, scenario).toBe(true);
  }
  expect(state().runRiskLabTest('UNKNOWN').rejected).toBe(false);
  expect(state()).toMatchObject({ account, holding, orderBook });
});
