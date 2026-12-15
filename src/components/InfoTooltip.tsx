import { HelpCircle } from 'lucide-react';
import React, { useState } from 'react';
import { GLOSSARY } from '../data/education';

interface InfoTooltipProps {
  termKey: keyof typeof GLOSSARY;
  label?: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({ termKey, label }) => {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY[termKey];
  if (!entry) return null;

  return (
    <span
      className="relative inline-flex items-center gap-1 cursor-help"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {label && <span>{label}</span>}
      <HelpCircle className="w-3.5 h-3.5 text-slate-400 hover:text-cyan-400 transition-colors" />
      {open && (
        <span className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2.5 rounded-lg bg-slate-900 border border-slate-700 shadow-xl text-xs text-slate-200 leading-relaxed pointer-events-none">
          <span className="block font-semibold text-cyan-300 mb-0.5">{entry.term}</span>
          {entry.definition}
        </span>
      )}
    </span>
  );
};
