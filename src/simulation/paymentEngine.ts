import { AccountLedger, Investor, Paise, Payment } from '../types/simulation';
import { formatINR } from '../utils/format';

export interface DepositResult {
  success: boolean;
  payment: Payment;
  updatedAccount: AccountLedger;
  message: string;
}

/**
 * Validates and processes a simulated UPI deposit into the investor's trading ledger.
 */
export function processUpiDeposit(params: {
  paymentId: string;
  amountPaise: Paise;
  upiHandle: string;
  investor: Investor;
  account: AccountLedger;
  existingPayments: Payment[];
  timestamp: string;
  forceFail?: boolean;
}): DepositResult {
  const {
    paymentId,
    amountPaise,
    upiHandle,
    investor,
    account,
    existingPayments,
    timestamp,
    forceFail = false,
  } = params;

  const duplicate = existingPayments.some(
    (p) => p.id === paymentId && p.status === 'CONFIRMED'
  );

  if (duplicate) {
    const rejected: Payment = {
      id: paymentId,
      amountPaise,
      status: 'REJECTED_DUPLICATE',
      previousBalancePaise: account.availableCashPaise,
      updatedBalancePaise: account.availableCashPaise,
      timestamp,
      upiHandle,
      failureReason: `Duplicate payment ID ${paymentId} detected. Idempotency guard prevented double credit.`,
    };
    return {
      success: false,
      payment: rejected,
      updatedAccount: account,
      message: rejected.failureReason!,
    };
  }

  if (investor.bankStatus !== 'VERIFIED') {
    const failed: Payment = {
      id: paymentId,
      amountPaise,
      status: 'FAILED',
      previousBalancePaise: account.availableCashPaise,
      updatedBalancePaise: account.availableCashPaise,
      timestamp,
      upiHandle,
      failureReason: 'Bank account is not verified. Complete bank verification first.',
    };
    return {
      success: false,
      payment: failed,
      updatedAccount: account,
      message: failed.failureReason!,
    };
  }

  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    const failed: Payment = {
      id: paymentId,
      amountPaise,
      status: 'FAILED',
      previousBalancePaise: account.availableCashPaise,
      updatedBalancePaise: account.availableCashPaise,
      timestamp,
      upiHandle,
      failureReason: 'Invalid deposit amount. Amount must be greater than ₹0.',
    };
    return {
      success: false,
      payment: failed,
      updatedAccount: account,
      message: failed.failureReason!,
    };
  }

  if (forceFail) {
    const failed: Payment = {
      id: paymentId,
      amountPaise,
      status: 'FAILED',
      previousBalancePaise: account.availableCashPaise,
      updatedBalancePaise: account.availableCashPaise,
      timestamp,
      upiHandle,
      failureReason: 'Simulated UPI network timeout / bank authorization declined.',
    };
    return {
      success: false,
      payment: failed,
      updatedAccount: account,
      message: failed.failureReason!,
    };
  }

  const updatedBalancePaise = account.availableCashPaise + amountPaise;
  const confirmed: Payment = {
    id: paymentId,
    amountPaise,
    status: 'CONFIRMED',
    previousBalancePaise: account.availableCashPaise,
    updatedBalancePaise,
    timestamp,
    upiHandle,
  };

  return {
    success: true,
    payment: confirmed,
    updatedAccount: {
      ...account,
      availableCashPaise: updatedBalancePaise,
    },
    message: `UPI deposit ${paymentId} of ${formatINR(amountPaise)} confirmed.`,
  };
}
