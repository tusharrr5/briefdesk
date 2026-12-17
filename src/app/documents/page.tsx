'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, FilePlus2, FileText, Search, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Surface } from '@/components/ui/primitives';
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
      title="Documents"
      subtitle="Search, review, and manage your uploaded briefs"
      actions={
        <Link href="/upload">
          <Button size="sm">
            <FilePlus2 className="h-3.5 w-3.5" />
            New Document
          </Button>
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, filename, or category..."
              className="w-full rounded-md border border-border bg-surface pl-8 pr-3 py-1.5 text-[13px] text-fg outline-none focus:border-accent"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-fg outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All categories' : cat}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="h-44 animate-pulse rounded-lg border border-border bg-surface" />
        ) : filtered.length === 0 ? (
          <Surface className="p-10 text-center space-y-2">
            <FileText className="mx-auto h-6 w-6 text-muted" />
            <p className="text-sm font-medium text-fg">No matching documents</p>
            <p className="text-xs text-muted">
              Upload a PDF, TXT file, or paste text to get started.
            </p>
            <Link href="/upload" className="inline-block pt-1">
              <Button size="sm">New Document</Button>
            </Link>
          </Surface>
        ) : (
          <Surface className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-border text-[11px] font-medium text-muted">
                  <th className="px-4 py-2.5 font-medium">Title</th>
                  <th className="px-3 py-2.5 font-medium">Category</th>
                  <th className="hidden sm:table-cell px-3 py-2.5 font-medium">Source</th>
                  <th className="px-3 py-2.5 font-medium">Tasks</th>
                  <th className="hidden md:table-cell px-3 py-2.5 font-medium">Created</th>
                  <th className="w-14 px-3 py-2.5 text-right font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((doc) => {
                  const docTasks = tasks.filter((t) => t.documentId === doc.id);
                  const doneCount = docTasks.filter((t) => t.status === 'completed').length;
                  return (
                    <tr key={doc.id} className="hover:bg-elevated/40 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-fg">
                        <Link
                          href={`/documents/${doc.id}`}
                          className="inline-flex items-center gap-1.5 hover:text-accent"
                        >
                          <span className="truncate max-w-[300px]">{doc.title}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-muted shrink-0" />
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted">{doc.category}</td>
                      <td className="hidden sm:table-cell px-3 py-2.5 font-mono text-[11px] text-muted">
                        {doc.sourceType.toUpperCase()} · {formatBytes(doc.fileSizeBytes)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-muted">
                        {doneCount}/{docTasks.length}
                      </td>
                      <td className="hidden md:table-cell px-3 py-2.5 font-mono text-xs text-muted">
                        {formatDateShort(doc.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          aria-label={`Delete ${doc.title}`}
                          disabled={deletingId === doc.id}
                          onClick={() => handleDelete(doc.id)}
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
