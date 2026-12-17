'use client';

import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
  LocateFixed,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, PriorityBadge, Surface, VerificationBadge } from '@/components/ui/primitives';
import {
  askDocumentQuestion,
  createTaskItem,
  deleteTaskItem,
  fetchDocumentBundle,
  updateTaskItem,
} from '@/lib/client-store';
import {
  exportTasksAsCsv,
  exportTasksAsIcs,
  exportWorkspaceAsJson,
  formatChecklistText,
} from '@/lib/exporters';
import type { DocumentWorkspaceBundle, TaskPriority, TaskRecord } from '@/lib/types';
import { formatDateShort, isOverdue } from '@/lib/utils';

type RightTab = 'overview' | 'tasks' | 'qa' | 'source';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function HighlightedSourceText({
  rawText,
  activeQuote,
  searchQuery,
}: {
  rawText: string;
  activeQuote: string | null;
  searchQuery: string;
}) {
  const markRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (activeQuote && markRef.current) {
      markRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeQuote]);

  const target = (activeQuote || searchQuery).trim();
  if (!target || target.length < 2) {
    return <>{rawText}</>;
  }

  const lowerRaw = rawText.toLowerCase();
  const lowerTarget = target.toLowerCase();
  const idx = lowerRaw.indexOf(lowerTarget);

  if (idx === -1) {
    return <>{rawText}</>;
  }

  const before = rawText.slice(0, idx);
  const match = rawText.slice(idx, idx + target.length);
  const after = rawText.slice(idx + target.length);

  return (
    <>
      {before}
      <mark
        ref={markRef}
        className="rounded bg-accent-soft px-0.5 text-fg ring-1 ring-accent/50"
      >
        {match}
      </mark>
      {after}
    </>
  );
}

