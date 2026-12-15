import {
  Activity,
  Maximize2,
  Minimize2,
  Play,
  Presentation,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import React from 'react';
import { useTradeSimStore } from '../store/useTradeSimStore';
import { formatINR } from '../utils/format';

export const TopBar: React.FC<{ onPresent: () => void }> = ({ onPresent }) => {
  const guidedMode = useTradeSimStore((s) => s.guidedMode);
  const guidedPlaying = useTradeSimStore((s) => s.guidedPlaying);
  const investor = useTradeSimStore((s) => s.investor);
  const account = useTradeSimStore((s) => s.account);
  const holding = useTradeSimStore((s) => s.holding);
  const trades = useTradeSimStore((s) => s.trades);
  const orders = useTradeSimStore((s) => s.orders);
  const settlements = useTradeSimStore((s) => s.settlements);
  const isFullscreen = useTradeSimStore((s) => s.isFullscreen);

  const startGuidedDemo = useTradeSimStore((s) => s.startGuidedDemo);
  const resetSimulation = useTradeSimStore((s) => s.resetSimulation);
  const setFullscreen = useTradeSimStore((s) => s.setFullscreen);

  const currentStage = (() => {
    if (holding.settledQuantity > 0 || settlements.some((s) => s.status === 'SETTLED')) {
      return 'Settled & Portfolio Active';
    }
    if (settlements.some((s) => s.status === 'PENDING')) return 'T+1 Settlement Pending';
    if (trades.length > 0) return 'Order Executed';
    if (orders.length > 0) return 'Order Validated & Routed';
    if (account.availableCashPaise > 0) return 'Account Funded';
    if (investor.dematAccountStatus === 'ACTIVE') return 'KYC & Accounts Active';
    return 'Onboarding Pending';
  })();

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setFullscreen(true);
      } else {
        await document.exitFullscreen();
        setFullscreen(false);
      }
    } catch {
      setFullscreen(!isFullscreen);
    }
  };

  return (
    <header className="h-14 border-b border-slate-800/90 bg-[#080c14]/95 backdrop-blur px-4 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Branding */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
          <Activity className="w-4 h-4 text-cyan-400" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold tracking-tight text-slate-100 text-sm">
              TradeSim
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700/80 font-medium">
              EDUCATIONAL SIMULATOR
            </span>
          </div>
          <div className="text-[11px] text-slate-400 hidden sm:block">
            Equity Execution &amp; T+1 Settlement System
          </div>
        </div>
      </div>

      {/* Live Telemetry Pills */}
      <div className="hidden 2xl:flex items-center gap-2 text-xs">
        <div className="px-2.5 py-1 rounded-md bg-navy-900 border border-slate-800 flex items-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              guidedMode
                ? guidedPlaying
                  ? 'bg-cyan-400 animate-pulse'
                  : 'bg-amber-400'
                : 'bg-emerald-400'
            }`}
          />
          <span className="text-slate-400">Mode:</span>
          <span className="font-medium text-slate-200">
            {guidedMode ? (guidedPlaying ? 'Guided (Live)' : 'Guided (Paused)') : 'Manual'}
          </span>
        </div>

        <div className="px-2.5 py-1 rounded-md bg-navy-900 border border-slate-800 flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="text-slate-400">Market:</span>
          <span className="font-medium text-emerald-400">OPEN</span>
        </div>

        <div className="px-2.5 py-1 rounded-md bg-navy-900 border border-slate-800 flex items-center gap-1.5">
          <ShieldCheck
            className={`w-3.5 h-3.5 ${
              investor.kycStatus === 'VERIFIED'
                ? 'text-emerald-400'
                : investor.kycStatus === 'FAILED'
                  ? 'text-rose-400'
                  : 'text-amber-400'
            }`}
          />
          <span className="text-slate-400">KYC:</span>
          <span
            className={`font-medium ${
              investor.kycStatus === 'VERIFIED'
                ? 'text-emerald-400'
                : investor.kycStatus === 'FAILED'
                  ? 'text-rose-400'
                  : 'text-amber-400'
            }`}
          >
            {investor.kycStatus}
          </span>
        </div>

        <div className="px-2.5 py-1 rounded-md bg-navy-900 border border-slate-800 flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400">Cash:</span>
          <span className="font-mono font-semibold text-slate-100 tabular-nums">
            {formatINR(account.availableCashPaise)}
          </span>
        </div>

        <div className="px-2.5 py-1 rounded-md bg-navy-900 border border-slate-800 flex items-center gap-1.5">
          <span className="text-slate-400">Stage:</span>
          <span className="font-medium text-cyan-300">{currentStage}</span>
        </div>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2">
        <button type="button" onClick={onPresent} aria-label="Present case study"
          className="flex items-center gap-2 rounded-md bg-cyan-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-300">
          <Presentation size={16} /><span className="hidden sm:inline">Present case study</span>
        </button>
        <button
          type="button"
          onClick={startGuidedDemo}
          className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-1.5 transition-colors"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Guided Demo</span>
        </button>

        <button
          type="button"
          onClick={resetSimulation}
          title="Reset entire simulation to initial state"
          className="px-2.5 py-1.5 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset</span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title="Toggle Full-Screen Presentation Mode"
          className="p-1.5 rounded-md bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 transition-colors"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      </div>
    </header>
  );
};
