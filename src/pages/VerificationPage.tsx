import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react';
import React, { useState } from 'react';
import { AppliedLearningCard } from '../components/AppliedLearningCard';
import { HowItWorksPanel } from '../components/HowItWorksPanel';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { formatINR } from '../utils/format';

type StepKey = 'identity' | 'kyc' | 'bank' | 'trading' | 'demat';

export const VerificationPage: React.FC = () => {
  const investor = useTradeSimStore((s) => s.investor);
  const account = useTradeSimStore((s) => s.account);
  const verifyStep = useTradeSimStore((s) => s.verifyStep);
  const verifyAllSteps = useTradeSimStore((s) => s.verifyAllSteps);
  const setActiveSection = useTradeSimStore((s) => s.setActiveSection);

  const [processingKey, setProcessingKey] = useState<StepKey | null>(null);

  const handleStep = (key: StepKey, simulateFailure = false) => {
    setProcessingKey(key);
    window.setTimeout(() => {
      verifyStep(key, simulateFailure);
      setProcessingKey(null);
    }, 450);
  };

  const steps: {
    key: StepKey;
    title: string;
    subtitle: string;
    status: string;
    prereqMet: boolean;
  }[] = [
    {
      key: 'identity',
      title: '1. Identity Verification',
      subtitle: `Simulated identity check for ${investor.name} (no real Aadhaar/PAN collected)`,
      status: investor.identityStatus,
      prereqMet: true,
    },
    {
      key: 'kyc',
      title: '2. KYC Verification',
      subtitle: `Compliance & CKYC record validation (${investor.panMasked})`,
      status: investor.kycStatus,
      prereqMet: investor.identityStatus === 'VERIFIED',
    },
    {
      key: 'bank',
      title: '3. Bank Account Verification',
      subtitle: `Penny-drop bank mandate verification (${investor.bankMasked})`,
      status: investor.bankStatus,
      prereqMet: investor.kycStatus === 'VERIFIED',
    },
    {
      key: 'trading',
      title: '4. Trading Account Activation',
      subtitle: `Broker order-routing ledger activation (${investor.tradingAccountId})`,
      status: investor.tradingAccountStatus,
      prereqMet: investor.bankStatus === 'VERIFIED',
    },
    {
      key: 'demat',
      title: '5. Demat Account Activation',
      subtitle: `Depository custody account activation (${investor.dematId})`,
      status: investor.dematAccountStatus,
      prereqMet: investor.tradingAccountStatus === 'ACTIVE',
    },
  ];

  const allComplete =
    investor.kycStatus === 'VERIFIED' &&
    investor.bankStatus === 'VERIFIED' &&
    investor.tradingAccountStatus === 'ACTIVE' &&
    investor.dematAccountStatus === 'ACTIVE';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Investor Verification &amp; Onboarding</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Simulated regulatory onboarding required before funding or placing equity orders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={verifyAllSteps}
            disabled={allComplete}
            className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors"
          >
            Complete All Verifications
          </button>
          {allComplete && (
            <button
              type="button"
              onClick={() => setActiveSection('payments')}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 transition-colors"
            >
              <span>Proceed to UPI Deposit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Investor Account Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {[
          { label: 'Investor ID', value: investor.id, mono: true },
          { label: 'Investor Name', value: investor.name },
          {
            label: 'KYC Status',
            value: investor.kycStatus,
            color:
              investor.kycStatus === 'VERIFIED'
                ? 'text-emerald-400'
                : investor.kycStatus === 'FAILED'
                  ? 'text-rose-400'
                  : 'text-amber-400',
          },
          {
            label: 'Bank Account',
            value: investor.bankStatus === 'VERIFIED' ? 'Verified' : investor.bankStatus,
            color: investor.bankStatus === 'VERIFIED' ? 'text-emerald-400' : 'text-amber-400',
          },
          {
            label: 'Trading Account',
            value: investor.tradingAccountStatus,
            color:
              investor.tradingAccountStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-400',
          },
          {
            label: 'Demat Account',
            value: investor.dematAccountStatus,
            color:
              investor.dematAccountStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-400',
          },
          {
            label: 'Available Cash',
            value: formatINR(account.availableCashPaise),
            mono: true,
            color: 'text-cyan-300',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-slate-800 bg-navy-900/80 p-3"
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-500">{item.label}</div>
            <div
              className={`text-xs font-semibold mt-1 ${item.mono ? 'font-mono' : ''} ${
                item.color ?? 'text-slate-100'
              }`}
            >
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Warning Notice */}
      {!allComplete && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 flex items-center gap-2.5 text-xs text-amber-200">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            Trading is locked until Identity, KYC, Bank, Trading, and Demat verifications are
            completed. No real PAN or Aadhaar data is collected in this simulation.
          </span>
        </div>
      )}

      {/* 5-Stage Verification Pipeline */}
      <div className="space-y-2.5">
        {steps.map((step) => {
          const isProcessing = processingKey === step.key;
          const isDone = step.status === 'VERIFIED' || step.status === 'ACTIVE';
          const isFailed = step.status === 'FAILED';

          return (
            <motion.div
              key={step.key}
              layout
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                isDone
                  ? 'border-emerald-500/30 bg-emerald-950/15'
                  : isFailed
                    ? 'border-rose-500/40 bg-rose-950/20'
                    : 'border-slate-800 bg-navy-900/70'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {isProcessing ? (
                    <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
                  ) : isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : isFailed ? (
                    <XCircle className="w-5 h-5 text-rose-400" />
                  ) : (
                    <Clock className="w-5 h-5 text-amber-400" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-100">{step.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{step.subtitle}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                    isDone
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : isFailed
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {isProcessing ? 'PROCESSING' : step.status}
                </span>

                {!isDone && (
                  <>
                    <button
                      type="button"
                      disabled={!step.prereqMet || isProcessing}
                      onClick={() => handleStep(step.key, false)}
                      className="px-3 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-semibold text-xs transition-colors"
                    >
                      Verify
                    </button>
                    <button
                      type="button"
                      disabled={!step.prereqMet || isProcessing}
                      onClick={() => handleStep(step.key, true)}
                      className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-rose-500/20 disabled:opacity-40 text-slate-300 hover:text-rose-300 border border-slate-700 text-xs transition-colors"
                    >
                      Simulate Fail
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <HowItWorksPanel
        title="Regulatory Onboarding & Account Separation"
        steps={[
          'Identity & KYC checks establish customer identity and prevent anonymous/illicit market access.',
          'Bank verification links a verified funding source so deposits and withdrawals stay within the investor’s own bank.',
          'Trading Account (with the broker) tracks cash & orders, while Demat Account (with the depository) holds electronic shares.',
        ]}
      />

      <AppliedLearningCard
        course="FinTech Law and Policy — Duke University"
        concepts={[
          'Financial Regulation',
          'Simulated customer verification (KYC)',
          'Investor Protection',
          'Responsible Financial Innovation',
        ]}
        summary="Demonstrates how pre-market KYC gates protect investors and enforce regulatory compliance before any capital enters the order book. (Adapted from US FinTech Law principles to Indian market onboarding.)"
      />
    </div>
  );
};
