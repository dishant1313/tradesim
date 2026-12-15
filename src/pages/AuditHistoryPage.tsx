import { Download, FileText, Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { exportAuditCsv } from '../simulation/auditEngine';
import { useTradeSimStore } from '../store/useTradeSimStore';

export const AuditHistoryPage: React.FC = () => {
  const auditLog = useTradeSimStore((s) => s.auditLog);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...auditLog]
      .reverse()
      .filter((ev) => {
        if (statusFilter !== 'ALL' && ev.status !== statusFilter) return false;
        if (!q) return true;
        return (
          ev.id.toLowerCase().includes(q) ||
          ev.type.toLowerCase().includes(q) ||
          ev.description.toLowerCase().includes(q) ||
          (ev.relatedId ?? '').toLowerCase().includes(q)
        );
      });
  }, [auditLog, search, statusFilter]);

  const handleExportCsv = () => {
    const csv = exportAuditCsv(auditLog);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tradesim-audit-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Audit History &amp; Event Ledger</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Local simulation log of each verification, payment, order, trade,
            settlement, and risk rejection.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 self-start"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export Audit Report (CSV)</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by Event ID, Order/Payment ID, type, or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-lg bg-navy-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg bg-navy-900 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
        >
          <option value="ALL">All Statuses ({auditLog.length})</option>
          <option value="SUCCESS">SUCCESS</option>
          <option value="INFO">INFO</option>
          <option value="WARNING">WARNING</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      </div>

      {/* Audit Table */}
      <div className="rounded-xl border border-slate-800 bg-navy-900/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-navy-950/90 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="px-4 py-2.5">Event ID</th>
                <th className="px-4 py-2.5">Time</th>
                <th className="px-4 py-2.5">Event Type</th>
                <th className="px-4 py-2.5">Related ID</th>
                <th className="px-4 py-2.5">Description</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    <FileText className="w-5 h-5 mx-auto mb-1 opacity-50" />
                    No matching audit events found.
                  </td>
                </tr>
              ) : (
                filtered.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 font-mono text-cyan-300 whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-400 whitespace-nowrap">
                      {ev.timestamp}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-200 whitespace-nowrap">
                      {ev.type}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-300 whitespace-nowrap">
                      {ev.relatedId ?? '—'}
                    </td>
                    <td className="px-4 py-2.5 text-slate-300">{ev.description}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                          ev.status === 'SUCCESS'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : ev.status === 'REJECTED'
                              ? 'bg-rose-500/15 text-rose-300'
                              : ev.status === 'WARNING'
                                ? 'bg-amber-500/15 text-amber-300'
                                : 'bg-cyan-500/15 text-cyan-300'
                        }`}
                      >
                        {ev.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
