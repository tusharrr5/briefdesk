import { describe, expect, it } from 'vitest';
import {
  exportTasksAsCsv,
  exportTasksAsIcs,
  exportWorkspaceAsJson,
  formatChecklistText,
} from '@/lib/exporters';
import type { DocumentRecord, TaskRecord } from '@/lib/types';

const DOC: DocumentRecord = {
  id: 'doc-1',
  userId: 'user-1',
  title: 'Hackathon Brief',
  category: 'Hackathon Brief',
  sourceType: 'txt',
  fileName: 'brief.txt',
  fileSizeBytes: 500,
  rawText: 'Submit prototype by Dec 28, 2026.',
  wordCount: 6,
  status: 'ready',
  errorMessage: null,
  createdAt: '2026-12-17T00:00:00.000Z',
  updatedAt: '2026-12-17T00:00:00.000Z',
};

const TASKS: TaskRecord[] = [
  {
    id: 't-1',
    documentId: 'doc-1',
    userId: 'user-1',
    title: 'Submit "Final" Prototype, Repo',
    description: 'Include README',
    priority: 'urgent',
    status: 'pending',
    dueDate: '2026-12-28T17:00:00.000Z',
    dueDateLabel: 'Dec 28, 2026',
    sourceQuote: 'Submit prototype by Dec 28, 2026.',
    verificationStatus: 'verified',
    verificationReason: 'Exact match',
    position: 0,
    completedAt: null,
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
  },
  {
    id: 't-2',
    documentId: 'doc-1',
    userId: 'user-1',
    title: 'Optional review',
    description: null,
    priority: 'low',
    status: 'completed',
    dueDate: null,
    dueDateLabel: null,
    sourceQuote: null,
    verificationStatus: 'needs_review',
    verificationReason: null,
    position: 1,
    completedAt: '2026-12-17T01:00:00.000Z',
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T01:00:00.000Z',
  },
];

describe('Export Functionality', () => {
  it('exports valid JSON', () => {
    const json = exportWorkspaceAsJson(DOC, null, TASKS);
    const parsed = JSON.parse(json);
    expect(parsed.platform).toBe('Briefdesk');
    expect(parsed.tasks).toHaveLength(2);
  });

  it('escapes commas and quotes in CSV export', () => {
    const csv = exportTasksAsCsv(TASKS);
    expect(csv).toContain('"Submit ""Final"" Prototype, Repo"');
  });

  it('formats markdown checklist', () => {
    const md = formatChecklistText(DOC.title, TASKS);
    expect(md).toContain('- [ ] (URGENT)');
    expect(md).toContain('- [x] (LOW)');
  });

  it('generates valid ICS events only for dated tasks', () => {
    const { icsContent, eventCount } = exportTasksAsIcs(DOC.title, TASKS);
    expect(eventCount).toBe(1);
    expect(icsContent).toContain('BEGIN:VCALENDAR');
    expect(icsContent).toContain('BEGIN:VEVENT');
    expect(icsContent).toContain('20261228T170000Z');
    expect(icsContent).toContain('END:VCALENDAR');
  });
});
