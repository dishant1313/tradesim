import { ChevronDown, ChevronUp, Cpu } from 'lucide-react';
import React, { useState } from 'react';

interface HowItWorksPanelProps {
  title: string;
  steps: string[];
  defaultOpen?: boolean;
}

export const HowItWorksPanel: React.FC<HowItWorksPanelProps> = ({
  title,
  steps,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-lg border border-slate-800 bg-navy-900/70">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs font-medium text-slate-300 hover:text-white transition-colors"
      >
        <span className="flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <span>How It Works: {title}</span>
        </span>
        {open ? (
          <ChevronUp className="w-4 h-4 text-slate-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-3 pt-1 border-t border-slate-800/80 space-y-1.5">
          {steps.map((step, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-400">
              <span className="font-mono text-cyan-400 shrink-0">{i + 1}.</span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
