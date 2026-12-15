export type Paise = number;

export type NavSection =
  | 'overview'
  | 'verification'
  | 'payments'
  | 'market'
  | 'execution'
  | 'settlement'
  | 'portfolio'
  | 'audit'
  | 'learnings';

export type VerificationStepState = 'PENDING' | 'PROCESSING' | 'VERIFIED' | 'FAILED';

export interface Investor {
  id: string;
  name: string;
  identityStatus: VerificationStepState;
  kycStatus: VerificationStepState;
  bankStatus: VerificationStepState;
  tradingAccountStatus: 'INACTIVE' | 'PROCESSING' | 'ACTIVE' | 'FAILED';
  dematAccountStatus: 'INACTIVE' | 'PROCESSING' | 'ACTIVE' | 'FAILED';
  panMasked: string;
  bankMasked: string;
  dematId: string;
  tradingAccountId: string;
}

export interface AccountLedger {
  availableCashPaise: Paise;
  reservedCashPaise: Paise;
  unsettledObligationPaise: Paise;
}

export type PaymentStatus =
  | 'INITIATED'
  | 'VERIFYING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'REJECTED_DUPLICATE';

export interface Payment {
  id: string;
  amountPaise: Paise;
  status: PaymentStatus;
  previousBalancePaise: Paise;
  updatedBalancePaise: Paise;
  timestamp: string;
  upiHandle: string;
  failureReason?: string;
}

export type OrderSide = 'BUY' | 'SELL';
export type OrderType = 'LIMIT' | 'MARKET';
export type OrderStatus =
  | 'PENDING'
  | 'OPEN'
  | 'PARTIALLY_FILLED'
  | 'FILLED'
  | 'CANCELLED'
  | 'REJECTED';

export interface Order {
  id: string;
  investorId: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  pricePaise: Paise;
  quantity: number;
  remainingQuantity: number;
  filledQuantity: number;
  reservedPaise: Paise;
  reservedShares: number;
  status: OrderStatus;
  sequence: number;
  timestamp: string;
  isRestingLiquidity?: boolean;
  rejectionReason?: string;
}

export interface OrderBook {
  bids: Order[];
  asks: Order[];
}

export interface Trade {
  id: string;
  buyOrderId: string;
  sellOrderId: string;
  buyerId: string;
  sellerId: string;
  symbol: string;
  pricePaise: Paise;
  quantity: number;
  totalValuePaise: Paise;
  timestamp: string;
  sequence: number;
  settlementId?: string;
}

export type SettlementStatus = 'PENDING' | 'CLEARING' | 'SETTLED';

export interface Settlement {
  id: string;
  tradeIds: string[];
  symbol: string;
  side: OrderSide;
  quantity: number;
  committedFundsPaise: Paise;
  status: SettlementStatus;
  tradeDateLabel: string;
  settlementDateLabel: string;
  createdAt: string;
  settledAt?: string;
}

export interface Holding {
  symbol: string;
  companyName: string;
  settledQuantity: number;
  pendingQuantity: number;
  reservedQuantity: number;
  avgBuyPricePaise: Paise;
  costBasisPaise: Paise;
  realizedPnlPaise: Paise;
}

export interface PricePoint {
  time: string;
  price: number; // in Rupees for chart display
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketMetrics {
  symbol: string;
  companyName: string;
  ltpPaise: Paise;
  initialBestAskPaise: Paise;
  initialBestBidPaise: Paise;
  initialLtpPaise: Paise;
  initialSpreadPaise: Paise;
  initialSellDepth: number;
  initialBuyDepth: number;
  bestBidPaise: Paise | null;
  bestAskPaise: Paise | null;
  spreadPaise: Paise | null;
  buyDepth: number;
  sellDepth: number;
  volume: number;
}

export type AuditEventType =
  | 'KYC_VERIFICATION'
  | 'BANK_VERIFICATION'
  | 'ACCOUNT_ACTIVATION'
  | 'PAYMENT_INITIATED'
  | 'PAYMENT_CONFIRMED'
  | 'PAYMENT_REJECTED'
  | 'ORDER_SUBMITTED'
  | 'FUNDS_RESERVED'
  | 'TRADE_EXECUTED'
  | 'ORDER_CANCELLED'
  | 'FUNDS_RELEASED'
  | 'SETTLEMENT_COMPLETED'
  | 'PORTFOLIO_UPDATED'
  | 'RISK_REJECTED'
  | 'RISK_TEST_WARNING'
  | 'SYSTEM_RESET';

export interface AuditEvent {
  id: string;
  sequence: number;
  timestamp: string;
  type: AuditEventType;
  relatedId?: string;
  description: string;
  status: 'INFO' | 'SUCCESS' | 'WARNING' | 'REJECTED';
}

export type MarketScenarioId =
  | 'BASE'
  | 'BULLISH'
  | 'BEARISH'
  | 'HIGH_LIQUIDITY'
  | 'LOW_LIQUIDITY'
  | 'CUSTOM';

export interface RiskCheckStep {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ValidationResult {
  valid: boolean;
  steps: RiskCheckStep[];
  rejectionReason?: string;
}

export interface ExecutionAnalyticsSummary {
  totalQuantity: number;
  totalExecutionCostPaise: Paise;
  weightedAvgPricePaise: Paise;
  reservedFundsPaise: Paise;
  releasedFundsPaise: Paise;
  slippagePerSharePaise: Paise;
  totalSlippageCostPaise: Paise;
}
