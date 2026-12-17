'use client';

import { buildDemoSeedBundles } from './demo-data';
import type {
  ConversationMessage,
  DocumentRecord,
  DocumentWorkspaceBundle,
  TaskPriority,
  TaskRecord,
  TaskStatus,
} from './types';

const DEMO_STORAGE_KEY = 'briefdesk_demo_bundles_v1';

export function isDemoModeClient(): boolean {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((c) => c.trim().startsWith('briefdesk_demo=1'));
}

export function loadDemoBundles(): DocumentWorkspaceBundle[] {
  if (typeof window === 'undefined') return [];
  const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
  if (!raw) {
    const seeded = buildDemoSeedBundles();
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
  try {
    const parsed = JSON.parse(raw) as DocumentWorkspaceBundle[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    const seeded = buildDemoSeedBundles();
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
    return seeded;
  }
}

export function saveDemoBundles(bundles: DocumentWorkspaceBundle[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(bundles));
}

export function resetDemoBundles(): DocumentWorkspaceBundle[] {
  const seeded = buildDemoSeedBundles();
  saveDemoBundles(seeded);
  return seeded;
}

export async function enableDemoCookie(): Promise<void> {
  await fetch('/api/auth/demo', { method: 'POST' });
  loadDemoBundles();
}

export async function disableDemoCookie(): Promise<void> {
  await fetch('/api/auth/demo', { method: 'DELETE' });
}

export async function fetchAllDocumentsAndTasks(): Promise<{
  documents: DocumentRecord[];
  tasks: TaskRecord[];
  isDemo: boolean;
}> {
  if (isDemoModeClient()) {
    const bundles = loadDemoBundles();
    return {
      documents: bundles.map((b) => b.document),
      tasks: bundles.flatMap((b) => b.tasks),
      isDemo: true,
    };
  }

  const res = await fetch('/api/documents', { cache: 'no-store' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to load workspace data.');
  }
  const data = await res.json();
  return {
    documents: data.documents ?? [],
    tasks: data.tasks ?? [],
    isDemo: false,
  };
}

export async function fetchDocumentBundle(documentId: string): Promise<{
  bundle: DocumentWorkspaceBundle | null;
  isDemo: boolean;
}> {
  if (isDemoModeClient()) {
    const bundles = loadDemoBundles();
    return {
      bundle: bundles.find((b) => b.document.id === documentId) ?? null,
      isDemo: true,
    };
  }

  const res = await fetch(`/api/documents/${documentId}`, { cache: 'no-store' });
  if (res.status === 404) {
    return { bundle: null, isDemo: false };
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to load document.');
  }
  const data = await res.json();
  return { bundle: data.bundle ?? null, isDemo: false };
}

export async function deleteDocumentById(documentId: string): Promise<void> {
  if (isDemoModeClient()) {
    const bundles = loadDemoBundles().filter((b) => b.document.id !== documentId);
    saveDemoBundles(bundles);
    return;
  }

  const res = await fetch(`/api/documents/${documentId}`, { method: 'DELETE' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to delete document.');
  }
}

export async function createTaskItem(input: {
  documentId: string;
  title: string;
  description?: string | null;
  priority: TaskPriority;
  dueDate?: string | null;
}): Promise<TaskRecord> {
  if (isDemoModeClient()) {
    const bundles = loadDemoBundles();
    const target = bundles.find((b) => b.document.id === input.documentId);
    if (!target) throw new Error('Document not found.');
    const now = new Date().toISOString();
    const newTask: TaskRecord = {
      id: `demo-task-${crypto.randomUUID()}`,
      documentId: input.documentId,
      userId: target.document.userId,
      title: input.title,
      description: input.description ?? null,
      priority: input.priority,
      status: 'pending',
      dueDate: input.dueDate ?? null,
      dueDateLabel: input.dueDate ? input.dueDate.slice(0, 10) : null,
      sourceQuote: null,
      verificationStatus: 'needs_review',
      verificationReason: 'User-created task.',
      position: target.tasks.length,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    target.tasks.push(newTask);
    saveDemoBundles(bundles);
    return newTask;
  }

  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to create task.');
  }
  const data = await res.json();
  return data.task;
}

export async function updateTaskItem(
  taskId: string,
  patch: {
    title?: string;
    description?: string | null;
    priority?: TaskPriority;
    status?: TaskStatus;
    dueDate?: string | null;
  }
): Promise<TaskRecord> {
  if (isDemoModeClient()) {
    const bundles = loadDemoBundles();
    let updated: TaskRecord | null = null;
    const now = new Date().toISOString();
    for (const bundle of bundles) {
      const idx = bundle.tasks.findIndex((t) => t.id === taskId);
      if (idx !== -1) {
        const existing = bundle.tasks[idx];
        updated = {
          ...existing,
          ...patch,
          completedAt:
            patch.status === 'completed'
              ? now
              : patch.status === 'pending'
                ? null
                : existing.completedAt,
          updatedAt: now,
        };
        bundle.tasks[idx] = updated;
        break;
      }
    }
    if (!updated) throw new Error('Task not found.');
    saveDemoBundles(bundles);
    return updated;
  }

  const res = await fetch(`/api/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to update task.');
  }
  const data = await res.json();
  return data.task;
}

export async function deleteTaskItem(taskId: string): Promise<void> {
  if (isDemoModeClient()) {
    const bundles = loadDemoBundles();
    for (const bundle of bundles) {
      bundle.tasks = bundle.tasks.filter((t) => t.id !== taskId);
    }
    saveDemoBundles(bundles);
    return;
  }

  const res = await fetch(`/api/tasks/${taskId}`, { method: 'DELETE' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to delete task.');
  }
}

export async function askDocumentQuestion(
  documentId: string,
  question: string,
  rawText?: string
): Promise<{
  userMessage: ConversationMessage;
  assistantMessage: ConversationMessage;
}> {
  const isDemo = isDemoModeClient();
  const res = await fetch('/api/qa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      documentId,
      question,
      rawText: isDemo ? rawText : undefined,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error ?? 'Failed to answer question.');
  }

  const data = await res.json();
  const now = new Date().toISOString();

  if (isDemo) {
    const bundles = loadDemoBundles();
    const target = bundles.find((b) => b.document.id === documentId);
    const userMessage: ConversationMessage = {
      id: `demo-msg-${crypto.randomUUID()}`,
      documentId,
      userId: target?.document.userId ?? 'demo',
      role: 'user',
      content: question,
      citations: [],
      insufficientContext: false,
      createdAt: now,
    };
    const assistantMessage: ConversationMessage = {
      id: `demo-msg-${crypto.randomUUID()}`,
      documentId,
      userId: target?.document.userId ?? 'demo',
      role: 'assistant',
      content: data.answer,
      citations: data.citations ?? [],
      insufficientContext: Boolean(data.insufficientContext),
      createdAt: now,
    };
    if (target) {
      target.conversations.push(userMessage, assistantMessage);
      saveDemoBundles(bundles);
    }
    return { userMessage, assistantMessage };
  }

  const msgs = (data.messages ?? []) as ConversationMessage[];
  return {
    userMessage: msgs[0],
    assistantMessage: msgs[1],
  };
}
