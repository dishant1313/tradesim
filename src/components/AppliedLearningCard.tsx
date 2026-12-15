import { BookOpen } from 'lucide-react';
import React from 'react';

interface AppliedLearningCardProps {
  course: string;
  concepts: string[];
  summary: string;
  skill?: string;
}

export const AppliedLearningCard: React.FC<AppliedLearningCardProps> = ({
  course,
  concepts,
  summary,
  skill,
}) => {
  const derivedSkill = skill ?? concepts[0] ?? 'Financial Systems Analysis';

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0a101b] px-4 py-3">
      <div className="flex items-start gap-3">
        <div className="p-1.5 rounded bg-cyan-500/10 text-cyan-400 shrink-0 mt-0.5">
          <BookOpen className="w-3.5 h-3.5" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 flex-1 text-xs">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">Course</div>
            <div className="font-medium text-cyan-300 mt-0.5">{course}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Financial Concept
            </div>
            <div className="text-slate-200 mt-0.5">{concepts.slice(0, 2).join(' · ')}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Practical Application
            </div>
            <div className="text-slate-400 mt-0.5 leading-snug">{summary}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Skill Demonstrated
            </div>
            <div className="text-emerald-300 font-medium mt-0.5">{derivedSkill}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
