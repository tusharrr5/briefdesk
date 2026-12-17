'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckSquare, Square, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Card, PriorityBadge, VerificationBadge } from '@/components/ui/primitives';
import {
  deleteTaskItem,
  fetchAllDocumentsAndTasks,
  updateTaskItem,
} from '@/lib/client-store';
import type { DocumentRecord, TaskRecord } from '@/lib/types';
import { formatDateShort, isOverdue } from '@/lib/utils';

export default function TaskManagerPage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority'>('deadline');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAllDocumentsAndTasks()
      .then((res) => {
        setDocuments(res.documents);
        setTasks(res.tasks);
      })
      .finally(() => setLoading(false));
  }, []);

  const docMap = useMemo(() => {
    const map = new Map<string, DocumentRecord>();
    for (const d of documents) map.set(d.id, d);
    return map;
  }, [documents]);

  const filtered = useMemo(() => {
    const priorityRank = { urgent: 0, high: 1, medium: 2, low: 3 };
    return tasks
      .filter((t) => statusFilter === 'all' || t.status === statusFilter)
      .sort((a, b) => {
        if (sortBy === 'priority') {
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        if (a.dueDate && b.dueDate) return Date.parse(a.dueDate) - Date.parse(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
      });
  }, [tasks, statusFilter, sortBy]);

  const handleToggle = async (task: TaskRecord) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    const updated = await updateTaskItem(task.id, { status: nextStatus });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  const handleDelete = async (taskId: string) => {
    await deleteTaskItem(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  return (
    <AppShell
      title="Task manager"
      subtitle="All extracted and custom action items across your documents"
      actions={
        <Link href="/upload">
          <Button size="sm">Upload new brief</Button>
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(['all', 'pending', 'completed'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-md px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-emerald-700 text-white dark:bg-emerald-600'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            aria-label="Sort tasks"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'deadline' | 'priority')}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs outline-none dark:border-zinc-800 dark:bg-zinc-900"
          >
            <option value="deadline">Sort by deadline</option>
            <option value="priority">Sort by priority</option>
          </select>
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-zinc-100 dark:bg-zinc-900">
            <div />
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center space-y-2">
            <p className="text-sm font-medium">No tasks found</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Upload a brief or adjust your filter to view tasks.
            </p>
          </Card>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((task) => {
              const doc = docMap.get(task.documentId);
              const overdue = isOverdue(task.dueDate, task.status);
              return (
                <Card key={task.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      aria-label="Toggle task completion"
                      onClick={() => handleToggle(task)}
                      className="mt-0.5 text-zinc-400 hover:text-emerald-700 cursor-pointer"
                    >
                      {task.status === 'completed' ? (
                        <CheckSquare className="h-4.5 w-4.5 text-emerald-600" />
                      ) : (
                        <Square className="h-4.5 w-4.5" />
                      )}
                    </button>
                    <div className="min-w-0 space-y-1">
                      <p
                        className={`text-sm font-medium ${
                          task.status === 'completed' ? 'line-through text-zinc-400' : ''
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {doc && (
                          <Link
                            href={`/documents/${doc.id}`}
                            className="text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            {doc.title}
                          </Link>
                        )}
                        <PriorityBadge priority={task.priority} />
                        <VerificationBadge status={task.verificationStatus} />
                        <span
                          className={
                            overdue
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }
                        >
                          {overdue ? 'Overdue · ' : ''}
                          {task.dueDateLabel || formatDateShort(task.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={() => handleDelete(task.id)}
                    className="rounded p-1.5 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
