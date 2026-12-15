import { create, createStore, type StateCreator } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  COMPANY_NAME,
  INITIAL_LTP_PAISE,
  INITIAL_PRICE_HISTORY,
  SYMBOL,
} from '../data/initialMarket';
import { GUIDED_STAGES } from '../data/education';
import { createAuditEvent } from '../simulation/auditEngine';
import { matchOrderAll } from '../simulation/matchingEngine';
import {
  cancelOrderInBook,
  computeBookMetrics,
  createInitialOrderBook,
} from '../simulation/orderBook';
import { processUpiDeposit } from '../simulation/paymentEngine';
import { validateOrderPlacement } from '../simulation/riskEngine';
import {
  advanceSettlementToT1,
  createPendingSettlement,
  selectSettlement,
} from '../simulation/settlementEngine';
import {
  AccountLedger,
  AuditEvent,
  Holding,
  Investor,
  NavSection,
  Order,
  OrderBook,
  OrderSide,
  OrderType,
  Paise,
  Payment,
  PricePoint,
  Settlement,
  Trade,
  ValidationResult,
} from '../types/simulation';
import { formatINR, formatPriceINR, nowTimestamp, rupeesToPaise } from '../utils/format';

export interface TradeSimState {
  // Navigation & UI
  activeSection: NavSection;
  isFullscreen: boolean;
  persistenceEnabled: boolean;

  // Guided Demo Mode
  guidedMode: boolean;
  guidedPlaying: boolean;
  guidedStageIndex: number;
  guidedSpeed: 0.5 | 1 | 2;

  // Core Financial Entities
  investor: Investor;
  account: AccountLedger;
  payments: Payment[];
  orderBook: OrderBook;
  orders: Order[];
  activeExecutionOrderId: string | null;
  trades: Trade[];
  settlements: Settlement[];
  holding: Holding;
  ltpPaise: Paise;
  volume: number;
  priceHistory: PricePoint[];
  auditLog: AuditEvent[];
  executionLogs: string[];
  lastValidation: ValidationResult | null;

  // Deterministic sequence counters
  nextOrderSeq: number;
  nextTradeSeq: number;
  nextAuditSeq: number;
  nextPaymentSeq: number;
  nextSettlementSeq: number;

  // Actions
  setActiveSection: (section: NavSection) => void;
  setFullscreen: (val: boolean) => void;
  setPersistenceEnabled: (val: boolean) => void;

  // Guided controls
  startGuidedDemo: () => void;
  exitGuidedMode: () => void;
  playGuided: () => void;
  pauseGuided: () => void;
  setGuidedSpeed: (speed: 0.5 | 1 | 2) => void;
  setGuidedStageIndex: (idx: number) => void;
  nextGuidedStage: () => void;
  prevGuidedStage: () => void;
  restartGuided: () => void;

  // Verification actions
  verifyStep: (
    step: 'identity' | 'kyc' | 'bank' | 'trading' | 'demat',
    simulateFailure?: boolean
  ) => void;
  verifyAllSteps: () => void;

  // Payment actions
  depositFunds: (params: {
    amountRupees: number;
    customPaymentId?: string;
    upiHandle?: string;
    forceFail?: boolean;
  }) => { success: boolean; message: string };

  // Order & Matching actions
  placeOrder: (params: {
    side: OrderSide;
    type: OrderType;
    quantity: number;
    limitPriceRupees: number;
    customOrderId?: string;
    autoMatch?: boolean;
  }) => { accepted: boolean; orderId?: string; message: string };

  executeNextMatch: (orderId?: string) => { matched: boolean; message: string };
  executeAllMatches: (orderId?: string, singleStep?: boolean) => { tradesCount: number; message: string };
  cancelOrder: (orderId: string) => { success: boolean; message: string };

  // Settlement actions
  advanceToT1: (settlementId?: string) => { success: boolean; message: string };

  // Risk lab
  runRiskLabTest: (scenario: string) => { rejected: boolean; reason: string };

  // Reset
  resetSimulation: () => void;
}

function createInitialInvestor(): Investor {
  return {
    id: 'INV001',
    name: 'Demo Investor',
    identityStatus: 'PENDING',
    kycStatus: 'PENDING',
    bankStatus: 'PENDING',
    tradingAccountStatus: 'INACTIVE',
    dematAccountStatus: 'INACTIVE',
    panMasked: 'ABCDE••••F',
    bankMasked: 'HDFC •••• 4821',
    dematId: 'IN302902-10482911',
    tradingAccountId: 'TRD-INV001',
  };
}

function createInitialAccount(): AccountLedger {
  return {
    availableCashPaise: 0,
    reservedCashPaise: 0,
    unsettledObligationPaise: 0,
  };
}

