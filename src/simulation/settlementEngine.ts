import {
  AccountLedger,
  Holding,
  OrderSide,
  Paise,
  Settlement,
  Trade,
} from '../types/simulation';

export function createPendingSettlement(params: {
  settlementId: string;
  trades: Trade[];
  symbol: string;
  side: OrderSide;
  timestamp: string;
}): Settlement | null {
  const { settlementId, trades, symbol, side, timestamp } = params;
  if (trades.length === 0) return null;

  const quantity = trades.reduce((sum, t) => sum + t.quantity, 0);
  const committedFundsPaise = trades.reduce((sum, t) => sum + t.totalValuePaise, 0);

  return {
    id: settlementId,
    tradeIds: trades.map((t) => t.id),
    symbol,
    side,
    quantity,
    committedFundsPaise,
    status: 'PENDING',
    tradeDateLabel: 'T',
    settlementDateLabel: 'T+1',
    createdAt: timestamp,
  };
}

export interface SettlementAdvanceResult {
  success: boolean;
  settlement: Settlement;
  updatedAccount: AccountLedger;
  updatedHolding: Holding;
  message: string;
}

/**
 * Advances a PENDING / CLEARING settlement to SETTLED (T+1).
 * Prevents duplicate settlement so trade cost and share transfers never double-count.
 */
export function advanceSettlementToT1(params: {
  settlement: Settlement;
  account: AccountLedger;
  holding: Holding;
  timestamp: string;
}): SettlementAdvanceResult {
  const { settlement, account, holding, timestamp } = params;

  if (settlement.status === 'SETTLED') {
    return {
      success: false,
      settlement,
      updatedAccount: account,
      updatedHolding: holding,
      message: `Settlement ${settlement.id} is already SETTLED. Duplicate settlement prevented.`,
    };
  }

  const nextAccount: AccountLedger = { ...account };
  const nextHolding: Holding = { ...holding };

  if (settlement.side === 'BUY') {
    // Clear unsettled obligation; funds were already moved from available -> reserved -> unsettled obligation at execution
    nextAccount.unsettledObligationPaise = Math.max(
      0,
      account.unsettledObligationPaise - settlement.committedFundsPaise
    );

    // Move pending shares into settled holdings and update weighted average cost basis
    const settleQty = Math.min(settlement.quantity, holding.pendingQuantity);
    const totalCostBasisPaise = holding.costBasisPaise + settlement.committedFundsPaise;
    const totalSettledQty = holding.settledQuantity + settleQty;
    const avgBuyPricePaise =
      totalSettledQty > 0 ? Math.round(totalCostBasisPaise / totalSettledQty) : 0;

    nextHolding.pendingQuantity = Math.max(0, holding.pendingQuantity - settleQty);
    nextHolding.settledQuantity = totalSettledQty;
    nextHolding.costBasisPaise = totalCostBasisPaise;
    nextHolding.avgBuyPricePaise = avgBuyPricePaise;
  } else {
    // Delivery SELL settlement: credit sale proceeds to available cash and reduce reserved shares
    nextAccount.availableCashPaise =
      account.availableCashPaise + settlement.committedFundsPaise;

    const soldQty = Math.min(settlement.quantity, holding.settledQuantity);
    const costReduction =
      holding.settledQuantity > 0
        ? Math.round((holding.costBasisPaise * soldQty) / holding.settledQuantity)
        : 0;
    const realizedGain = settlement.committedFundsPaise - costReduction;

    nextHolding.settledQuantity = Math.max(0, holding.settledQuantity - soldQty);
    nextHolding.reservedQuantity = Math.max(0, holding.reservedQuantity - soldQty);
    nextHolding.costBasisPaise = Math.max(0, holding.costBasisPaise - costReduction);
    nextHolding.realizedPnlPaise = holding.realizedPnlPaise + realizedGain;
    nextHolding.avgBuyPricePaise =
      nextHolding.settledQuantity > 0
        ? Math.round(nextHolding.costBasisPaise / nextHolding.settledQuantity)
        : 0;
  }

  const settledRecord: Settlement = {
    ...settlement,
    status: 'SETTLED',
    settledAt: timestamp,
  };

  return {
    success: true,
    settlement: settledRecord,
    updatedAccount: nextAccount,
    updatedHolding: nextHolding,
    message: `Settlement ${settlement.id} completed on T+1. ${settlement.quantity} shares of ${settlement.symbol} settled.`,
  };
}

export function selectSettlement(settlements: Settlement[]) {
  return settlements.find(s => s.status !== 'SETTLED') ?? settlements[settlements.length - 1];
}

export function computeCommittedFunds(settlements: Settlement[]): Paise {
  return settlements
    .filter((s) => s.status !== 'SETTLED' && s.side === 'BUY')
    .reduce((sum, s) => sum + s.committedFundsPaise, 0);
}
