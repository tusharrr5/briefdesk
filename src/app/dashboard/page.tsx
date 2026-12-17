'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarClock,
  CheckSquare,
  FilePlus2,
  FileText,
  Square,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, PriorityBadge, Surface } from '@/components/ui/primitives';
import { fetchAllDocumentsAndTasks, updateTaskItem } from '@/lib/client-store';
import type { DocumentRecord, TaskRecord } from '@/lib/types';
import { formatDateShort, isOverdue } from '@/lib/utils';

export default function DashboardPage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAllDocumentsAndTasks()
      .then((res) => {
        setDocuments(res.documents);
        setTasks(res.tasks);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const totalDocs = documents.length;
    const pendingTasks = tasks.filter((t) => t.status === 'pending');
    const completedTasks = tasks.filter((t) => t.status === 'completed');
    const totalTasks = tasks.length;
    const completionPct =
      totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

    const upcomingDeadlines = pendingTasks
      .filter((t) => Boolean(t.dueDate))
      .sort((a, b) => Date.parse(a.dueDate!) - Date.parse(b.dueDate!))
      .slice(0, 5);

    const recentDocs = [...documents]
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, 6);

    const topPending = pendingTasks.slice(0, 5);

    return {
      totalDocs,
      pendingCount: pendingTasks.length,
      completedCount: completedTasks.length,
      totalTasks,
      completionPct,
      upcomingDeadlines,
      recentDocs,
      topPending,
    };
  }, [documents, tasks]);

  const docTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of documents) map.set(d.id, d.title);
    return map;
  }, [documents]);

  const handleToggleTask = async (task: TaskRecord) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    const updated = await updateTaskItem(task.id, { status: nextStatus });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  return (
    <AppShell
      title="Dashboard"
      actions={
        <Link href="/upload">
          <Button size="sm">
            <FilePlus2 className="h-3.5 w-3.5" />
            New Document
          </Button>
        </Link>
      }
    >
      {error && (
        <div className="mb-5 rounded-md border border-red-200 bg-red-50/70 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-20 animate-pulse rounded-lg border border-border bg-surface" />
          <div className="h-64 animate-pulse rounded-lg border border-border bg-surface" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Welcome + Compact Metrics Bar */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-[-0.015em] text-fg">
                Workspace overview
              </h2>
              <p className="text-[13px] text-muted">
                Track verified deadlines, pending actions, and recent documents.
              </p>
            </div>
          </div>

          <Surface className="grid grid-cols-2 divide-y sm:grid-cols-4 sm:divide-y-0 sm:divide-x divide-border">
            <div className="px-4 py-3.5">
              <p className="text-[11px] font-medium text-muted">Documents</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{stats.totalDocs}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="text-[11px] font-medium text-muted">Pending tasks</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{stats.pendingCount}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="text-[11px] font-medium text-muted">Completed</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{stats.completedCount}</p>
            </div>
            <div className="px-4 py-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-muted">
                <span>Progress</span>
                <span className="font-mono text-accent">{stats.completionPct}%</span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                <div
                  className="h-full rounded-full bg-accent transition-all duration-300"
                  style={{ width: `${stats.completionPct}%` }}
                />
              </div>
            </div>
          </Surface>

          {/* Two-Column Deadlines & Pending Tasks */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Upcoming Deadlines */}
            <section className="space-y-2.5 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-fg">
                  <CalendarClock className="h-3.5 w-3.5 text-accent" />
                  Upcoming deadlines
                </h3>
                <Link href="/tasks" className="text-xs text-muted hover:text-fg">
                  View all
                </Link>
              </div>

              <Surface className="divide-y divide-border">
                {stats.upcomingDeadlines.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">
                    No dated pending deadlines.
                  </div>
                ) : (
                  stats.upcomingDeadlines.map((task) => {
                    const overdue = isOverdue(task.dueDate, task.status);
                    return (
                      <Link
                        key={task.id}
                        href={`/documents/${task.documentId}`}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-elevated/50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-fg">{task.title}</p>
                          <p className="truncate text-[11px] text-muted">
                            {docTitleById.get(task.documentId) ?? 'Document'}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[11px] ${
                            overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-muted'
                          }`}
                        >
                          {overdue ? 'Overdue · ' : ''}
                          {formatDateShort(task.dueDate)}
                        </span>
                      </Link>
                    );
                  })
                )}
              </Surface>
            </section>

            {/* Pending Tasks */}
            <section className="space-y-2.5 min-w-0">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-fg">
                  <CheckSquare className="h-3.5 w-3.5 text-accent" />
                  Pending tasks
                </h3>
                <Link href="/tasks" className="text-xs text-muted hover:text-fg">
                  Open task manager
                </Link>
              </div>

              <Surface className="divide-y divide-border">
                {stats.topPending.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted">
                    All caught up—no pending tasks.
                  </div>
                ) : (
                  stats.topPending.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          aria-label="Toggle task completion"
                          onClick={() => handleToggleTask(task)}
                          className="text-muted hover:text-accent cursor-pointer shrink-0"
                        >
                          <Square className="h-4 w-4" />
                        </button>
                        <Link
                          href={`/documents/${task.documentId}`}
                          className="truncate text-[13px] font-medium text-fg hover:text-accent"
                        >
                          {task.title}
                        </Link>
                      </div>
                      <PriorityBadge priority={task.priority} />
                    </div>
                  ))
                )}
              </Surface>
            </section>
          </div>

          {/* Recent Documents Table */}
          <section className="space-y-2.5 min-w-0">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-fg">
                <FileText className="h-3.5 w-3.5 text-accent" />
                Recent documents
              </h3>
              <Link href="/documents" className="text-xs text-muted hover:text-fg">
                All documents
              </Link>
            </div>

            <Surface className="overflow-x-auto">
              {stats.recentDocs.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <p className="text-sm font-medium text-fg">No documents yet</p>
                  <p className="text-xs text-muted">
                    Upload a PDF, TXT file, or paste text to generate an action plan.
                  </p>
                  <Link href="/upload" className="inline-block pt-1">
                    <Button size="sm">New Document</Button>
                  </Link>
                </div>
              ) : (
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-medium text-muted">
                      <th className="px-4 py-2.5 font-medium">Document</th>
                      <th className="px-4 py-2.5 font-medium">Category</th>
                      <th className="px-4 py-2.5 font-medium">Tasks</th>
                      <th className="px-4 py-2.5 font-medium text-right">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {stats.recentDocs.map((doc) => {
                      const docTasks = tasks.filter((t) => t.documentId === doc.id);
                      const done = docTasks.filter((t) => t.status === 'completed').length;
                      return (
                        <tr key={doc.id} className="hover:bg-elevated/50 transition-colors">
                          <td className="px-4 py-2.5 font-medium text-fg">
                            <Link
                              href={`/documents/${doc.id}`}
                              className="inline-flex items-center gap-1.5 hover:text-accent"
                            >
                              <span className="truncate max-w-[320px]">{doc.title}</span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-muted shrink-0" />
                            </Link>
                          </td>
                          <td className="px-4 py-2.5 text-xs text-muted">{doc.category}</td>
                          <td className="px-4 py-2.5 font-mono text-xs text-muted">
                            {done}/{docTasks.length}
                          </td>
                          <td className="px-4 py-2.5 text-right font-mono text-xs text-muted">
                            {formatDateShort(doc.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </Surface>
          </section>
        </div>
      )}
    </AppShell>
  );
}
