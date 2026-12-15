import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import React from 'react';
import { GUIDED_STAGES } from '../data/education';
import { useTradeSimStore } from '../store/useTradeSimStore';

export const GuidedDemoOverlay: React.FC = () => {
  const guidedMode = useTradeSimStore((s) => s.guidedMode);
  const guidedPlaying = useTradeSimStore((s) => s.guidedPlaying);
  const guidedStageIndex = useTradeSimStore((s) => s.guidedStageIndex);
  const guidedSpeed = useTradeSimStore((s) => s.guidedSpeed);

  const playGuided = useTradeSimStore((s) => s.playGuided);
  const pauseGuided = useTradeSimStore((s) => s.pauseGuided);
  const nextGuidedStage = useTradeSimStore((s) => s.nextGuidedStage);
  const prevGuidedStage = useTradeSimStore((s) => s.prevGuidedStage);
  const restartGuided = useTradeSimStore((s) => s.restartGuided);
  const setGuidedSpeed = useTradeSimStore((s) => s.setGuidedSpeed);
  const exitGuidedMode = useTradeSimStore((s) => s.exitGuidedMode);

  const setFullscreen = useTradeSimStore((s) => s.setFullscreen);
  const isFullscreen = useTradeSimStore((s) => s.isFullscreen);

  if (!guidedMode) return null;

  const stage = GUIDED_STAGES[guidedStageIndex];
  const progressPct = ((guidedStageIndex + 1) / GUIDED_STAGES.length) * 100;

  return (
    <div className="border-b border-cyan-500/30 bg-[#0b1322] px-4 py-3 shrink-0">
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Stage Explanation */}
        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold uppercase tracking-wider font-mono">
              Stage {guidedStageIndex + 1} / {GUIDED_STAGES.length}
            </span>
            <span className={`font-semibold text-white ${isFullscreen ? 'text-base' : 'text-sm'}`}>
              {stage.title}
            </span>
            <span className="text-xs text-slate-400">— {stage.subtitle}</span>
          </div>
          <p className={`text-slate-200 leading-relaxed ${isFullscreen ? 'text-sm' : 'text-xs'}`}>
            {stage.explanation}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-cyan-300/90 pt-0.5">
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span className="font-medium">{stage.courseraCourse}:</span>
            <span className="text-slate-300">{stage.courseraConcept}</span>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => setFullscreen(!isFullscreen)}
            className={`px-2.5 py-1.5 rounded border text-xs font-medium transition-colors ${
              isFullscreen
                ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
            }`}
          >
            {isFullscreen ? 'Exit Projection' : 'Classroom View'}
          </button>
          <button
            type="button"
            onClick={prevGuidedStage}
            disabled={guidedStageIndex === 0}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-700"
            title="Previous Stage"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {guidedPlaying ? (
            <button
              type="button"
              onClick={pauseGuided}
              className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
            >
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={playGuided}
              className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Resume</span>
            </button>
          )}

          <button
            type="button"
            onClick={nextGuidedStage}
            disabled={guidedStageIndex === GUIDED_STAGES.length - 1}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-700"
            title="Next Stage"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="flex items-center rounded bg-slate-900 border border-slate-700 p-0.5 text-[11px]">
            {([0.5, 1, 2] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setGuidedSpeed(spd)}
                className={`px-2 py-0.5 rounded font-mono transition-colors ${
                  guidedSpeed === spd
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={restartGuided}
            className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs flex items-center gap-1"
            title="Restart Guided Demo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={exitGuidedMode}
            className="p-1.5 rounded bg-slate-800/70 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700"
            title="Exit Guided Mode (switch to Manual)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="max-w-7xl mx-auto mt-2.5 h-1 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-cyan-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  );
};
