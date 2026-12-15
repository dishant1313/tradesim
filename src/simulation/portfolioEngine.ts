import { advanceSettlementToT1 } from './settlementEngine';
import { AccountLedger, Holding, Paise, Settlement } from '../types/simulation';

export interface PortfolioMetrics {
  settledQuantity: number;
  pendingQuantity: number;
  avgBuyPricePaise: Paise;
  costBasisPaise: Paise;
  currentPricePaise: Paise;
  marketValuePaise: Paise;
  unrealizedPnlPaise: Paise;
  realizedPnlPaise: Paise;
  returnPct: number;
  availableCashPaise: Paise;
  reservedCashPaise: Paise;
  totalEquityPaise: Paise;
}

/**
 * Computes portfolio valuation and P&L dynamically from holdings, current market price, and account cash.
 */
export function computePortfolioMetrics(
  holding: Holding,
  currentPricePaise: Paise,
  account: AccountLedger,
  settlements: Settlement[] = []
): PortfolioMetrics {
  // Project obligations in settlement order without making pending shares tradable.
  let position = holding;
  let ledger = account;
  for (const settlement of settlements) {
    if (settlement.status === 'SETTLED') continue;
    const result = advanceSettlementToT1({
      settlement, account: ledger, holding: position, timestamp: settlement.createdAt,
    });
    position = result.updatedHolding;
    ledger = result.updatedAccount;
  }
  const quantity = position.settledQuantity + position.pendingQuantity;
  const costBasisPaise = position.costBasisPaise + ledger.unsettledObligationPaise;
  const marketValuePaise = quantity * currentPricePaise;
  const unrealizedPnlPaise = marketValuePaise - costBasisPaise;
  const returnPct = costBasisPaise ? (unrealizedPnlPaise / costBasisPaise) * 100 : 0;
  const totalEquityPaise = ledger.availableCashPaise + ledger.reservedCashPaise + marketValuePaise;

  return {
    settledQuantity: holding.settledQuantity,
    pendingQuantity: holding.pendingQuantity,
    avgBuyPricePaise: quantity ? Math.round(costBasisPaise / quantity) : 0,
    costBasisPaise,
    currentPricePaise,
    marketValuePaise,
    unrealizedPnlPaise,
    realizedPnlPaise: position.realizedPnlPaise,
    returnPct,
    availableCashPaise: account.availableCashPaise,
    reservedCashPaise: account.reservedCashPaise,
    totalEquityPaise,
  };
}
