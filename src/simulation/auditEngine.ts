import { AuditEvent, AuditEventType } from '../types/simulation';

export function createAuditEvent(params: {
  sequence: number;
  timestamp: string;
  type: AuditEventType;
  relatedId?: string;
  description: string;
  status: AuditEvent['status'];
}): AuditEvent {
  return {
    id: `AUD${String(params.sequence).padStart(4, '0')}`,
    sequence: params.sequence,
    timestamp: params.timestamp,
    type: params.type,
    relatedId: params.relatedId,
    description: params.description,
    status: params.status,
  };
}

export function exportAuditCsv(events: AuditEvent[]): string {
  const headers = ['Event ID', 'Sequence', 'Timestamp', 'Event Type', 'Related ID', 'Description', 'Status'];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = events.map((e) =>
    [
      escape(e.id),
      String(e.sequence),
      escape(e.timestamp),
      escape(e.type),
      escape(e.relatedId ?? ''),
      escape(e.description),
      escape(e.status),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