function createInitialHolding(): Holding {
  return {
    symbol: SYMBOL,
    companyName: COMPANY_NAME,
    settledQuantity: 0,
    pendingQuantity: 0,
    reservedQuantity: 0,
    avgBuyPricePaise: 0,
    costBasisPaise: 0,
    realizedPnlPaise: 0,
  };
}

function createBaseData() {
  const ts = '09:15:00';
  return {
    investor: createInitialInvestor(),
    account: createInitialAccount(),
    payments: [] as Payment[],
    orderBook: createInitialOrderBook(),
    orders: [] as Order[],
    activeExecutionOrderId: null as string | null,
    trades: [] as Trade[],
    settlements: [] as Settlement[],
    holding: createInitialHolding(),
    ltpPaise: INITIAL_LTP_PAISE,
    volume: 1190,
    priceHistory: INITIAL_PRICE_HISTORY.map((p) => ({ ...p })),
    auditLog: [
      createAuditEvent({
        sequence: 1,
        timestamp: ts,
        type: 'SYSTEM_RESET',
        description:
          'TradeSim initialized for INV001 (Demo Investor). Market ABC Technologies ready at LTP ₹100.10.',
        status: 'INFO',
      }),
    ],
    executionLogs: [] as string[],
    lastValidation: null as ValidationResult | null,
    nextOrderSeq: 1,
    nextTradeSeq: 1,
    nextAuditSeq: 2,
    nextPaymentSeq: 1,
    nextSettlementSeq: 1,
  };
}

