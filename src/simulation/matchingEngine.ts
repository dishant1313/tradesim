import {
  ExecutionAnalyticsSummary,
  Order,
  OrderBook,
  Paise,
  Trade,
} from '../types/simulation';
import { formatPriceINR } from '../utils/format';
import {
  insertRestingOrder,
  sortAsks,
  sortBids,
  updateRestingOrderInBook,
} from './orderBook';

export interface SingleMatchResult {
  matched: boolean;
  trade: Trade | null;
  updatedIncomingOrder: Order;
  matchedRestingOrder: Order | null;
  updatedBook: OrderBook;
  releasedPaise: Paise;
  logMessage: string;
}

export interface FullMatchResult {
  trades: Trade[];
  finalIncomingOrder: Order;
  updatedBook: OrderBook;
  totalReleasedPaise: Paise;
  logs: string[];
  selfTradePrevented: boolean;
}

/**
 * Checks whether an incoming order can match against a resting opposite-side order.
 * Enforces self-trade prevention and price compatibility.
 */
export function isMatchCompatible(incoming: Order, resting: Order): {
  compatible: boolean;
  selfTradeBlocked: boolean;
} {
  if (incoming.investorId === resting.investorId) {
    return { compatible: false, selfTradeBlocked: true };
  }

  if (incoming.type === 'MARKET') {
    return { compatible: true, selfTradeBlocked: false };
  }

  if (incoming.side === 'BUY') {
    return {
      compatible: incoming.pricePaise >= resting.pricePaise,
      selfTradeBlocked: false,
    };
  }

  return {
    compatible: resting.pricePaise >= incoming.pricePaise,
    selfTradeBlocked: false,
  };
}

/**
 * Estimate executable cost for a MARKET BUY order against current ask liquidity.
 */
export function estimateMarketBuyCost(
  asks: Order[],
  quantity: number,
  investorId: string
): {
  executableQty: number;
  totalCostPaise: Paise;
  unfilledQty: number;
} {
  const sortedAsks = sortAsks(asks).filter((a) => a.investorId !== investorId);
  let remaining = quantity;
  let totalCostPaise = 0;
  let executableQty = 0;

  for (const ask of sortedAsks) {
    if (remaining <= 0) break;
    const fill = Math.min(remaining, ask.remainingQuantity);
    totalCostPaise += fill * ask.pricePaise;
    executableQty += fill;
    remaining -= fill;
  }

  return {
    executableQty,
    totalCostPaise,
    unfilledQty: remaining,
  };
}

/**
 * Executes a single price-time priority match step.
 * Uses the resting order price as the execution price.
 */
