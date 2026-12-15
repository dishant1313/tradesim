import { INITIAL_BUY_ORDERS, INITIAL_SELL_ORDERS } from '../data/initialMarket';
import { MarketMetrics, Order, OrderBook, Paise } from '../types/simulation';

/**
 * Sort BUY orders by Price-Time Priority:
 * 1. Highest price first
 * 2. Earliest sequence number first (FIFO)
 */
export function sortBids(bids: Order[]): Order[] {
  return [...bids]
    .filter((o) => o.remainingQuantity > 0 && (o.status === 'OPEN' || o.status === 'PARTIALLY_FILLED'))
    .sort((a, b) => {
      if (b.pricePaise !== a.pricePaise) return b.pricePaise - a.pricePaise;
      return a.sequence - b.sequence;
    });
}

/**
 * Sort SELL orders by Price-Time Priority:
 * 1. Lowest price first
 * 2. Earliest sequence number first (FIFO)
 */
export function sortAsks(asks: Order[]): Order[] {
  return [...asks]
    .filter((o) => o.remainingQuantity > 0 && (o.status === 'OPEN' || o.status === 'PARTIALLY_FILLED'))
    .sort((a, b) => {
      if (a.pricePaise !== b.pricePaise) return a.pricePaise - b.pricePaise;
      return a.sequence - b.sequence;
    });
}

export function createInitialOrderBook(): OrderBook {
  return {
    bids: sortBids(INITIAL_BUY_ORDERS.map((o) => ({ ...o }))),
    asks: sortAsks(INITIAL_SELL_ORDERS.map((o) => ({ ...o }))),
  };
}

export function getBestBid(book: OrderBook): Order | null {
  const sorted = sortBids(book.bids);
  return sorted.length > 0 ? sorted[0] : null;
}

export function getBestAsk(book: OrderBook): Order | null {
  const sorted = sortAsks(book.asks);
  return sorted.length > 0 ? sorted[0] : null;
}

export function insertRestingOrder(book: OrderBook, order: Order): OrderBook {
  if (order.remainingQuantity <= 0) return book;
  const side = order.side === 'BUY' ? book.bids : book.asks;
  if (side.some(o => o.id === order.id)) return updateRestingOrderInBook(book, order);
  if (order.side === 'BUY') {
    return {
      bids: sortBids([...book.bids, { ...order }]),
      asks: book.asks,
    };
  }
  return {
    bids: book.bids,
    asks: sortAsks([...book.asks, { ...order }]),
  };
}

export function updateRestingOrderInBook(book: OrderBook, updated: Order): OrderBook {
  if (updated.side === 'BUY') {
    const nextBids = book.bids
      .map((o) => (o.id === updated.id ? { ...updated } : o))
      .filter((o) => o.remainingQuantity > 0);
    return { bids: sortBids(nextBids), asks: book.asks };
  }
  const nextAsks = book.asks
    .map((o) => (o.id === updated.id ? { ...updated } : o))
    .filter((o) => o.remainingQuantity > 0);
  return { bids: book.bids, asks: sortAsks(nextAsks) };
}

export function cancelOrderInBook(
  book: OrderBook,
  orderId: string
): { book: OrderBook; cancelledOrder: Order | null } {
  const bidTarget = book.bids.find((o) => o.id === orderId);
  if (bidTarget) {
    const cancelledOrder: Order = {
      ...bidTarget,
      status: 'CANCELLED',
    };
    return {
      book: {
        bids: book.bids.filter((o) => o.id !== orderId),
        asks: book.asks,
      },
      cancelledOrder,
    };
  }

  const askTarget = book.asks.find((o) => o.id === orderId);
  if (askTarget) {
    const cancelledOrder: Order = {
      ...askTarget,
      status: 'CANCELLED',
    };
    return {
      book: {
        bids: book.bids,
        asks: book.asks.filter((o) => o.id !== orderId),
      },
      cancelledOrder,
    };
  }

  return { book, cancelledOrder: null };
}

export function computeBookMetrics(
  book: OrderBook,
  ltpPaise: Paise,
  volume: number,
  symbol = 'ABC',
  companyName = 'ABC Technologies'
): MarketMetrics {
  const bestBid = getBestBid(book);
  const bestAsk = getBestAsk(book);
  const bestBidPaise = bestBid ? bestBid.pricePaise : null;
  const bestAskPaise = bestAsk ? bestAsk.pricePaise : null;
  const spreadPaise =
    bestBidPaise !== null && bestAskPaise !== null ? bestAskPaise - bestBidPaise : null;

  const buyDepth = book.bids.reduce((sum, o) => sum + o.remainingQuantity, 0);
  const sellDepth = book.asks.reduce((sum, o) => sum + o.remainingQuantity, 0);

  return {
    symbol,
    companyName,
    ltpPaise,
    initialBestBidPaise: 10000,
    initialBestAskPaise: 10020,
    initialLtpPaise: 10010,
    initialSpreadPaise: 20,
    initialBuyDepth: 1000,
    initialSellDepth: 670,
    bestBidPaise,
    bestAskPaise,
    spreadPaise,
    buyDepth,
    sellDepth,
    volume,
  };
}