const simulation: StateCreator<TradeSimState> = (set, get) => ({
  activeSection: 'overview',
  isFullscreen: false,
  persistenceEnabled: true,
  guidedMode: false,
  guidedPlaying: false,
  guidedStageIndex: 0,
  guidedSpeed: 1,
  ...createBaseData(),

  setActiveSection: (section) => set({ activeSection: section }),
  setFullscreen: (val) => set({ isFullscreen: val }),
  setPersistenceEnabled: (val) => set({ persistenceEnabled: val }),

  startGuidedDemo: () => {
    // Reset cleanly to run deterministic guided presentation from Stage 0
    const base = createBaseData();
    set({
      ...base,
      guidedMode: true,
      guidedPlaying: true,
      guidedStageIndex: 0,
      activeSection: GUIDED_STAGES[0].section,
    });
  },

  exitGuidedMode: () => set({ guidedMode: false, guidedPlaying: false }),
  playGuided: () => set({ guidedPlaying: true }),
  pauseGuided: () => set({ guidedPlaying: false }),
  setGuidedSpeed: (speed) => set({ guidedSpeed: speed }),
  setGuidedStageIndex: (idx) => {
    const clamped = Math.max(0, Math.min(GUIDED_STAGES.length - 1, idx));
    const base = createBaseData();
    set({
      ...base,
      guidedStageIndex: clamped,
      activeSection: GUIDED_STAGES[clamped].section,
    });
    const st = get();
    // Deterministically bring state up to the entry point of `clamped`
    if (clamped >= 2) st.verifyAllSteps();
    if (clamped >= 3) st.depositFunds({ amountRupees: 15000 });
    if (clamped >= 4) {
      st.placeOrder({
        side: 'BUY',
        type: 'LIMIT',
        quantity: 100,
        limitPriceRupees: 100.5,
        autoMatch: false,
      });
    }
    if (clamped >= 5) st.executeNextMatch();
    if (clamped >= 6) st.executeNextMatch();
    if (clamped >= 7) st.advanceToT1();
  },
  nextGuidedStage: () => {
    const { guidedStageIndex } = get();
    if (guidedStageIndex < GUIDED_STAGES.length - 1) {
      get().setGuidedStageIndex(guidedStageIndex + 1);
    } else {
      set({ guidedPlaying: false });
    }
  },
  prevGuidedStage: () => {
    const { guidedStageIndex } = get();
    if (guidedStageIndex > 0) {
      get().setGuidedStageIndex(guidedStageIndex - 1);
    }
  },
  restartGuided: () => {
    const base = createBaseData();
    set({
      ...base,
      guidedMode: true,
      guidedPlaying: true,
      guidedStageIndex: 0,
      activeSection: GUIDED_STAGES[0].section,
    });
  },

  verifyStep: (step, simulateFailure = false) => {
    const state = get();
    const ts = nowTimestamp();
    const nextInvestor = { ...state.investor };
    let eventType: AuditEvent['type'] = 'KYC_VERIFICATION';
    let desc = '';
    const status: AuditEvent['status'] = simulateFailure ? 'REJECTED' : 'SUCCESS';

    if (step === 'identity') {
      nextInvestor.identityStatus = simulateFailure ? 'FAILED' : 'VERIFIED';
      eventType = 'KYC_VERIFICATION';
      desc = simulateFailure
        ? 'Identity verification failed for INV001: document mismatch.'
        : 'Identity verification completed for INV001 (Demo Investor).';
    } else if (step === 'kyc') {
      nextInvestor.kycStatus = simulateFailure ? 'FAILED' : 'VERIFIED';
      eventType = 'KYC_VERIFICATION';
      desc = simulateFailure
        ? 'KYC verification failed: compliance review required.'
        : 'KYC status verified for INV001 under SEBI-inspired onboarding rules.';
    } else if (step === 'bank') {
      nextInvestor.bankStatus = simulateFailure ? 'FAILED' : 'VERIFIED';
      eventType = 'BANK_VERIFICATION';
      desc = simulateFailure
        ? 'Bank account verification failed: penny-drop check declined.'
        : `Bank account ${nextInvestor.bankMasked} verified for UPI funding.`;
    } else if (step === 'trading') {
      nextInvestor.tradingAccountStatus = simulateFailure ? 'FAILED' : 'ACTIVE';
      eventType = 'ACCOUNT_ACTIVATION';
      desc = simulateFailure
        ? 'Trading account activation failed.'
        : `Trading account ${nextInvestor.tradingAccountId} activated.`;
    } else if (step === 'demat') {
      nextInvestor.dematAccountStatus = simulateFailure ? 'FAILED' : 'ACTIVE';
      eventType = 'ACCOUNT_ACTIVATION';
      desc = simulateFailure
        ? 'Demat account activation failed.'
        : `Demat account ${nextInvestor.dematId} activated for electronic share custody.`;
    }

    const audit = createAuditEvent({
      sequence: state.nextAuditSeq,
      timestamp: ts,
      type: eventType,
      relatedId: state.investor.id,
      description: desc,
      status,
    });

    set({
      investor: nextInvestor,
      auditLog: [...state.auditLog, audit],
      nextAuditSeq: state.nextAuditSeq + 1,
    });
  },

  verifyAllSteps: () => {
    const state = get();
    if (
      state.investor.kycStatus === 'VERIFIED' &&
      state.investor.bankStatus === 'VERIFIED' &&
      state.investor.tradingAccountStatus === 'ACTIVE' &&
      state.investor.dematAccountStatus === 'ACTIVE'
    ) {
      return;
    }
    const ts = nowTimestamp();
    const nextInvestor: Investor = {
      ...state.investor,
      identityStatus: 'VERIFIED',
      kycStatus: 'VERIFIED',
      bankStatus: 'VERIFIED',
      tradingAccountStatus: 'ACTIVE',
      dematAccountStatus: 'ACTIVE',
    };

    const newEvents: AuditEvent[] = [
      createAuditEvent({
        sequence: state.nextAuditSeq,
        timestamp: ts,
        type: 'KYC_VERIFICATION',
        relatedId: state.investor.id,
        description: 'Identity & KYC verification completed for INV001 (Demo Investor).',
        status: 'SUCCESS',
      }),
      createAuditEvent({
        sequence: state.nextAuditSeq + 1,
        timestamp: ts,
        type: 'BANK_VERIFICATION',
        relatedId: state.investor.id,
        description: `Bank account ${nextInvestor.bankMasked} verified.`,
        status: 'SUCCESS',
      }),
      createAuditEvent({
        sequence: state.nextAuditSeq + 2,
        timestamp: ts,
        type: 'ACCOUNT_ACTIVATION',
        relatedId: state.investor.id,
        description: `Trading (${nextInvestor.tradingAccountId}) & Demat (${nextInvestor.dematId}) accounts activated.`,
        status: 'SUCCESS',
      }),
    ];

    set({
      investor: nextInvestor,
      auditLog: [...state.auditLog, ...newEvents],
      nextAuditSeq: state.nextAuditSeq + 3,
    });
  },

  depositFunds: ({ amountRupees, customPaymentId, upiHandle = 'demo.investor@upi', forceFail = false }) => {
    const state = get();
    const ts = nowTimestamp();
    const paymentId =
      customPaymentId ?? `UPI${String(state.nextPaymentSeq).padStart(4, '0')}`;
    const amountPaise = rupeesToPaise(amountRupees);

    const initAudit = createAuditEvent({
      sequence: state.nextAuditSeq,
      timestamp: ts,
      type: 'PAYMENT_INITIATED',
      relatedId: paymentId,
      description: `UPI payment ${paymentId} initiated for ${formatINR(amountPaise)} via ${upiHandle}.`,
      status: 'INFO',
    });

    const result = processUpiDeposit({
      paymentId,
      amountPaise,
      upiHandle,
      investor: state.investor,
      account: state.account,
      existingPayments: state.payments,
      timestamp: ts,
      forceFail,
    });

    const outcomeAudit = createAuditEvent({
      sequence: state.nextAuditSeq + 1,
      timestamp: ts,
      type: result.success ? 'PAYMENT_CONFIRMED' : 'PAYMENT_REJECTED',
      relatedId: paymentId,
      description: result.message,
      status: result.success ? 'SUCCESS' : 'REJECTED',
    });

    set({
      account: result.updatedAccount,
      payments: [...state.payments, result.payment],
      auditLog: [...state.auditLog, initAudit, outcomeAudit],
      nextPaymentSeq: customPaymentId ? state.nextPaymentSeq : state.nextPaymentSeq + 1,
      nextAuditSeq: state.nextAuditSeq + 2,
    });

    return { success: result.success, message: result.message };
  },

  placeOrder: ({
    side,
    type,
    quantity,
    limitPriceRupees,
    customOrderId,
    autoMatch = false,
  }) => {
    const state = get();
    const ts = nowTimestamp();
    const orderId =
      customOrderId ?? `ORD${String(state.nextOrderSeq).padStart(3, '0')}`;
    const pricePaise = type === 'MARKET' ? 0 : rupeesToPaise(limitPriceRupees);

    const validation = validateOrderPlacement({
      orderId,
      investor: state.investor,
      account: state.account,
      holding: state.holding,
      book: state.orderBook,
      existingOrderIds: [...state.orders, ...state.orderBook.bids, ...state.orderBook.asks].map(o => o.id),
      side,
      type,
      quantity,
      pricePaise,
    });

    if (!validation.valid) {
      const rejectAudit = createAuditEvent({
        sequence: state.nextAuditSeq,
        timestamp: ts,
        type: 'RISK_REJECTED',
        relatedId: orderId,
        description: validation.rejectionReason ?? `Order ${orderId} rejected by Broker RMS.`,
        status: 'REJECTED',
      });
      set({
        lastValidation: validation,
        auditLog: [...state.auditLog, rejectAudit],
        nextAuditSeq: state.nextAuditSeq + 1,
      });
      return {
        accepted: false,
        message: validation.rejectionReason ?? 'Order rejected.',
      };
    }

    // Reserve funds (for BUY) or shares (for SELL)
    const nextAccount: AccountLedger = {
      ...state.account,
      availableCashPaise: state.account.availableCashPaise - validation.requiredReservePaise,
      reservedCashPaise: state.account.reservedCashPaise + validation.requiredReservePaise,
    };

    const nextHolding: Holding = {
      ...state.holding,
      reservedQuantity: state.holding.reservedQuantity + validation.requiredReserveShares,
    };

    const newOrder: Order = {
      id: orderId,
      investorId: state.investor.id,
      symbol: SYMBOL,
      side,
      type,
      pricePaise,
      quantity,
      remainingQuantity: quantity,
      filledQuantity: 0,
      reservedPaise: validation.requiredReservePaise,
      reservedShares: validation.requiredReserveShares,
      status: 'PENDING',
      sequence: 100 + state.nextOrderSeq,
      timestamp: ts,
    };

    const newAuditEvents: AuditEvent[] = [
      createAuditEvent({
        sequence: state.nextAuditSeq,
        timestamp: ts,
        type: 'ORDER_SUBMITTED',
        relatedId: orderId,
        description: `Order ${orderId} (${type} ${side} ${quantity} ${SYMBOL}${type === 'LIMIT' ? ` @ ${formatPriceINR(pricePaise)}` : ''}) validated by Broker RMS.`,
        status: 'INFO',
      }),
    ];

    if (validation.requiredReservePaise > 0) {
      newAuditEvents.push(
        createAuditEvent({
          sequence: state.nextAuditSeq + 1,
          timestamp: ts,
          type: 'FUNDS_RESERVED',
          relatedId: orderId,
          description: `${formatINR(validation.requiredReservePaise)} reserved for ${orderId}. Available Cash: ${formatINR(nextAccount.availableCashPaise)}.`,
          status: 'INFO',
        })
      );
    }

    const initLogs = [
      `Order ${orderId} validated.`,
      validation.requiredReservePaise > 0
        ? `${formatINR(validation.requiredReservePaise)} reserved.`
        : `${validation.requiredReserveShares} shares reserved for delivery sale.`,
    ];

    set({
      account: nextAccount,
      holding: nextHolding,
      orders: [...state.orders, newOrder],
      activeExecutionOrderId: orderId,
      lastValidation: validation,
      auditLog: [...state.auditLog, ...newAuditEvents],
      executionLogs: [...state.executionLogs, ...initLogs],
      nextOrderSeq: customOrderId ? state.nextOrderSeq : state.nextOrderSeq + 1,
      nextAuditSeq: state.nextAuditSeq + newAuditEvents.length,
    });

    if (autoMatch) {
      get().executeAllMatches(orderId);
    }

    return {
      accepted: true,
      orderId,
      message: `Order ${orderId} validated and routed to exchange.`,
    };
  },

  executeNextMatch: (orderId) => {
    const result = get().executeAllMatches(orderId, true);
    return { matched: result.tradesCount > 0, message: result.message };
  },

  executeAllMatches: (orderId, singleStep = false) => {
    const state = get();
    const targetId = orderId ?? state.activeExecutionOrderId;
    const order = state.orders.find((o) => o.id === targetId);
    if (!order || order.remainingQuantity <= 0 || order.status === 'CANCELLED') {
      return { tradesCount: 0, message: 'No active executable order found.' };
    }

    const ts = nowTimestamp();
    const result = matchOrderAll({
      incomingOrder: order,
      book: state.orderBook,
      startingTradeSequence: state.nextTradeSeq,
      singleStep,
      timestamp: ts,
    });

    const nextAccount = { ...state.account };
    const nextHolding = { ...state.holding };
    const totalTradeValue = result.trades.reduce((s, t) => s + t.totalValuePaise, 0);
    const totalTradeQty = result.trades.reduce((s, t) => s + t.quantity, 0);

    if (order.side === 'BUY') {
      nextAccount.reservedCashPaise = Math.max(
        0,
        nextAccount.reservedCashPaise - (totalTradeValue + result.totalReleasedPaise)
      );
      nextAccount.availableCashPaise += result.totalReleasedPaise;
      nextAccount.unsettledObligationPaise += totalTradeValue;
      nextHolding.pendingQuantity += totalTradeQty;
    } else if (order.type === 'MARKET' && result.finalIncomingOrder.remainingQuantity === 0 && order.remainingQuantity > totalTradeQty) {
      const unfilled = order.remainingQuantity - totalTradeQty;
      nextHolding.reservedQuantity = Math.max(0, nextHolding.reservedQuantity - unfilled);
    }

    let nextSettlements = [...state.settlements];
    let nextSettlementSeq = state.nextSettlementSeq;

    if (result.trades.length > 0) {
      const existingPending = nextSettlements.find(
        (s) => s.status === 'PENDING' && s.side === order.side && s.symbol === order.symbol
      );
      if (existingPending) {
        nextSettlements = nextSettlements.map((s) =>
          s.id === existingPending.id
            ? {
                ...s,
                tradeIds: [...s.tradeIds, ...result.trades.map((t) => t.id)],
                quantity: s.quantity + totalTradeQty,
                committedFundsPaise: s.committedFundsPaise + totalTradeValue,
              }
            : s
        );
      } else {
        const created = createPendingSettlement({
          settlementId: `STL${String(nextSettlementSeq).padStart(3, '0')}`,
          trades: result.trades,
          symbol: order.symbol,
          side: order.side,
          timestamp: ts,
        });
        if (created) {
          nextSettlements.push(created);
          nextSettlementSeq += 1;
        }
      }
    }

    const newAudits: AuditEvent[] = [];
    let auditSeq = state.nextAuditSeq;
    for (const t of result.trades) {
      newAudits.push(
        createAuditEvent({
          sequence: auditSeq++,
          timestamp: ts,
          type: 'TRADE_EXECUTED',
          relatedId: t.id,
          description: `Trade ${t.id}: ${t.quantity} ${t.symbol} @ ${formatPriceINR(t.pricePaise)} (${formatINR(t.totalValuePaise)}).`,
          status: 'SUCCESS',
        })
      );
    }
    if (result.totalReleasedPaise > 0) {
      newAudits.push(
        createAuditEvent({
          sequence: auditSeq++,
          timestamp: ts,
          type: 'FUNDS_RELEASED',
          relatedId: order.id,
          description: `Released ${formatINR(result.totalReleasedPaise)} unused reserve back to Available Cash.`,
          status: 'INFO',
        })
      );
    }

    const lastTrade = result.trades[result.trades.length - 1];
    const nextLtp = lastTrade ? lastTrade.pricePaise : state.ltpPaise;
    const nextHistory = lastTrade
      ? [
          ...state.priceHistory,
          {
            time: ts.slice(0, 5),
            price: lastTrade.pricePaise / 100,
            open: state.ltpPaise / 100,
            high: Math.max(state.ltpPaise, lastTrade.pricePaise) / 100,
            low: Math.min(state.ltpPaise, lastTrade.pricePaise) / 100,
            close: lastTrade.pricePaise / 100,
            volume: totalTradeQty,
          },
        ]
      : state.priceHistory;

    set({
      orderBook: result.updatedBook,
      orders: state.orders.map((o) =>
        o.id === order.id ? result.finalIncomingOrder : o
      ),
      trades: [...state.trades, ...result.trades],
      settlements: nextSettlements,
      account: nextAccount,
      holding: nextHolding,
      ltpPaise: nextLtp,
      volume: state.volume + totalTradeQty,
      priceHistory: nextHistory,
      executionLogs: [...state.executionLogs, ...result.logs],
      auditLog: [...state.auditLog, ...newAudits],
      nextTradeSeq: state.nextTradeSeq + result.trades.length,
      nextSettlementSeq,
      nextAuditSeq: auditSeq,
    });

    return {
      tradesCount: result.trades.length,
      message:
        result.trades.length > 0
          ? `Executed ${result.trades.length} trade(s) for ${totalTradeQty} shares.`
          : result.logs[0] ?? 'No matches executed.',
    };
  },

  cancelOrder: (orderId) => {
    const state = get();
    const target = state.orders.find((o) => o.id === orderId);
    if (!target || target.remainingQuantity <= 0 || target.status === 'FILLED' || target.status === 'CANCELLED') {
      return { success: false, message: `Order ${orderId} cannot be cancelled.` };
    }

    const ts = nowTimestamp();
    const { book: nextBook } = cancelOrderInBook(state.orderBook, orderId);
    const releasedPaise = target.side === 'BUY' ? target.reservedPaise : 0;
    const releasedShares = target.side === 'SELL' ? target.remainingQuantity : 0;

    const nextAccount: AccountLedger = {
      ...state.account,
      reservedCashPaise: Math.max(0, state.account.reservedCashPaise - releasedPaise),
      availableCashPaise: state.account.availableCashPaise + releasedPaise,
    };

    const nextHolding: Holding = {
      ...state.holding,
      reservedQuantity: Math.max(0, state.holding.reservedQuantity - releasedShares),
    };

    const cancelledOrder: Order = {
      ...target,
      status: 'CANCELLED',
      reservedPaise: 0,
      reservedShares: 0,
    };

    const newAudits: AuditEvent[] = [
      createAuditEvent({
        sequence: state.nextAuditSeq,
        timestamp: ts,
        type: 'ORDER_CANCELLED',
        relatedId: orderId,
        description: `Order ${orderId} cancelled. Remaining ${target.remainingQuantity} shares removed from order book.`,
        status: 'WARNING',
      }),
    ];

    if (releasedPaise > 0) {
      newAudits.push(
        createAuditEvent({
          sequence: state.nextAuditSeq + 1,
          timestamp: ts,
          type: 'FUNDS_RELEASED',
          relatedId: orderId,
          description: `Unused reserved funds ${formatINR(releasedPaise)} released to Available Cash.`,
          status: 'INFO',
        })
      );
    }

    set({
      orderBook: nextBook,
      orders: state.orders.map((o) => (o.id === orderId ? cancelledOrder : o)),
      account: nextAccount,
      holding: nextHolding,
      auditLog: [...state.auditLog, ...newAudits],
      nextAuditSeq: state.nextAuditSeq + newAudits.length,
    });

    return {
      success: true,
      message: `Order ${orderId} cancelled${releasedPaise > 0 ? ` and ${formatINR(releasedPaise)} released` : ''}.`,
    };
  },

  advanceToT1: (settlementId) => {
    const state = get();
    const target = settlementId
      ? state.settlements.find((s) => s.id === settlementId)
      : selectSettlement(state.settlements);

    if (!target) {
      return { success: false, message: 'No pending settlement obligations found.' };
    }

    const ts = nowTimestamp();
    const res = advanceSettlementToT1({
      settlement: target,
      account: state.account,
      holding: state.holding,
      timestamp: ts,
    });

    const newAudits: AuditEvent[] = [
      createAuditEvent({
        sequence: state.nextAuditSeq,
        timestamp: ts,
        type: res.success ? 'SETTLEMENT_COMPLETED' : 'RISK_REJECTED',
        relatedId: target.id,
        description: res.message,
        status: res.success ? 'SUCCESS' : 'REJECTED',
      }),
    ];

    if (res.success) {
      newAudits.push(
        createAuditEvent({
          sequence: state.nextAuditSeq + 1,
          timestamp: ts,
          type: 'PORTFOLIO_UPDATED',
          relatedId: target.symbol,
          description: `Portfolio updated: ${res.updatedHolding.settledQuantity} settled ${target.symbol} shares @ avg ${formatPriceINR(res.updatedHolding.avgBuyPricePaise)}.`,
          status: 'SUCCESS',
        })
      );
    }

    set({
      settlements: state.settlements.map((s) =>
        s.id === target.id ? res.settlement : s
      ),
      account: res.updatedAccount,
      holding: res.updatedHolding,
      auditLog: [...state.auditLog, ...newAudits],
      nextAuditSeq: state.nextAuditSeq + newAudits.length,
    });

    return { success: res.success, message: res.message };
  },

  runRiskLabTest: (scenario) => {
    const state = get();
    const ts = nowTimestamp();
    let reason = 'Unknown Risk Lab scenario.';
    let rejected = false;

    if (scenario === 'NO_KYC') {
      const res = validateOrderPlacement({
        orderId: 'RISK_KYC',
        investor: { ...state.investor, kycStatus: 'PENDING' },
        account: state.account,
        holding: state.holding,
        book: state.orderBook,
        existingOrderIds: [],
        side: 'BUY',
        type: 'LIMIT',
        quantity: 10,
        pricePaise: rupeesToPaise(100),
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'INSUFFICIENT_FUNDS') {
      const testAccount = {
        ...state.account,
        availableCashPaise: rupeesToPaise(4962),
      };
      const res = validateOrderPlacement({
        orderId: 'RISK_FUNDS',
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: testAccount,
        holding: state.holding,
        book: state.orderBook,
        existingOrderIds: [],
        side: 'BUY',
        type: 'LIMIT',
        quantity: 100,
        pricePaise: rupeesToPaise(100),
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'INSUFFICIENT_HOLDINGS') {
      const testHolding = {
        ...state.holding,
        settledQuantity: 100,
        reservedQuantity: 0,
      };
      const res = validateOrderPlacement({
        orderId: 'RISK_HOLD',
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: state.account,
        holding: testHolding,
        book: state.orderBook,
        existingOrderIds: [],
        side: 'SELL',
        type: 'LIMIT',
        quantity: 150,
        pricePaise: rupeesToPaise(100),
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'INVALID_QTY') {
      const res = validateOrderPlacement({
        orderId: 'RISK_QTY',
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: state.account,
        holding: state.holding,
        book: state.orderBook,
        existingOrderIds: [],
        side: 'BUY',
        type: 'LIMIT',
        quantity: -25,
        pricePaise: rupeesToPaise(100),
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'INVALID_PRICE') {
      const res = validateOrderPlacement({
        orderId: 'RISK_PRICE',
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: state.account,
        holding: state.holding,
        book: state.orderBook,
        existingOrderIds: [],
        side: 'BUY',
        type: 'LIMIT',
        quantity: 10,
        pricePaise: 0,
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'DUPLICATE_UPI') {
      const dupId = state.payments.find((p) => p.status === 'CONFIRMED')?.id ?? 'UPI0001';
      const res = processUpiDeposit({
        paymentId: dupId,
        amountPaise: rupeesToPaise(15000),
        upiHandle: 'demo.investor@upi',
        investor: { ...state.investor, bankStatus: 'VERIFIED' },
        account: state.account,
        existingPayments:
          state.payments.some(p => p.status === 'CONFIRMED')
            ? state.payments
            : [
                {
                  id: dupId,
                  amountPaise: rupeesToPaise(15000),
                  status: 'CONFIRMED',
                  previousBalancePaise: 0,
                  updatedBalancePaise: rupeesToPaise(15000),
                  timestamp: ts,
                  upiHandle: 'demo.investor@upi',
                },
              ],
        timestamp: ts,
      });
      rejected = !res.success;
      reason = res.message;
    } else if (scenario === 'DUPLICATE_ORDER') {
      const dupOrderId = state.orders[0]?.id ?? 'ORD001';
      const res = validateOrderPlacement({
        orderId: dupOrderId,
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: { ...state.account, availableCashPaise: rupeesToPaise(50000) },
        holding: state.holding,
        book: state.orderBook,
        existingOrderIds: [dupOrderId],
        side: 'BUY',
        type: 'LIMIT',
        quantity: 10,
        pricePaise: rupeesToPaise(100),
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'DUPLICATE_SETTLEMENT') {
      const res = advanceSettlementToT1({
        settlement: {
          id: 'STL001',
          tradeIds: ['TRD001'],
          symbol: SYMBOL,
          side: 'BUY',
          quantity: 100,
          committedFundsPaise: rupeesToPaise(10038),
          status: 'SETTLED',
          tradeDateLabel: 'T',
          settlementDateLabel: 'T+1',
          createdAt: ts,
          settledAt: ts,
        },
        account: state.account,
        holding: state.holding,
        timestamp: ts,
      });
      rejected = !res.success;
      reason = res.message;
    } else if (scenario === 'SELF_TRADE') {
      const ownSellBook: OrderBook = {
        bids: state.orderBook.bids,
        asks: [
          {
            id: 'SELF_ASK',
            investorId: state.investor.id,
            symbol: SYMBOL,
            side: 'SELL',
            type: 'LIMIT',
            pricePaise: rupeesToPaise(100),
            quantity: 50,
            remainingQuantity: 50,
            filledQuantity: 0,
            reservedPaise: 0,
            reservedShares: 50,
            status: 'OPEN',
            sequence: 999,
            timestamp: ts,
          },
        ],
      };
      const res = validateOrderPlacement({
        orderId: 'RISK_SELF',
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: { ...state.account, availableCashPaise: rupeesToPaise(50000) },
        holding: state.holding,
        book: ownSellBook,
        existingOrderIds: [],
        side: 'BUY',
        type: 'LIMIT',
        quantity: 10,
        pricePaise: rupeesToPaise(100.5),
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    } else if (scenario === 'INSUFFICIENT_LIQUIDITY') {
      const res = validateOrderPlacement({
        orderId: 'RISK_LIQ',
        investor: {
          ...state.investor,
          kycStatus: 'VERIFIED',
          tradingAccountStatus: 'ACTIVE',
          dematAccountStatus: 'ACTIVE',
        },
        account: { ...state.account, availableCashPaise: rupeesToPaise(50000) },
        holding: state.holding,
        book: { bids: state.orderBook.bids, asks: [] },
        existingOrderIds: [],
        side: 'BUY',
        type: 'MARKET',
        quantity: 50,
        pricePaise: 0,
      });
      rejected = !res.valid;
      reason = res.rejectionReason ?? 'Validation passed unexpectedly. No order submitted.';
    }

    const audit = createAuditEvent({
      sequence: state.nextAuditSeq,
      timestamp: ts,
      type: rejected ? 'RISK_REJECTED' : 'RISK_TEST_WARNING',
      relatedId: scenario,
      description: `[Risk Lab Test] ${reason}`,
      status: rejected ? 'REJECTED' : 'WARNING',
    });

    set({
      auditLog: [...state.auditLog, audit],
      nextAuditSeq: state.nextAuditSeq + 1,
    });

    return { rejected, reason };
  },

  resetSimulation: () => {
    const base = createBaseData();
    set({
      ...base,
      guidedMode: false,
      guidedPlaying: false,
      guidedStageIndex: 0,
      activeSection: 'overview',
    });
  },
});

// A classroom run must never overwrite a student's saved manual session.
export function createClassroomRun() {
  const store = createStore<TradeSimState>()(simulation);
  const snapshots = [store.getState()];
  const actions = store.getState();
  actions.verifyAllSteps();
  snapshots.push(store.getState());
  actions.depositFunds({ amountRupees: 15000 });
  snapshots.push(store.getState());
  actions.placeOrder({ side: 'BUY', type: 'LIMIT', quantity: 100, limitPriceRupees: 100.5 });
  snapshots.push(store.getState());
  actions.executeNextMatch();
  snapshots.push(store.getState());
  actions.executeNextMatch();
  snapshots.push(store.getState());
  actions.advanceToT1();
  snapshots.push(store.getState());
  return snapshots;
}

export const useTradeSimStore = create<TradeSimState>()(
  persist(
    simulation,
    {
      name: 'tradesim-state-v1',
      partialize: (state) =>
        state.persistenceEnabled
          ? {
              activeSection: state.activeSection,
              investor: state.investor,
              account: state.account,
              payments: state.payments,
              orderBook: state.orderBook,
              orders: state.orders,
              activeExecutionOrderId: state.activeExecutionOrderId,
              trades: state.trades,
              settlements: state.settlements,
              holding: state.holding,
              ltpPaise: state.ltpPaise,
              volume: state.volume,
              priceHistory: state.priceHistory,
              auditLog: state.auditLog,
              executionLogs: state.executionLogs,
              nextOrderSeq: state.nextOrderSeq,
              nextTradeSeq: state.nextTradeSeq,
              nextAuditSeq: state.nextAuditSeq,
              nextPaymentSeq: state.nextPaymentSeq,
              nextSettlementSeq: state.nextSettlementSeq,
            }
          : {},
    }
  )
);

export function selectMarketMetrics(state: TradeSimState) {
  return computeBookMetrics(state.orderBook, state.ltpPaise, state.volume);
}