export function executeSingleMatchStep(params: {
  incomingOrder: Order;
  book: OrderBook;
  tradeId: string;
  tradeSequence: number;
  timestamp: string;
}): SingleMatchResult {
  const { incomingOrder, book, tradeId, tradeSequence, timestamp } = params;

  if (incomingOrder.remainingQuantity <= 0 || incomingOrder.status === 'CANCELLED') {
    return {
      matched: false,
      trade: null,
      updatedIncomingOrder: incomingOrder,
      matchedRestingOrder: null,
      updatedBook: book,
      releasedPaise: 0,
      logMessage: `Order ${incomingOrder.id} has no remaining quantity to match.`,
    };
  }

  const oppositeSide =
    incomingOrder.side === 'BUY' ? sortAsks(book.asks) : sortBids(book.bids);

  let selfTradeSkipped = false;
  let bestCompatible: Order | null = null;

  for (const candidate of oppositeSide) {
    const check = isMatchCompatible(incomingOrder, candidate);
    if (check.selfTradeBlocked) {
      selfTradeSkipped = true;
      continue;
    }
    if (check.compatible) {
      bestCompatible = candidate;
      break;
    }
    // Because oppositeSide is sorted by best price first, if price is incompatible, no further orders can match
    break;
  }

  if (!bestCompatible) {
    const reason = selfTradeSkipped
      ? `Self-trade prevention blocked matching against own resting order.`
      : `No compatible opposite-side order available for ${incomingOrder.id}.`;
    return {
      matched: false,
      trade: null,
      updatedIncomingOrder: incomingOrder,
      matchedRestingOrder: null,
      updatedBook: book,
      releasedPaise: 0,
      logMessage: reason,
    };
  }

  const execQty = Math.min(incomingOrder.remainingQuantity, bestCompatible.remainingQuantity);
  const execPricePaise = bestCompatible.pricePaise; // Resting order price
  const totalValuePaise = execQty * execPricePaise;

  const newIncomingRemaining = incomingOrder.remainingQuantity - execQty;
  const newIncomingFilled = incomingOrder.filledQuantity + execQty;
  const newIncomingStatus = newIncomingRemaining === 0 ? 'FILLED' : 'PARTIALLY_FILLED';

  // For BUY LIMIT orders, if executed at a better (lower) price than limit, release the price difference
  let releasedPaise = 0;
  let nextReservedPaise = incomingOrder.reservedPaise;
  if (incomingOrder.side === 'BUY' && incomingOrder.type === 'LIMIT') {
    const reservedForSlice = execQty * incomingOrder.pricePaise;
    releasedPaise = Math.max(0, reservedForSlice - totalValuePaise);
    nextReservedPaise = Math.max(0, incomingOrder.reservedPaise - reservedForSlice);
  } else if (incomingOrder.side === 'BUY' && incomingOrder.type === 'MARKET') {
    nextReservedPaise = Math.max(0, incomingOrder.reservedPaise - totalValuePaise);
  }

  const updatedIncomingOrder: Order = {
    ...incomingOrder,
    remainingQuantity: newIncomingRemaining,
    filledQuantity: newIncomingFilled,
    reservedPaise: nextReservedPaise,
    reservedShares: incomingOrder.side === 'SELL' ? newIncomingRemaining : 0,
    status: newIncomingStatus,
  };

  const newRestingRemaining = Math.max(0, bestCompatible.remainingQuantity - execQty);
  const newRestingFilled = bestCompatible.filledQuantity + execQty;
  const updatedRestingOrder: Order = {
    ...bestCompatible,
    remainingQuantity: newRestingRemaining,
    filledQuantity: newRestingFilled,
    status: newRestingRemaining === 0 ? 'FILLED' : 'PARTIALLY_FILLED',
  };

  const updatedBook = updateRestingOrderInBook(book, updatedRestingOrder);

  const trade: Trade = {
    id: tradeId,
    buyOrderId: incomingOrder.side === 'BUY' ? incomingOrder.id : bestCompatible.id,
    sellOrderId: incomingOrder.side === 'SELL' ? incomingOrder.id : bestCompatible.id,
    buyerId: incomingOrder.side === 'BUY' ? incomingOrder.investorId : bestCompatible.investorId,
    sellerId: incomingOrder.side === 'SELL' ? incomingOrder.investorId : bestCompatible.investorId,
    symbol: incomingOrder.symbol,
    pricePaise: execPricePaise,
    quantity: execQty,
    totalValuePaise,
    timestamp,
    sequence: tradeSequence,
  };

  const logMessage =
    `Best ${bestCompatible.side.toLowerCase()} order ${bestCompatible.id} selected. ` +
    `${execQty} shares executed at ${formatPriceINR(execPricePaise)}. ` +
    `${newIncomingRemaining === 0 ? 'Order fully filled.' : `${newIncomingRemaining} shares remaining.`}`;

  return {
    matched: true,
    trade,
    updatedIncomingOrder,
    matchedRestingOrder: updatedRestingOrder,
    updatedBook,
    releasedPaise,
    logMessage,
  };
}

/**
 * Runs continuous price-time priority matching until filled or no compatible liquidity remains.
 */
