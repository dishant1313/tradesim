import {
  AccountLedger,
  Holding,
  Investor,
  Order,
  OrderBook,
  OrderSide,
  OrderType,
  Paise,
  RiskCheckStep,
  ValidationResult,
} from '../types/simulation';
import { formatINR, formatPriceINR } from '../utils/format';
import { estimateMarketBuyCost } from './matchingEngine';

export interface OrderValidationInput {
  orderId: string;
  investor: Investor;
  account: AccountLedger;
  holding: Holding;
  book: OrderBook;
  existingOrderIds: string[];
  side: OrderSide;
  type: OrderType;
  quantity: number;
  pricePaise: Paise;
}

/**
 * Broker Risk Management System (RMS) 7-step pre-trade validation pipeline.
 * Pure function: does not mutate state.
 */
export function validateOrderPlacement(input: OrderValidationInput): ValidationResult & {
  requiredReservePaise: Paise;
  requiredReserveShares: number;
} {
  const {
    orderId,
    investor,
    account,
    holding,
    book,
    existingOrderIds,
    side,
    type,
    quantity,
    pricePaise,
  } = input;

  const steps: RiskCheckStep[] = [];
  let requiredReservePaise = 0;
  let requiredReserveShares = 0;

  // 1. KYC Validation
  const kycPassed = investor.kycStatus === 'VERIFIED';
  steps.push({
    id: 'kyc',
    label: 'KYC Validation',
    passed: kycPassed,
    detail: kycPassed
      ? `KYC verified for ${investor.id}`
      : 'ORDER REJECTED — KYC verification is pending.',
  });

  // 2. Account Status Validation
  const accountsActive =
    investor.tradingAccountStatus === 'ACTIVE' && investor.dematAccountStatus === 'ACTIVE';
  steps.push({
    id: 'account',
    label: 'Account Status Validation',
    passed: accountsActive,
    detail: accountsActive
      ? `Trading (${investor.tradingAccountId}) & Demat (${investor.dematId}) active`
      : 'ORDER REJECTED — Trading or Demat account is inactive.',
  });

  // 3. Quantity Validation
  const qtyValid = Number.isSafeInteger(quantity) && quantity > 0;
  steps.push({
    id: 'quantity',
    label: 'Quantity Validation',
    passed: qtyValid,
    detail: qtyValid
      ? `Order quantity ${quantity} shares is valid`
      : 'ORDER REJECTED — Quantity must be a positive whole number.',
  });

  // 4. Price Validation
  const priceValid =
    type === 'MARKET' || (Number.isFinite(pricePaise) && pricePaise > 0);
  steps.push({
    id: 'price',
    label: 'Price Validation',
    passed: priceValid,
    detail:
      type === 'MARKET'
        ? 'Market order executes against best available order book prices'
        : priceValid
          ? `Limit price ${formatPriceINR(pricePaise)} is valid`
          : 'ORDER REJECTED — Limit price must be greater than ₹0.00.',
  });

  // 5. Duplicate Order ID Check
  const isDuplicate = existingOrderIds.includes(orderId);
  steps.push({
    id: 'duplicate',
    label: 'Order Idempotency Check',
    passed: !isDuplicate,
    detail: !isDuplicate
      ? `Order ID ${orderId} is unique`
      : `ORDER REJECTED — Duplicate order request (${orderId}).`,
  });

  // 6. Balance / Holdings & Liquidity Affordability Validation
  let balanceValid = false;
  let balanceDetail = '';

  if (side === 'BUY') {
    if (type === 'LIMIT') {
      requiredReservePaise = qtyValid && priceValid ? quantity * pricePaise : 0;
      balanceValid = qtyValid && priceValid && requiredReservePaise <= account.availableCashPaise;
      balanceDetail = balanceValid
        ? `Available ${formatINR(account.availableCashPaise)} ≥ Required ${formatINR(requiredReservePaise)}`
        : `ORDER REJECTED — Insufficient Funds. Available: ${formatINR(account.availableCashPaise)}, Required: ${formatINR(requiredReservePaise)}.`;
    } else {
      // MARKET BUY: compute executable cost from resting asks
      const est = estimateMarketBuyCost(book.asks, qtyValid ? quantity : 0, investor.id);
      if (est.executableQty === 0) {
        balanceValid = false;
        balanceDetail = 'ORDER REJECTED — Insufficient Market Liquidity on sell side.';
      } else if (est.totalCostPaise > account.availableCashPaise) {
        balanceValid = false;
        balanceDetail = `ORDER REJECTED — Insufficient Funds for Market Buy. Estimated cost ${formatINR(est.totalCostPaise)} exceeds available ${formatINR(account.availableCashPaise)}.`;
      } else {
        requiredReservePaise = est.totalCostPaise;
        balanceValid = true;
        balanceDetail =
          est.unfilledQty > 0
            ? `Executable liquidity: ${est.executableQty} shares (${formatINR(est.totalCostPaise)}); ${est.unfilledQty} shares will cancel under IOC policy.`
            : `Available ${formatINR(account.availableCashPaise)} ≥ Market cost ${formatINR(est.totalCostPaise)}`;
      }
    }
  } else {
    // Delivery-based SELL: no short selling allowed
    const freeHoldings = Math.max(0, holding.settledQuantity - holding.reservedQuantity);
    requiredReserveShares = qtyValid ? quantity : 0;
    if (!qtyValid) {
      balanceValid = false;
      balanceDetail = 'ORDER REJECTED — Invalid sell quantity.';
    } else if (quantity > freeHoldings) {
      balanceValid = false;
      balanceDetail = `ORDER REJECTED — Insufficient Holdings. Available settled shares: ${freeHoldings}, Requested sale: ${quantity}.`;
    } else if (type === 'MARKET') {
      const hasBidLiquidity = book.bids.some((b) => b.investorId !== investor.id && b.remainingQuantity > 0);
      if (!hasBidLiquidity) {
        balanceValid = false;
        balanceDetail = 'ORDER REJECTED — Insufficient Market Liquidity on buy side.';
      } else {
        balanceValid = true;
        balanceDetail = `Settled holdings ${freeHoldings} ≥ Requested sale ${quantity} shares`;
      }
    } else {
      balanceValid = true;
      balanceDetail = `Settled holdings ${freeHoldings} ≥ Requested sale ${quantity} shares`;
    }
  }

  steps.push({
    id: 'balance',
    label: side === 'BUY' ? 'Available Balance Validation' : 'Settled Holdings Validation',
    passed: balanceValid,
    detail: balanceDetail,
  });

  // 7. Self-trade check for immediate crossing against own resting order
  const oppositeOrders: Order[] = side === 'BUY' ? book.asks : book.bids;
  const ownCross =
    qtyValid &&
    priceValid &&
    oppositeOrders.some(
      (o) =>
        o.investorId === investor.id &&
        o.remainingQuantity > 0 &&
        (type === 'MARKET' ||
          (side === 'BUY' ? pricePaise >= o.pricePaise : o.pricePaise >= pricePaise))
    );

  steps.push({
    id: 'self_trade',
    label: 'Self-Trade Prevention Check',
    passed: !ownCross,
    detail: !ownCross
      ? 'No crossing self-order detected'
      : 'ORDER REJECTED — Self-trading attempt detected against your own resting order.',
  });

  const failedStep = steps.find((s) => !s.passed);
  return {
    valid: !failedStep,
    steps,
    rejectionReason: failedStep?.detail,
    requiredReservePaise: failedStep ? 0 : requiredReservePaise,
    requiredReserveShares: failedStep ? 0 : requiredReserveShares,
  };
}
