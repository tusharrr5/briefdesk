'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckSquare, Pencil, Plus, Square, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, PriorityBadge, Surface, VerificationBadge } from '@/components/ui/primitives';
import {
  createTaskItem,
  deleteTaskItem,
  fetchAllDocumentsAndTasks,
  updateTaskItem,
} from '@/lib/client-store';
import type { DocumentRecord, TaskPriority, TaskRecord } from '@/lib/types';
import { formatDateShort, isOverdue } from '@/lib/utils';

type TaskFilterTab = 'all' | 'upcoming' | 'overdue' | 'completed';

export default function TaskManagerPage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [tab, setTab] = useState<TaskFilterTab>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [sortBy, setSortBy] = useState<'deadline' | 'priority'>('deadline');
  const [loading, setLoading] = useState(true);

  // Quick add task
  const [newDocId, setNewDocId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('medium');
  const [newDue, setNewDue] = useState('');
  const [adding, setAdding] = useState(false);

  // Inline edit
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<TaskPriority>('medium');

  useEffect(() => {
    fetchAllDocumentsAndTasks()
      .then((res) => {
        setDocuments(res.documents);
        setTasks(res.tasks);
        if (res.documents[0]) {
          setNewDocId(res.documents[0].id);
        }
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
      .filter((t) => {
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (tab === 'completed') return t.status === 'completed';
        if (tab === 'overdue') return isOverdue(t.dueDate, t.status);
        if (tab === 'upcoming') {
          return t.status === 'pending' && Boolean(t.dueDate) && !isOverdue(t.dueDate, t.status);
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status && tab === 'all') return a.status === 'pending' ? -1 : 1;
        if (sortBy === 'priority') {
          return priorityRank[a.priority] - priorityRank[b.priority];
        }
        if (a.dueDate && b.dueDate) return Date.parse(a.dueDate) - Date.parse(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return 0;
      });
  }, [tasks, tab, priorityFilter, sortBy]);

  const handleToggle = async (task: TaskRecord) => {
    const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
    const updated = await updateTaskItem(task.id, { status: nextStatus });
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocId || !newTitle.trim()) return;
    setAdding(true);
    try {
      const created = await createTaskItem({
        documentId: newDocId,
        title: newTitle.trim(),
        priority: newPriority,
        dueDate: newDue ? new Date(newDue).toISOString() : null,
      });
      setTasks((prev) => [created, ...prev]);
      setNewTitle('');
      setNewDue('');
    } finally {
      setAdding(false);
    }
  };

  const handleSaveEdit = async (taskId: string) => {
    if (!editTitle.trim()) return;
    const updated = await updateTaskItem(taskId, {
      title: editTitle.trim(),
      priority: editPriority,
    });
    setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
    setEditingId(null);
  };

  const handleDelete = async (taskId: string) => {
    await deleteTaskItem(taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  return (
    <AppShell
      title="Tasks"
      subtitle="All extracted and custom action items across your documents"
      actions={
        <Link href="/upload">
          <Button size="sm">New Document</Button>
        </Link>
      }
    >
      <div className="space-y-4">
        {/* Filter & Sort Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-md border border-border bg-surface p-0.5">
            {(['all', 'upcoming', 'overdue', 'completed'] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`rounded px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  tab === item
                    ? 'bg-elevated text-fg'
                    : 'text-muted hover:text-fg'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none"
            >
              <option value="all">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'deadline' | 'priority')}
              className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-fg outline-none"
            >
              <option value="deadline">Sort: Deadline</option>
              <option value="priority">Sort: Priority</option>
            </select>
          </div>
        </div>

        {/* Inline Quick-Add */}
        {documents.length > 0 && (
          <Surface className="p-3">
            <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Add a task..."
                className="flex-1 min-w-[180px] rounded-md border border-border bg-bg px-3 py-1.5 text-[13px] text-fg outline-none focus:border-accent"
              />
              <select
                aria-label="Target document"
                value={newDocId}
                onChange={(e) => setNewDocId(e.target.value)}
                className="max-w-[190px] rounded-md border border-border bg-bg px-2.5 py-1.5 text-xs text-fg outline-none"
              >
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Priority"
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="rounded-md border border-border bg-bg px-2.5 py-1.5 text-xs text-fg outline-none"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <input
                type="date"
                aria-label="Due date"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="rounded-md border border-border bg-bg px-2.5 py-1.5 text-xs text-fg outline-none"
              />
              <Button type="submit" size="sm" disabled={adding || !newTitle.trim()}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </form>
          </Surface>
        )}

        {/* Compact Task Table/List */}
        {loading ? (
          <div className="h-44 animate-pulse rounded-lg border border-border bg-surface" />
        ) : filtered.length === 0 ? (
          <Surface className="p-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-fg">No tasks match this view</p>
            <p className="text-xs text-muted">
              Switch filters or upload a new document to generate action items.
            </p>
          </Surface>
        ) : (
          <Surface className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11px] font-medium text-muted">
                  <th className="w-10 px-4 py-2.5" />
                  <th className="px-2 py-2.5 font-medium">Task</th>
                  <th className="hidden md:table-cell px-3 py-2.5 font-medium">Document</th>
                  <th className="px-3 py-2.5 font-medium">Priority</th>
                  <th className="hidden sm:table-cell px-3 py-2.5 font-medium">Evidence</th>
                  <th className="px-3 py-2.5 font-medium">Due</th>
                  <th className="w-20 px-3 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((task) => {
                  const doc = docMap.get(task.documentId);
                  const overdue = isOverdue(task.dueDate, task.status);
                  const isEditing = editingId === task.id;
                  return (
                    <tr key={task.id} className="hover:bg-elevated/40 transition-colors">
                      <td className="px-4 py-2.5 align-middle">
                        <button
                          type="button"
                          aria-label="Toggle task completion"
                          onClick={() => handleToggle(task)}
                          className="text-muted hover:text-accent cursor-pointer block"
                        >
                          {task.status === 'completed' ? (
                            <CheckSquare className="h-4 w-4 text-accent" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </td>
                      <td className="px-2 py-2.5 align-middle">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="w-full rounded border border-border bg-bg px-2 py-1 text-xs text-fg"
                            />
                            <Button size="xs" onClick={() => handleSaveEdit(task.id)}>
                              Save
                            </Button>
                            <Button variant="ghost" size="xs" onClick={() => setEditingId(null)}>
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <span
                            className={`font-medium ${
                              task.status === 'completed' ? 'line-through text-muted' : 'text-fg'
                            }`}
                          >
                            {task.title}
                          </span>
                        )}
                      </td>
                      <td className="hidden md:table-cell px-3 py-2.5 align-middle text-xs">
                        {doc && (
                          <Link
                            href={`/documents/${doc.id}`}
                            className="text-muted hover:text-accent truncate max-w-[180px] inline-block"
                          >
                            {doc.title}
                          </Link>
                        )}
                      </td>
                      <td className="px-3 py-2.5 align-middle">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="hidden sm:table-cell px-3 py-2.5 align-middle">
                        <VerificationBadge status={task.verificationStatus} compact />
                      </td>
                      <td className="px-3 py-2.5 align-middle font-mono text-[11px] whitespace-nowrap">
                        <span
                          className={
                            overdue ? 'text-red-600 dark:text-red-400 font-medium' : 'text-muted'
                          }
                        >
                          {overdue ? 'Overdue · ' : ''}
                          {task.dueDateLabel || formatDateShort(task.dueDate)}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 align-middle text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label="Edit task"
                          onClick={() => {
                            setEditingId(task.id);
                            setEditTitle(task.title);
                            setEditPriority(task.priority);
                          }}
                          className="rounded p-1 text-muted hover:bg-elevated hover:text-fg cursor-pointer mr-1"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete task"
                          onClick={() => handleDelete(task.id)}
                          className="rounded p-1 text-muted hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Surface>
        )}
      </div>
    </AppShell>
  );
}
