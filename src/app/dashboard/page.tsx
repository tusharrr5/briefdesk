'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  ListTodo,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Card, PriorityBadge, VerificationBadge } from '@/components/ui/primitives';
import { fetchAllDocumentsAndTasks } from '@/lib/client-store';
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
      .slice(0, 5);

    return {
      totalDocs,
      pendingCount: pendingTasks.length,
      completedCount: completedTasks.length,
      totalTasks,
      completionPct,
      upcomingDeadlines,
      recentDocs,
    };
  }, [documents, tasks]);

  const docTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of documents) map.set(d.id, d.title);
    return map;
  }, [documents]);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Overview of your uploaded briefs, verified tasks, and upcoming deadlines"
      actions={
        <Link href="/upload">
          <Button size="sm">
            <FilePlus2 className="h-4 w-4" />
            Upload brief
          </Button>
        </Link>
      }
    >
      {error && (
        <Card className="mb-6 border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <Card key={n} className="h-28 animate-pulse bg-zinc-100 dark:bg-zinc-900" >
              <div />
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Metrics Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="text-xs font-medium">Uploaded documents</span>
                <FileText className="h-4 w-4" />
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.totalDocs}</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="text-xs font-medium">Pending tasks</span>
                <ListTodo className="h-4 w-4" />
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.pendingCount}</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="text-xs font-medium">Completed tasks</span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{stats.completedCount}</p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
                <span className="text-xs font-medium">Completion progress</span>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {stats.completionPct}%
                </span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${stats.completionPct}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                {stats.completedCount} of {stats.totalTasks} tasks done
              </p>
            </Card>
          </div>

          {/* Two-column Workspace Overview */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Upcoming Deadlines */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <h2 className="text-sm font-semibold">Upcoming deadlines</h2>
                </div>
                <Link
                  href="/tasks"
                  className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  View all tasks
                </Link>
              </div>

              {stats.upcomingDeadlines.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-200 p-6 text-center dark:border-zinc-800">
                  <Clock className="mx-auto h-6 w-6 text-zinc-400" />
                  <p className="mt-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    No dated pending deadlines
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Upload a document with explicit deadlines to track them here.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {stats.upcomingDeadlines.map((task) => {
                    const overdue = isOverdue(task.dueDate, task.status);
                    return (
                      <li key={task.id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href={`/documents/${task.documentId}`}
                          className="group flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="truncate text-sm font-medium text-zinc-900 group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-400">
                              {task.title}
                            </p>
                            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                              {docTitleById.get(task.documentId) ?? 'Document'}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <PriorityBadge priority={task.priority} />
                              <VerificationBadge status={task.verificationStatus} />
                            </div>
                          </div>
                          <span
                            className={`shrink-0 text-xs font-medium ${
                              overdue
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-zinc-600 dark:text-zinc-400'
                            }`}
                          >
                            {overdue ? 'Overdue · ' : ''}
                            {formatDateShort(task.dueDate)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            {/* Recent Documents */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
                  <h2 className="text-sm font-semibold">Recent documents</h2>
                </div>
                <Link
                  href="/documents"
                  className="text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  All documents
                </Link>
              </div>

              {stats.recentDocs.length === 0 ? (
                <div className="rounded-lg border border-dashed border-zinc-200 p-6 text-center dark:border-zinc-800">
                  <FilePlus2 className="mx-auto h-6 w-6 text-zinc-400" />
                  <p className="mt-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    No documents uploaded yet
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Upload a PDF, TXT file, or paste a brief to generate an action plan.
                  </p>
                  <Link href="/upload" className="mt-3 inline-block">
                    <Button size="sm">Upload first document</Button>
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {stats.recentDocs.map((doc) => {
                    const docTasks = tasks.filter((t) => t.documentId === doc.id);
                    const done = docTasks.filter((t) => t.status === 'completed').length;
                    return (
                      <li key={doc.id} className="py-3 first:pt-0 last:pb-0">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="group flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="truncate text-sm font-medium text-zinc-900 group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-400">
                              {doc.title}
                            </p>
                            <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[11px] dark:bg-zinc-800">
                                {doc.category}
                              </span>
                              <span>{doc.wordCount} words</span>
                              <span>·</span>
                              <span>
                                {done}/{docTasks.length} tasks
                              </span>
                            </div>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 group-hover:text-emerald-700 dark:group-hover:text-emerald-400" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </AppShell>
  );
}