export function matchOrderAll(params: {
  incomingOrder: Order;
  book: OrderBook;
  startingTradeSequence: number;
  singleStep?: boolean;
  timestamp: string;
}): FullMatchResult {
  let currentOrder = { ...params.incomingOrder };
  // A retried order must never leave a stale copy at its old depth.
  let currentBook = {
    bids: params.book.bids.filter(o => o.id !== currentOrder.id),
    asks: params.book.asks.filter(o => o.id !== currentOrder.id),
  };
  let tradeSeq = params.startingTradeSequence;
  const trades: Trade[] = [];
  const logs: string[] = [];
  let totalReleasedPaise = 0;
  let selfTradePrevented = false;

  while (currentOrder.remainingQuantity > 0) {
    // Stop before the next fill, but finalize any non-executable remainder now.
    if (params.singleStep && trades.length > 0) {
      const opposite = currentOrder.side === 'BUY' ? currentBook.asks : currentBook.bids;
      if (opposite.some(o => isMatchCompatible(currentOrder, o).compatible)) {
        return { trades, finalIncomingOrder: currentOrder, updatedBook: currentBook,
          totalReleasedPaise, logs, selfTradePrevented };
      }
    }
    const step = executeSingleMatchStep({
      incomingOrder: currentOrder,
      book: currentBook,
      tradeId: `TRD${String(tradeSeq).padStart(3, '0')}`,
      tradeSequence: tradeSeq,
      timestamp: params.timestamp,
    });

    if (!step.matched || !step.trade) {
      if (step.logMessage.includes('Self-trade')) {
        selfTradePrevented = true;
      }
      logs.push(step.logMessage);
      break;
    }

    trades.push(step.trade);
    logs.push(step.logMessage);
    currentOrder = step.updatedIncomingOrder;
    currentBook = step.updatedBook;
    totalReleasedPaise += step.releasedPaise;
    tradeSeq += 1;
  }

  // Handle any unfilled remainder
  if (currentOrder.remainingQuantity > 0) {
    if (currentOrder.type === 'LIMIT') {
      currentOrder = {
        ...currentOrder,
        status: currentOrder.filledQuantity > 0 ? 'PARTIALLY_FILLED' : 'OPEN',
      };
      currentBook = insertRestingOrder(currentBook, currentOrder);
      logs.push(
        `Remaining ${currentOrder.remainingQuantity} shares of ${currentOrder.id} placed on ${currentOrder.side} order book at ${formatPriceINR(currentOrder.pricePaise)}.`
      );
    } else {
      // Documented IOC-like simulation policy for unmatched MARKET order remainder
      totalReleasedPaise += currentOrder.reservedPaise;
      currentOrder = {
        ...currentOrder,
        reservedPaise: 0,
        reservedShares: 0,
        status: currentOrder.filledQuantity > 0 ? 'PARTIALLY_FILLED' : 'CANCELLED',
        remainingQuantity: 0,
      };
      logs.push(
        `Unmatched MARKET order remainder cancelled under Immediate-or-Cancel (IOC) simulation policy; unused funds released.`
      );
    }
  }

  return {
    trades,
    finalIncomingOrder: currentOrder,
    updatedBook: currentBook,
    totalReleasedPaise,
    logs,
    selfTradePrevented,
  };
}

/**
 * Dynamically derives all execution analytics from actual Trade records.
 */
export function computeExecutionAnalytics(
  trades: Trade[],
  reservedFundsPaise: Paise,
  initialBestAskPaise: Paise
): ExecutionAnalyticsSummary {
  const totalQuantity = trades.reduce((sum, t) => sum + t.quantity, 0);
  const totalExecutionCostPaise = trades.reduce((sum, t) => sum + t.totalValuePaise, 0);
  const weightedAvgPricePaise =
    totalQuantity > 0 ? Math.round(totalExecutionCostPaise / totalQuantity) : 0;
  const releasedFundsPaise = Math.max(0, reservedFundsPaise - totalExecutionCostPaise);
  const slippagePerSharePaise =
    totalQuantity > 0 ? weightedAvgPricePaise - initialBestAskPaise : 0;
  const totalSlippageCostPaise = totalExecutionCostPaise - totalQuantity * initialBestAskPaise;

  return {
    totalQuantity,
    totalExecutionCostPaise,
    weightedAvgPricePaise,
    reservedFundsPaise,
    releasedFundsPaise,
    slippagePerSharePaise,
    totalSlippageCostPaise,
  };
}
