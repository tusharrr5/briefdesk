import type { DocumentAnalysisRecord, DocumentRecord, TaskRecord } from './types';

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ');
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportWorkspaceAsJson(
  document: DocumentRecord,
  analysis: DocumentAnalysisRecord | null,
  tasks: TaskRecord[]
): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      platform: 'Briefdesk',
      document: {
        id: document.id,
        title: document.title,
        category: document.category,
        sourceType: document.sourceType,
        fileName: document.fileName,
        wordCount: document.wordCount,
        createdAt: document.createdAt,
      },
      analysis: analysis
        ? {
            executiveSummary: analysis.executiveSummary,
            keyInformation: analysis.keyInformation,
            importantDates: analysis.importantDates,
            deadlines: analysis.deadlines,
            eligibilityCriteria: analysis.eligibilityCriteria,
            deliverables: analysis.deliverables,
            submissionInstructions: analysis.submissionInstructions,
            relevantLinks: analysis.relevantLinks,
            ambiguousRequirements: analysis.ambiguousRequirements,
            verificationSummary: analysis.verificationSummary,
          }
        : null,
      tasks: tasks.map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: t.status,
        dueDate: t.dueDate,
        dueDateLabel: t.dueDateLabel,
        sourceQuote: t.sourceQuote,
        verificationStatus: t.verificationStatus,
      })),
    },
    null,
    2
  );
}

export function exportTasksAsCsv(tasks: TaskRecord[]): string {
  const headers = [
    'Title',
    'Status',
    'Priority',
    'Due Date',
    'Due Label',
    'Verification',
    'Source Quote',
    'Description',
  ];
  const rows = tasks.map((t) =>
    [
      escapeCsvCell(t.title),
      escapeCsvCell(t.status),
      escapeCsvCell(t.priority),
      escapeCsvCell(t.dueDate ?? ''),
      escapeCsvCell(t.dueDateLabel ?? ''),
      escapeCsvCell(t.verificationStatus),
      escapeCsvCell(t.sourceQuote ?? ''),
      escapeCsvCell(t.description ?? ''),
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function formatChecklistText(documentTitle: string, tasks: TaskRecord[]): string {
  const lines = [`# ${documentTitle} — Action Checklist`, ''];
  for (const task of tasks) {
    const box = task.status === 'completed' ? '[x]' : '[ ]';
    const due = task.dueDateLabel || (task.dueDate ? task.dueDate.slice(0, 10) : 'No deadline stated');
    lines.push(`- ${box} (${task.priority.toUpperCase()}) ${task.title} — Due: ${due}`);
    if (task.sourceQuote) {
      lines.push(`  > "${task.sourceQuote}" [${task.verificationStatus}]`);
    }
  }
  return lines.join('\n');
}

function formatIcsUtc(isoString: string): string {
  const d = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(
    d.getUTCHours()
  )}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

export function exportTasksAsIcs(documentTitle: string, tasks: TaskRecord[]): {
  icsContent: string;
  eventCount: number;
} {
  const datedTasks = tasks.filter((t) => Boolean(t.dueDate && !Number.isNaN(Date.parse(t.dueDate))));
  const nowStamp = formatIcsUtc(new Date().toISOString());

  const events = datedTasks.map((task) => {
    const startStamp = formatIcsUtc(task.dueDate as string);
    const endDate = new Date(Date.parse(task.dueDate as string) + 60 * 60 * 1000);
    const endStamp = formatIcsUtc(endDate.toISOString());
    const descParts = [
      `Document: ${documentTitle}`,
      `Priority: ${task.priority.toUpperCase()}`,
      `Verification: ${task.verificationStatus}`,
    ];
    if (task.description) descParts.push(task.description);
    if (task.sourceQuote) descParts.push(`Source Quote: "${task.sourceQuote}"`);

    return [
      'BEGIN:VEVENT',
      `UID:briefdesk-${task.id}@briefdesk.app`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART:${startStamp}`,
      `DTEND:${endStamp}`,
      `SUMMARY:${escapeIcsText(`[Briefdesk] ${task.title}`)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      'END:VEVENT',
    ].join('\r\n');
  });

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Briefdesk//Action Workspace//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  return {
    icsContent,
    eventCount: datedTasks.length,
  };
}
