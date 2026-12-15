import { Holding, MarketScenarioId, Order, OrderBook, Paise, Settlement } from '../types/simulation';
import { rupeesToPaise } from '../utils/format';
import { computeBookMetrics, createInitialOrderBook, sortAsks, sortBids } from './orderBook';
import { computePortfolioMetrics, PortfolioMetrics } from './portfolioEngine';

export interface ScenarioSnapshot {
  id: MarketScenarioId;
  title: string;
  description: string;
  simulatedPricePaise: Paise;
  orderBook: OrderBook;
  portfolio: PortfolioMetrics;
  bestBidPaise: Paise | null;
  bestAskPaise: Paise | null;
  spreadPaise: Paise | null;
  buyDepth: number;
  sellDepth: number;
  syntheticNote: string;
}

/**
 * Generates an independent scenario snapshot without mutating the main guided simulation state.
 */
export function buildMarketScenarioSnapshot(params: {
  scenarioId: MarketScenarioId;
  baseHolding: Holding;
  settlements?: Settlement[];
  baseCashPaise: Paise;
  baseReservedPaise: Paise;
  baseLtpPaise: Paise;
  customPriceRupees?: number;
  customOrderQty?: number;
  customOrderSide?: 'BUY' | 'SELL';
}): ScenarioSnapshot {
  const {
    scenarioId,
    baseHolding,
    baseCashPaise,
    baseReservedPaise,
    baseLtpPaise,
    customPriceRupees = 104,
    customOrderQty = 120,
    customOrderSide = 'BUY',
  } = params;

  const baseBook = createInitialOrderBook();
  const baseAccount = {
    availableCashPaise: baseCashPaise,
    reservedCashPaise: baseReservedPaise,
    unsettledObligationPaise: 0,
  };

  let simulatedPricePaise = baseLtpPaise;
  let book: OrderBook = baseBook;
  let title = 'Current Market Baseline';
  let description = 'Live state derived from your current simulation order book and holdings.';
  let syntheticNote = 'Actual simulation state.';

  if (scenarioId === 'BULLISH') {
    simulatedPricePaise = rupeesToPaise(110);
    title = 'Bullish Rally (+9.5%)';
    description = 'Strong institutional buying lifts ABC Technologies to ₹110.00.';
    syntheticNote = 'Synthetic upward order flow shifting best bid/ask to ₹109.80 / ₹110.00.';
    book = {
      bids: sortBids(
        baseBook.bids.map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(109.8 - idx * 0.3),
        }))
      ),
      asks: sortAsks(
        baseBook.asks.map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(110.0 + idx * 0.4),
        }))
      ),
    };
  } else if (scenarioId === 'BEARISH') {
    simulatedPricePaise = rupeesToPaise(95);
    title = 'Bearish Sell-off (−5.4%)';
    description = 'Heavy selling pressure pushes ABC Technologies down to ₹95.00.';
    syntheticNote = 'Synthetic downward order flow shifting best bid/ask to ₹94.80 / ₹95.00.';
    book = {
      bids: sortBids(
        baseBook.bids.map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(94.8 - idx * 0.4),
        }))
      ),
      asks: sortAsks(
        baseBook.asks.map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(95.0 + idx * 0.5),
        }))
      ),
    };
  } else if (scenarioId === 'HIGH_LIQUIDITY') {
    simulatedPricePaise = rupeesToPaise(100.15);
    title = 'High Liquidity (Tight Spread)';
    description = 'Deep market-maker participation narrows bid-ask spread to ₹0.05 with 3x depth.';
    syntheticNote = 'Synthetic market-maker quotes with tight ₹0.05 spread and 2,000+ shares/side.';
    book = {
      bids: sortBids(
        baseBook.bids.map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(100.1 - idx * 0.1),
          remainingQuantity: o.remainingQuantity * 3,
          quantity: o.quantity * 3,
        }))
      ),
      asks: sortAsks(
        baseBook.asks.map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(100.15 + idx * 0.1),
          remainingQuantity: o.remainingQuantity * 3,
          quantity: o.quantity * 3,
        }))
      ),
    };
  } else if (scenarioId === 'LOW_LIQUIDITY') {
    simulatedPricePaise = rupeesToPaise(100.5);
    title = 'Low Liquidity (Wide Spread)';
    description = 'Thin order book widens spread to ₹2.50, increasing slippage risk on market orders.';
    syntheticNote = 'Synthetic thin book: 25% normal depth and ₹2.50 bid-ask spread.';
    book = {
      bids: sortBids(
        baseBook.bids.slice(0, 3).map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(99.0 - idx * 1.0),
          remainingQuantity: Math.max(10, Math.round(o.remainingQuantity * 0.25)),
          quantity: Math.max(10, Math.round(o.quantity * 0.25)),
        }))
      ),
      asks: sortAsks(
        baseBook.asks.slice(0, 3).map((o, idx) => ({
          ...o,
          pricePaise: rupeesToPaise(101.5 + idx * 1.2),
          remainingQuantity: Math.max(10, Math.round(o.remainingQuantity * 0.25)),
          quantity: Math.max(10, Math.round(o.quantity * 0.25)),
        }))
      ),
    };
  } else if (scenarioId === 'CUSTOM') {
    simulatedPricePaise = rupeesToPaise(customPriceRupees);
    title = `Custom Incoming ${customOrderSide} (${customOrderQty} @ ₹${customPriceRupees.toFixed(2)})`;
    description = `Simulates an external ${customOrderSide} order of ${customOrderQty} shares at ₹${customPriceRupees.toFixed(2)}.`;
    syntheticNote = 'Independent custom order book snapshot.';
    const customOrder: Order = {
      id: 'EXT001',
      investorId: 'MKT_EXT',
      symbol: 'ABC',
      side: customOrderSide,
      type: 'LIMIT',
      pricePaise: simulatedPricePaise,
      quantity: customOrderQty,
      remainingQuantity: customOrderQty,
      filledQuantity: 0,
      reservedPaise: customOrderSide === 'BUY' ? customOrderQty * simulatedPricePaise : 0,
      reservedShares: customOrderSide === 'SELL' ? customOrderQty : 0,
      status: 'OPEN',
      sequence: 999,
      timestamp: 'SIM',
      isRestingLiquidity: true,
    };
    book = {
      bids: customOrderSide === 'BUY' ? sortBids([...baseBook.bids, customOrder]) : baseBook.bids,
      asks: customOrderSide === 'SELL' ? sortAsks([...baseBook.asks, customOrder]) : baseBook.asks,
    };
  }

  const metrics = computeBookMetrics(book, simulatedPricePaise, 0);
  const portfolio = computePortfolioMetrics(baseHolding, simulatedPricePaise, baseAccount, params.settlements);

  return {
    id: scenarioId,
    title,
    description,
    simulatedPricePaise,
    orderBook: book,
    portfolio,
    bestBidPaise: metrics.bestBidPaise,
    bestAskPaise: metrics.bestAskPaise,
    spreadPaise: metrics.spreadPaise,
    buyDepth: metrics.buyDepth,
    sellDepth: metrics.sellDepth,
    syntheticNote,
  };
}