function DocumentWorkspaceContent() {
  const params = useParams<{ id: string }>();
  const documentId = params.id;

  const [bundle, setBundle] = useState<DocumentWorkspaceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<RightTab>('tasks');
  const [copied, setCopied] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Source pane search & quote highlight
  const [sourceSearch, setSourceSearch] = useState('');
  const [activeQuote, setActiveQuote] = useState<string | null>(null);

  // Add Task state
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  // Edit Task state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');

  // Q&A state
  const [question, setQuestion] = useState('');
  const [askingQa, setAskingQa] = useState(false);

  useEffect(() => {
    fetchDocumentBundle(documentId)
      .then((res) => {
        if (!res.bundle) {
          setError('Document not found or you do not have access to it.');
        } else {
          setBundle(res.bundle);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load workspace.'))
      .finally(() => setLoading(false));
  }, [documentId]);

  const sortedTasks = useMemo(() => {
    if (!bundle) return [];
    return [...bundle.tasks].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      if (a.dueDate && b.dueDate) return Date.parse(a.dueDate) - Date.parse(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return a.position - b.position;
    });
  }, [bundle]);

  const progress = useMemo(() => {
    const total = bundle?.tasks.length ?? 0;
    const done = bundle?.tasks.filter((t) => t.status === 'completed').length ?? 0;
    return {
      total,
      done,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [bundle]);

  const locateQuote = (quote: string | null | undefined) => {
    if (!quote) return;
    setActiveQuote(quote);
    if (window.innerWidth < 1024) {
      setActiveTab('source');
    }
  };

  const handleToggleTask = async (task: TaskRecord) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    const updated = await updateTaskItem(task.id, { status: nextStatus });
    setBundle((prev) =>
      prev
        ? { ...prev, tasks: prev.tasks.map((t) => (t.id === task.id ? updated : t)) }
        : prev
    );
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle || !newTaskTitle.trim()) return;
    setAddingTask(true);
    try {
      const created = await createTaskItem({
        documentId: bundle.document.id,
        title: newTaskTitle.trim(),
        priority: newTaskPriority,
        dueDate: newTaskDue ? new Date(newTaskDue).toISOString() : null,
      });
      setBundle((prev) => (prev ? { ...prev, tasks: [...prev.tasks, created] } : prev));
      setNewTaskTitle('');
      setNewTaskDue('');
    } finally {
      setAddingTask(false);
    }
  };

  const handleSaveEdit = async (taskId: string) => {
    if (!editTitle.trim()) return;
    const updated = await updateTaskItem(taskId, {
      title: editTitle.trim(),
      priority: editPriority,
    });
    setBundle((prev) =>
      prev
        ? { ...prev, tasks: prev.tasks.map((t) => (t.id === taskId ? updated : t)) }
        : prev
    );
    setEditingId(null);
  };

  const handleDeleteTask = async (taskId: string) => {
    await deleteTaskItem(taskId);
    setBundle((prev) =>
      prev ? { ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) } : prev
    );
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle || !question.trim()) return;
    setAskingQa(true);
    setStatusNotice(null);
    try {
      const res = await askDocumentQuestion(
        bundle.document.id,
        question.trim(),
        bundle.document.rawText
      );
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              conversations: [...prev.conversations, res.userMessage, res.assistantMessage],
            }
          : prev
      );
      setQuestion('');
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Q&A request failed.');
    } finally {
      setAskingQa(false);
    }
  };

  const handleCopyChecklist = async () => {
    if (!bundle) return;
    const text = formatChecklistText(bundle.document.title, sortedTasks);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportIcs = () => {
    if (!bundle) return;
    const { icsContent, eventCount } = exportTasksAsIcs(bundle.document.title, bundle.tasks);
    if (eventCount === 0) {
      setStatusNotice('No tasks have explicit due dates to export to an ICS calendar file.');
      return;
    }
    const slug = bundle.document.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    triggerDownload(`${slug || 'briefdesk'}-deadlines.ics`, icsContent, 'text/calendar;charset=utf-8');
  };

  if (loading) {
    return (
      <AppShell title="Document workspace" fullWidth>
        <div className="p-6">
          <div className="h-64 animate-pulse rounded-lg border border-border bg-surface" />
        </div>
      </AppShell>
    );
  }

  if (error || !bundle) {
    return (
      <AppShell title="Document workspace">
        <Surface className="p-8 text-center space-y-3">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            {error ?? 'Document not found.'}
          </p>
          <Link href="/documents">
            <Button variant="secondary" size="sm">
              Back to documents
            </Button>
          </Link>
        </Surface>
      </AppShell>
    );
  }

  const { document: doc, analysis, conversations } = bundle;
  const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

  return (
    <AppShell
      title={doc.title}
      subtitle={`${doc.category} · ${doc.wordCount} words`}
      fullWidth
      actions={
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="xs" onClick={handleCopyChecklist}>
            {copied ? <Check className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() =>
              triggerDownload(
                `${slug || 'briefdesk'}-tasks.csv`,
                exportTasksAsCsv(sortedTasks),
                'text/csv;charset=utf-8'
              )
            }
          >
            <FileSpreadsheet className="h-3 w-3" />
            <span className="hidden sm:inline">CSV</span>
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() =>
              triggerDownload(
                `${slug || 'briefdesk'}-analysis.json`,
                exportWorkspaceAsJson(doc, analysis, sortedTasks),
                'application/json'
              )
            }
          >
            <FileJson className="h-3 w-3" />
            <span className="hidden sm:inline">JSON</span>
          </Button>
          <Button variant="secondary" size="xs" onClick={handleExportIcs}>
            <Calendar className="h-3 w-3" />
            <span className="hidden sm:inline">ICS</span>
          </Button>
        </div>
      }
    >
      <div className="lg:grid lg:grid-cols-12 lg:h-[calc(100vh-53px)]">
        {/* LEFT PANE: Source Document & Search (Desktop Split Pane) */}
        <section className="hidden lg:flex lg:col-span-5 lg:flex-col border-r border-border bg-surface overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="h-3.5 w-3.5 text-muted shrink-0" />
              <span className="truncate text-xs font-semibold text-fg">
                {doc.fileName || 'Source Document'}
              </span>
              <span className="font-mono text-[11px] text-muted shrink-0">
                {doc.wordCount}w
              </span>
            </div>
            <div className="relative w-44">
              <Search className="pointer-events-none absolute left-2 top-1.5 h-3.5 w-3.5 text-muted" />
              <input
                id="sourceSearch"
                name="sourceSearch"
                type="search"
                value={sourceSearch}
                onChange={(e) => {
                  setActiveQuote(null);
                  setSourceSearch(e.target.value);
                }}
                placeholder="Search source..."
                className="w-full rounded border border-border bg-bg pl-7 pr-2 py-1 text-[11px] text-fg outline-none focus:border-accent"
              />
            </div>
          </div>

          {activeQuote && (
            <div className="flex items-center justify-between gap-2 border-b border-border bg-accent-soft px-4 py-1.5 text-[11px]">
              <span className="truncate text-fg font-medium">
                Highlighting cited quotation
              </span>
              <button
                type="button"
                onClick={() => setActiveQuote(null)}
                className="text-accent hover:underline shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-4">
            <pre className="font-mono text-[12px] leading-relaxed text-fg/90 whitespace-pre-wrap break-words">
              <HighlightedSourceText
                rawText={doc.rawText}
                activeQuote={activeQuote}
                searchQuery={sourceSearch}
              />
            </pre>
          </div>
        </section>

        {/* RIGHT PANE: Intelligence, Action Items, Ask AI */}
        <section className="lg:col-span-7 flex flex-col overflow-hidden bg-bg">
          {/* Verification & Progress Strip */}
          <div className="border-b border-border bg-surface px-4 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-3">
            {analysis ? (
              <div className="flex items-center gap-2 text-xs">
                <ShieldCheck className="h-3.5 w-3.5 text-accent shrink-0" />
                <span className="font-medium text-fg">
                  {analysis.verificationSummary.verifiedCount} verified
                </span>
                <span className="text-muted">·</span>
                <span className="text-muted">
                  {analysis.verificationSummary.partialCount} partial
                </span>
                <span className="text-muted">·</span>
                <span className="text-muted">
                  {analysis.verificationSummary.needsReviewCount +
                    analysis.verificationSummary.unverifiedCount}{' '}
                  review
                </span>
              </div>
            ) : (
              <span className="text-xs text-muted">Analysis summary unavailable</span>
            )}

            <div className="flex items-center gap-2.5">
              <div className="w-24 h-1.5 rounded-full bg-elevated overflow-hidden">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${progress.pct}%` }}
                />
              </div>
              <span className="font-mono text-[11px] text-muted">
                {progress.done}/{progress.total} ({progress.pct}%)
              </span>
            </div>
          </div>

          {/* Right Pane Tabs */}
          <div className="flex items-center gap-1 border-b border-border bg-surface px-4 sm:px-6">
            {(
              [
                { id: 'tasks', label: `Action Items (${sortedTasks.length})` },
                { id: 'overview', label: 'Overview' },
                { id: 'qa', label: `Ask AI (${conversations.length})` },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`border-b-2 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'border-accent text-fg'
                      : 'border-transparent text-muted hover:text-fg'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className={`lg:hidden border-b-2 px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTab === 'source'
                  ? 'border-accent text-fg'
                  : 'border-transparent text-muted hover:text-fg'
              }`}
            >
              Source
            </button>
          </div>

          {/* Scrollable Pane Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {statusNotice && (
              <div className="rounded-md border border-amber-200 bg-amber-50/70 p-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                {statusNotice}
              </div>
            )}

            {/* TAB: Action Items */}
            {activeTab === 'tasks' && (
              <div className="space-y-4">
                <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2">
                  <input
                    id="newTaskTitle"
                    name="newTaskTitle"
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Add action item..."
                    className="flex-1 min-w-[180px] rounded-md border border-border bg-surface px-3 py-1.5 text-[13px] text-fg outline-none focus:border-accent"
                  />
                  <select
                    id="newTaskPriority"
                    name="newTaskPriority"
                    aria-label="New task priority"
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                    className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <input
                    id="newTaskDue"
                    name="newTaskDue"
                    type="date"
                    aria-label="New task due date"
                    value={newTaskDue}
                    onChange={(e) => setNewTaskDue(e.target.value)}
                    className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none"
                  />
                  <Button type="submit" size="sm" disabled={addingTask || !newTaskTitle.trim()}>
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </form>

                {sortedTasks.length === 0 ? (
                  <Surface className="p-8 text-center text-xs text-muted">
                    No action items extracted for this document yet.
                  </Surface>
                ) : (
                  <Surface className="divide-y divide-border">
                    {sortedTasks.map((task) => {
                      const overdue = isOverdue(task.dueDate, task.status);
                      const isEditing = editingId === task.id;
                      return (
                        <div key={task.id} className="p-3.5 flex items-start gap-3">
                          <button
                            type="button"
                            aria-label={
                              task.status === 'completed'
                                ? 'Mark task pending'
                                : 'Mark task completed'
                            }
                            onClick={() => handleToggleTask(task)}
                            className="mt-0.5 text-muted hover:text-accent cursor-pointer shrink-0"
                          >
                            {task.status === 'completed' ? (
                              <CheckSquare className="h-4 w-4 text-accent" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0 space-y-1">
                            {isEditing ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  value={editTitle}
                                  onChange={(e) => setEditTitle(e.target.value)}
                                  className="flex-1 min-w-[180px] rounded border border-border bg-bg px-2.5 py-1 text-[13px] text-fg"
                                />
                                <select
                                  value={editPriority}
                                  onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                                  className="rounded border border-border bg-bg px-2 py-1 text-xs text-fg"
                                >
                                  <option value="low">Low</option>
                                  <option value="medium">Medium</option>
                                  <option value="high">High</option>
                                  <option value="urgent">Urgent</option>
                                </select>
                                <Button size="xs" onClick={() => handleSaveEdit(task.id)}>
                                  Save
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => setEditingId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <p
                                className={`text-[13px] font-medium leading-snug ${
                                  task.status === 'completed'
                                    ? 'line-through text-muted'
                                    : 'text-fg'
                                }`}
                              >
                                {task.title}
                              </p>
                            )}

                            {task.description && (
                              <p className="text-xs text-muted">{task.description}</p>
                            )}

                            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                              <PriorityBadge priority={task.priority} />
                              <VerificationBadge status={task.verificationStatus} compact />
                              <span
                                className={`font-mono text-[11px] ${
                                  overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-muted'
                                }`}
                              >
                                {overdue ? 'Overdue · ' : ''}
                                {task.dueDateLabel || formatDateShort(task.dueDate)}
                              </span>
                              {task.sourceQuote && (
                                <button
                                  type="button"
                                  onClick={() => locateQuote(task.sourceQuote)}
                                  className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline cursor-pointer"
                                >
                                  <LocateFixed className="h-3 w-3" />
                                  Inspect quote
                                </button>
                              )}
                            </div>

                            {task.sourceQuote && (
                              <p className="border-l-2 border-border pl-2.5 text-[11px] text-muted italic">
                                &ldquo;{task.sourceQuote}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              aria-label="Edit task"
                              onClick={() => {
                                setEditingId(task.id);
                                setEditTitle(task.title);
                                setEditPriority(task.priority);
                              }}
                              className="rounded p-1.5 text-muted hover:bg-elevated hover:text-fg cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete task"
                              onClick={() => handleDeleteTask(task.id)}
                              className="rounded p-1.5 text-muted hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </Surface>
                )}
              </div>
            )}

            {/* TAB: Overview */}
            {activeTab === 'overview' && analysis && (
              <div className="space-y-5">
                <div className="space-y-1.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Executive Summary
                  </h2>
                  <Surface className="p-4 text-[13px] leading-relaxed text-fg">
                    {analysis.executiveSummary}
                  </Surface>
                </div>

                <div className="space-y-1.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Deadlines &amp; Important Dates
                  </h2>
                  <Surface className="divide-y divide-border">
                    {analysis.deadlines.length === 0 && analysis.importantDates.length === 0 ? (
                      <p className="p-4 text-xs text-muted">
                        No explicit dates stated in this document.
                      </p>
                    ) : (
                      [...analysis.deadlines, ...analysis.importantDates].map((d, i) => (
                        <div key={i} className="p-3.5 flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <p className="text-[13px] font-medium text-fg">{d.label}</p>
                            {d.sourceQuote && (
                              <button
                                type="button"
                                onClick={() => locateQuote(d.sourceQuote)}
                                className="text-left text-[11px] italic text-muted hover:text-accent cursor-pointer"
                              >
                                &ldquo;{d.sourceQuote}&rdquo;
                              </button>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="font-mono text-xs text-fg">
                              {d.rawDateText || formatDateShort(d.dateIso)}
                            </span>
                            {d.verificationStatus && (
                              <VerificationBadge status={d.verificationStatus} compact />
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </Surface>
                </div>

                {[
                  {
                    title: 'Deliverables & Submission',
                    items: [...analysis.deliverables, ...analysis.submissionInstructions],
                  },
                  {
                    title: 'Eligibility & Key Requirements',
                    items: [...analysis.eligibilityCriteria, ...analysis.keyInformation],
                  },
                ].map(
                  (section) =>
                    section.items.length > 0 && (
                      <div key={section.title} className="space-y-1.5">
                        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                          {section.title}
                        </h2>
                        <Surface className="divide-y divide-border">
                          {section.items.map((item, i) => (
                            <div key={i} className="p-3.5 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-[13px] text-fg">{item.text}</p>
                                {item.verificationStatus && (
                                  <VerificationBadge status={item.verificationStatus} compact />
                                )}
                              </div>
                              {item.sourceQuote && (
                                <button
                                  type="button"
                                  onClick={() => locateQuote(item.sourceQuote)}
                                  className="text-left text-[11px] italic text-muted hover:text-accent cursor-pointer"
                                >
                                  &ldquo;{item.sourceQuote}&rdquo;
                                </button>
                              )}
                            </div>
                          ))}
                        </Surface>
                      </div>
                    )
                )}

                {analysis.relevantLinks.length > 0 && (
                  <div className="space-y-1.5">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Verified Links
                    </h2>
                    <Surface className="divide-y divide-border">
                      {analysis.relevantLinks.map((link, i) => (
                        <div key={i} className="p-3.5 text-xs space-y-0.5">
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-accent hover:underline break-all"
                          >
                            {link.url}
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                          {link.context && <p className="text-muted">{link.context}</p>}
                        </div>
                      ))}
                    </Surface>
                  </div>
                )}

                {analysis.ambiguousRequirements.length > 0 && (
                  <div className="space-y-1.5">
                    <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Ambiguous Requirements
                    </h2>
                    <Surface className="divide-y divide-border">
                      {analysis.ambiguousRequirements.map((amb, i) => (
                        <div key={i} className="p-3.5 text-xs space-y-0.5">
                          <p className="font-medium text-fg">{amb.item}</p>
                          <p className="text-muted">{amb.reason}</p>
                        </div>
                      ))}
                    </Surface>
                  </div>
                )}
              </div>
            )}

            {/* TAB: Ask AI */}
            {activeTab === 'qa' && (
              <div className="space-y-4">
                <Surface className="p-4 space-y-4">
                  <div className="border-b border-border pb-2.5">
                    <h2 className="text-[13px] font-semibold text-fg">
                      Grounded Document Q&amp;A
                    </h2>
                    <p className="text-xs text-muted">
                      Answers are restricted to the uploaded document and cite verifiable quotes.
                    </p>
                  </div>

                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {conversations.length === 0 ? (
                      <div className="rounded-md border border-dashed border-border p-6 text-center text-xs text-muted">
                        Ask about eligibility, submission rules, deliverables, or deadlines.
                      </div>
                    ) : (
                      conversations.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-md p-3 text-[13px] ${
                            msg.role === 'user'
                              ? 'bg-elevated text-fg font-medium'
                              : 'border border-border bg-bg text-fg'
                          }`}
                        >
                          <p className="text-[10px] font-mono uppercase tracking-wider text-muted mb-1">
                            {msg.role === 'user' ? 'Question' : 'Grounded Answer'}
                          </p>
                          <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                          {msg.role === 'assistant' && msg.insufficientContext && (
                            <p className="mt-2 inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-3 w-3" />
                              Insufficient context in document
                            </p>
                          )}
                          {msg.role === 'assistant' && msg.citations.length > 0 && (
                            <div className="mt-2.5 space-y-1.5 border-t border-border pt-2">
                              {msg.citations.map((c, idx) => (
                                <div key={idx} className="flex items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => locateQuote(c.quote)}
                                    className="text-left text-[11px] italic text-muted hover:text-accent cursor-pointer"
                                  >
                                    &ldquo;{c.quote}&rdquo;
                                  </button>
                                  <VerificationBadge status={c.verificationStatus} compact />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleAskQuestion} className="flex items-center gap-2 pt-1">
                    <input
                      id="qaQuestion"
                      name="qaQuestion"
                      type="text"
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Ask a question about this document..."
                      className="flex-1 rounded-md border border-border bg-bg px-3 py-2 text-[13px] text-fg outline-none focus:border-accent"
                    />
                    <Button type="submit" disabled={askingQa || question.trim().length < 2}>
                      {askingQa ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Ask
                    </Button>
                  </form>
                </Surface>
              </div>
            )}

            {/* TAB: Source Text (Mobile fallback) */}
            {activeTab === 'source' && (
              <Surface className="p-4 lg:hidden">
                <pre className="font-mono text-xs leading-relaxed text-fg/90 whitespace-pre-wrap break-words">
                  <HighlightedSourceText
                    rawText={doc.rawText}
                    activeQuote={activeQuote}
                    searchQuery={sourceSearch}
                  />
                </pre>
              </Surface>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function DocumentWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-bg p-8">
          <div className="mx-auto max-w-5xl h-48 animate-pulse rounded-lg border border-border bg-surface" />
        </div>
      }
    >
      <DocumentWorkspaceContent />
    </Suspense>
  );
}
