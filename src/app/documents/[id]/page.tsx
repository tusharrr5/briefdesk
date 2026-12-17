'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckSquare,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Square,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Card, PriorityBadge, VerificationBadge } from '@/components/ui/primitives';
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

type WorkspaceTab = 'tasks' | 'brief' | 'qa' | 'source';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function DocumentWorkspaceContent() {
  const params = useParams<{ id: string }>();
  const documentId = params.id;

  const [bundle, setBundle] = useState<DocumentWorkspaceBundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('tasks');
  const [copied, setCopied] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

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
      <AppShell title="Document workspace" subtitle="Loading extracted analysis...">
        <Card className="h-48 animate-pulse bg-zinc-100 dark:bg-zinc-900">
          <div />
        </Card>
      </AppShell>
    );
  }

  if (error || !bundle) {
    return (
      <AppShell title="Document workspace">
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-medium text-red-600 dark:text-red-400">
            {error ?? 'Document not found.'}
          </p>
          <Link href="/documents">
            <Button variant="secondary" size="sm">
              Back to all documents
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const { document: doc, analysis, conversations } = bundle;
  const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

  return (
    <AppShell
      title={doc.title}
      subtitle={`${doc.category} · ${doc.wordCount} words · ${progress.done}/${progress.total} tasks completed`}
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={handleCopyChecklist}>
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy checklist'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              triggerDownload(
                `${slug || 'briefdesk'}-tasks.csv`,
                exportTasksAsCsv(sortedTasks),
                'text/csv;charset=utf-8'
              )
            }
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              triggerDownload(
                `${slug || 'briefdesk'}-analysis.json`,
                exportWorkspaceAsJson(doc, analysis, sortedTasks),
                'application/json'
              )
            }
          >
            <FileJson className="h-3.5 w-3.5" />
            JSON
          </Button>
          <Button variant="secondary" size="sm" onClick={handleExportIcs}>
            <Calendar className="h-3.5 w-3.5" />
            ICS
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {statusNotice && (
          <Card className="border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
            {statusNotice}
          </Card>
        )}

        {/* Verification Summary Banner */}
        {analysis && (
          <Card className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-emerald-50/40 border-emerald-200/80 dark:bg-emerald-950/20 dark:border-emerald-900/50">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  Evidence Verification: {analysis.verificationSummary.verifiedCount} verified ·{' '}
                  {analysis.verificationSummary.partialCount} partial ·{' '}
                  {analysis.verificationSummary.needsReviewCount +
                    analysis.verificationSummary.unverifiedCount}{' '}
                  needs review
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                  {analysis.verificationSummary.disclaimer}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                {progress.pct}% complete
              </span>
            </div>
          </Card>
        )}

        {/* Workspace Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 border-b border-zinc-200 dark:border-zinc-800">
          {(
            [
              { id: 'tasks', label: `Action Checklist (${sortedTasks.length})`, icon: CheckSquare },
              { id: 'brief', label: 'Intelligence Brief', icon: Download },
              { id: 'qa', label: `Document Q&A (${conversations.length})`, icon: MessageSquareQuote },
              { id: 'source', label: 'Source Text', icon: ShieldCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Action Checklist */}
        {activeTab === 'tasks' && (
          <div className="space-y-4">
            <Card className="p-4">
              <form onSubmit={handleAddTask} className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add a custom action item..."
                  className="flex-1 min-w-[200px] rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm outline-none focus:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-900"
                />
                <select
                  aria-label="New task priority"
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <input
                  type="date"
                  aria-label="New task due date"
                  value={newTaskDue}
                  onChange={(e) => setNewTaskDue(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs outline-none dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button type="submit" size="sm" disabled={addingTask || !newTaskTitle.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  Add task
                </Button>
              </form>
            </Card>

            {sortedTasks.length === 0 ? (
              <Card className="p-8 text-center text-xs text-zinc-500">
                No tasks extracted for this document yet. Add one above.
              </Card>
            ) : (
              <div className="space-y-2.5">
                {sortedTasks.map((task) => {
                  const overdue = isOverdue(task.dueDate, task.status);
                  const isEditing = editingId === task.id;
                  return (
                    <Card key={task.id} className="p-4">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          aria-label={
                            task.status === 'completed' ? 'Mark task pending' : 'Mark task completed'
                          }
                          onClick={() => handleToggleTask(task)}
                          className="mt-0.5 text-zinc-400 hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer"
                        >
                          {task.status === 'completed' ? (
                            <CheckSquare className="h-4.5 w-4.5 text-emerald-600" />
                          ) : (
                            <Square className="h-4.5 w-4.5" />
                          )}
                        </button>

                        <div className="flex-1 min-w-0 space-y-1.5">
                          {isEditing ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="flex-1 min-w-[200px] rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                              />
                              <select
                                value={editPriority}
                                onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                                className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                              >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                              </select>
                              <Button size="sm" onClick={() => handleSaveEdit(task.id)}>
                                Save
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <p
                              className={`text-sm font-medium ${
                                task.status === 'completed'
                                  ? 'line-through text-zinc-400'
                                  : 'text-zinc-900 dark:text-zinc-100'
                              }`}
                            >
                              {task.title}
                            </p>
                          )}

                          {task.description && (
                            <p className="text-xs text-zinc-600 dark:text-zinc-400">
                              {task.description}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <PriorityBadge priority={task.priority} />
                            <VerificationBadge status={task.verificationStatus} />
                            <span
                              className={`text-[11px] font-medium ${
                                overdue
                                  ? 'text-red-600 dark:text-red-400'
                                  : 'text-zinc-500 dark:text-zinc-400'
                              }`}
                            >
                              {overdue ? 'Overdue · ' : ''}
                              {task.dueDateLabel || formatDateShort(task.dueDate)}
                            </span>
                          </div>

                          {task.sourceQuote && (
                            <blockquote className="mt-1.5 border-l-2 border-emerald-600/50 pl-2.5 text-[11px] italic text-zinc-500 dark:text-zinc-400">
                              &ldquo;{task.sourceQuote}&rdquo;
                            </blockquote>
                          )}
                          {task.verificationReason && task.verificationStatus !== 'verified' && (
                            <p className="text-[11px] text-amber-700 dark:text-amber-400">
                              Note: {task.verificationReason}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Edit task"
                            onClick={() => {
                              setEditingId(task.id);
                              setEditTitle(task.title);
                              setEditPriority(task.priority);
                            }}
                            className="rounded p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete task"
                            onClick={() => handleDeleteTask(task.id)}
                            className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Intelligence Brief */}
        {activeTab === 'brief' && analysis && (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-5 space-y-2 lg:col-span-2">
              <h2 className="text-sm font-semibold">Executive summary</h2>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                {analysis.executiveSummary}
              </p>
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Deadlines & important dates</h2>
              {analysis.deadlines.length === 0 && analysis.importantDates.length === 0 ? (
                <p className="text-xs text-zinc-500">No explicit dates stated in this document.</p>
              ) : (
                <ul className="space-y-3">
                  {[...analysis.deadlines, ...analysis.importantDates].map((d, i) => (
                    <li key={i} className="space-y-1 border-b border-zinc-100 pb-2.5 last:border-0 dark:border-zinc-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium">{d.label}</span>
                        <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                          {d.rawDateText || formatDateShort(d.dateIso)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {d.verificationStatus && <VerificationBadge status={d.verificationStatus} />}
                      </div>
                      {d.sourceQuote && (
                        <p className="text-[11px] italic text-zinc-500">&ldquo;{d.sourceQuote}&rdquo;</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Deliverables & submission</h2>
              {[...analysis.deliverables, ...analysis.submissionInstructions].length === 0 ? (
                <p className="text-xs text-zinc-500">No explicit deliverables listed.</p>
              ) : (
                <ul className="space-y-3">
                  {[...analysis.deliverables, ...analysis.submissionInstructions].map((item, i) => (
                    <li key={i} className="space-y-1 border-b border-zinc-100 pb-2.5 last:border-0 dark:border-zinc-800">
                      <p className="text-xs text-zinc-800 dark:text-zinc-200">{item.text}</p>
                      {item.verificationStatus && (
                        <VerificationBadge status={item.verificationStatus} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <h2 className="text-sm font-semibold">Eligibility & key information</h2>
              {[...analysis.eligibilityCriteria, ...analysis.keyInformation].length === 0 ? (
                <p className="text-xs text-zinc-500">No additional eligibility items extracted.</p>
              ) : (
                <ul className="space-y-3">
                  {[...analysis.eligibilityCriteria, ...analysis.keyInformation].map((item, i) => (
                    <li key={i} className="space-y-1 border-b border-zinc-100 pb-2.5 last:border-0 dark:border-zinc-800">
                      <p className="text-xs text-zinc-800 dark:text-zinc-200">{item.text}</p>
                      {item.verificationStatus && (
                        <VerificationBadge status={item.verificationStatus} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className="p-5 space-y-4">
              <div className="space-y-2">
                <h2 className="text-sm font-semibold">Verified links in source</h2>
                {analysis.relevantLinks.length === 0 ? (
                  <p className="text-xs text-zinc-500">No URLs found in the source document.</p>
                ) : (
                  <ul className="space-y-2">
                    {analysis.relevantLinks.map((link, i) => (
                      <li key={i} className="text-xs">
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-400 break-all"
                        >
                          {link.url}
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        {link.context && <p className="text-zinc-500">{link.context}</p>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {analysis.ambiguousRequirements.length > 0 && (
                <div className="space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Ambiguous requirements
                  </h2>
                  <ul className="space-y-2">
                    {analysis.ambiguousRequirements.map((amb, i) => (
                      <li key={i} className="rounded-lg bg-amber-50/70 p-2.5 text-xs dark:bg-amber-950/30">
                        <p className="font-medium text-zinc-900 dark:text-zinc-100">{amb.item}</p>
                        <p className="mt-0.5 text-zinc-600 dark:text-zinc-400">{amb.reason}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* TAB 3: Document Q&A */}
        {activeTab === 'qa' && (
          <div className="space-y-4">
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Grounded Document Q&A</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Answers are restricted to the uploaded document and include verified source
                    quotations.
                  </p>
                </div>
              </div>

              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {conversations.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-500 dark:border-zinc-800">
                    Ask a question about eligibility, deadlines, deliverables, or submission rules.
                  </div>
                ) : (
                  conversations.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-3.5 text-sm ${
                        msg.role === 'user'
                          ? 'ml-8 bg-emerald-700 text-white dark:bg-emerald-800'
                          : 'mr-8 border border-zinc-200 bg-zinc-50 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                      {msg.role === 'assistant' && msg.insufficientContext && (
                        <p className="mt-2 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3" />
                          Insufficient context in document
                        </p>
                      )}
                      {msg.role === 'assistant' && msg.citations.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-zinc-200/80 pt-2 dark:border-zinc-800">
                          <p className="text-[11px] font-medium text-zinc-500">
                            Supporting quotations:
                          </p>
                          {msg.citations.map((c, idx) => (
                            <div key={idx} className="space-y-1">
                              <p className="text-xs italic text-zinc-600 dark:text-zinc-400">
                                &ldquo;{c.quote}&rdquo;
                              </p>
                              <VerificationBadge status={c.verificationStatus} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAskQuestion} className="flex items-center gap-2 pt-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask a question about this document..."
                  className="flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button type="submit" disabled={askingQa || question.trim().length < 2}>
                  {askingQa ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Ask
                </Button>
              </form>
            </Card>
          </div>
        )}

        {/* TAB 4: Source Text */}
        {activeTab === 'source' && (
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">Extracted document text</h2>
            <pre className="max-h-[540px] overflow-auto rounded-lg bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-700 whitespace-pre-wrap dark:bg-zinc-900 dark:text-zinc-300">
              {doc.rawText}
            </pre>
          </Card>
        )}
      </div>
    </AppShell>
  );
}

export default function DocumentWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 p-8">
          <div className="mx-auto max-w-4xl h-48 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-900" />
        </div>
      }
    >
      <DocumentWorkspaceContent />
    </Suspense>
  );
}
