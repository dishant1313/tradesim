import { GraduationCap, Info } from 'lucide-react';
import React from 'react';
import { COURSE_LEARNINGS_MAP } from '../data/education';

export const CourseLearningsPage: React.FC = () => {
  return (
    <div className="space-y-5">
      <div className="border-b border-slate-800/80 pb-4">
        <h1 className="text-lg font-semibold text-white flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-cyan-400" />
          <span>Coursera Specializations — Applied Concept Mapping</span>
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Transparent mapping between the three Coursera programs and the implemented TradeSim
          modules, distinguishing directly demonstrated features from related and future-scope
          concepts.
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-[11px]">
        <span className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
          DIRECTLY DEMONSTRATED — Implemented &amp; interactive in TradeSim
        </span>
        <span className="px-2.5 py-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold">
          RELATED — Architecturally connected
        </span>
        <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700 font-semibold">
          FUTURE SCOPE — Not implemented (outside single equity use-case)
        </span>
      </div>

      {/* Program Sections */}
      <div className="space-y-5">
        {COURSE_LEARNINGS_MAP.map((prog) => (
          <div
            key={prog.specialization}
            className="rounded-xl border border-slate-800 bg-navy-900/70 p-4 space-y-4"
          >
            <div>
              <div className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                {prog.university}
              </div>
              <div className="text-base font-semibold text-white mt-0.5">
                {prog.specialization}
              </div>
            </div>

            {prog.disclaimer && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2 text-xs text-amber-200">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>{prog.disclaimer}</span>
              </div>
            )}

            <div className="space-y-3">
              {prog.subcourses.map((sub) => (
                <div
                  key={sub.name}
                  className="rounded-lg border border-slate-800/80 bg-navy-950/70 overflow-hidden"
                >
                  <div className="px-3.5 py-2 border-b border-slate-800/80 text-xs font-semibold text-slate-200">
                    {sub.name}
                  </div>
                  <div className="divide-y divide-slate-800/60">
                    {sub.items.map((item) => (
                      <div
                        key={item.concept}
                        className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-slate-100">{item.concept}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{item.note}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-mono text-slate-400">
                            {item.moduleLink}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border ${
                              item.status === 'DIRECTLY DEMONSTRATED'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : item.status === 'RELATED'
                                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                                  : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
