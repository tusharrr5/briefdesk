'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, FilePlus2, FileText, Search, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Card } from '@/components/ui/primitives';
import { deleteDocumentById, fetchAllDocumentsAndTasks } from '@/lib/client-store';
import type { DocumentRecord, TaskRecord } from '@/lib/types';
import { formatBytes, formatDateShort } from '@/lib/utils';

export default function AllDocumentsPage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAllDocumentsAndTasks()
      .then((res) => {
        setDocuments(res.documents);
        setTasks(res.tasks);
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const set = new Set(documents.map((d) => d.category));
    return ['all', ...Array.from(set)];
  }, [documents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      const matchesCat = categoryFilter === 'all' || d.category === categoryFilter;
      const matchesQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.fileName ?? '').toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [documents, search, categoryFilter]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteDocumentById(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      setTasks((prev) => prev.filter((t) => t.documentId !== id));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell
      title="All documents"
      subtitle="Search, review, and manage your uploaded briefs"
      actions={
        <Link href="/upload">
          <Button size="sm">
            <FilePlus2 className="h-4 w-4" />
            Upload brief
          </Button>
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, filename, or category..."
              className="w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-900"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <Card className="h-40 animate-pulse bg-zinc-100 dark:bg-zinc-900">
            <div />
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="p-10 text-center">
            <FileText className="mx-auto h-8 w-8 text-zinc-400" />
            <p className="mt-3 text-sm font-medium">No matching documents</p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Upload a PDF, TXT file, or paste text to get started.
            </p>
            <Link href="/upload" className="mt-4 inline-block">
              <Button size="sm">Upload brief</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((doc) => {
              const docTasks = tasks.filter((t) => t.documentId === doc.id);
              const doneCount = docTasks.filter((t) => t.status === 'completed').length;
              return (
                <Card key={doc.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {doc.category}
                      </span>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        {formatDateShort(doc.createdAt)}
                      </span>
                    </div>
                    <Link
                      href={`/documents/${doc.id}`}
                      className="block text-base font-semibold tracking-tight hover:text-emerald-700 dark:hover:text-emerald-400"
                    >
                      {doc.title}
                    </Link>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {doc.sourceType.toUpperCase()} · {formatBytes(doc.fileSizeBytes)} ·{' '}
                      {doc.wordCount} words · {doneCount}/{docTasks.length} tasks done
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-zinc-100 pt-3 dark:border-zinc-800">
                    <Link href={`/documents/${doc.id}`}>
                      <Button variant="secondary" size="sm">
                        Open workspace
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    <button
                      type="button"
                      aria-label={`Delete ${doc.title}`}
                      disabled={deletingId === doc.id}
                      onClick={() => handleDelete(doc.id)}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
