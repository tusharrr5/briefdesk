'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  FileCheck2,
  FileText,
  Loader2,
  Sparkles,
  UploadCloud,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Card } from '@/components/ui/primitives';
import { formatBytes } from '@/lib/utils';
import { isDemoModeClient, loadDemoBundles, saveDemoBundles } from '@/lib/client-store';
import type { DocumentWorkspaceBundle } from '@/lib/types';

const MAX_BYTES = 10 * 1024 * 1024;

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [stageLabel, setStageLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const validateAndSelectFile = (file: File) => {
    setError(null);
    const lower = file.name.toLowerCase();
    const validType =
      file.type === 'application/pdf' ||
      file.type === 'text/plain' ||
      lower.endsWith('.pdf') ||
      lower.endsWith('.txt');

    if (!validType) {
      setError('Unsupported file format. Please select a PDF (.pdf) or plain text (.txt) file.');
      return;
    }
    if (file.size <= 0) {
      setError('The selected file is empty.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`File size (${formatBytes(file.size)}) exceeds the 10 MB limit.`);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setMode('file');
      validateAndSelectFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'file' && !selectedFile) {
      setError('Please select a PDF or TXT file to analyze.');
      return;
    }
    if (mode === 'text' && pastedText.trim().length < 20) {
      setError('Please paste at least 20 characters of document text.');
      return;
    }

    setSubmitting(true);
    setStageLabel('Extracting text and running AI intelligence engine...');

    try {
      const formData = new FormData();
      if (customTitle.trim()) formData.append('title', customTitle.trim());
      if (mode === 'file' && selectedFile) {
        formData.append('file', selectedFile);
      } else {
        formData.append('pastedText', pastedText);
      }

      const res = await fetch('/api/documents/analyze', {
        method: 'POST',
        body: formData,
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error ?? 'Document analysis failed.');
      }

      const bundle = payload.bundle as DocumentWorkspaceBundle;
      if (payload.mode === 'demo' || isDemoModeClient()) {
        const existing = loadDemoBundles();
        saveDemoBundles([bundle, ...existing]);
      }

      setStageLabel('Opening verified workspace...');
      router.push(`/documents/${bundle.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze document.');
    } finally {
      setSubmitting(false);
      setStageLabel('');
    }
  };

  return (
    <AppShell
      title="Upload brief"
      subtitle="Ingest a PDF, TXT file, or pasted document to extract verified tasks and deadlines"
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Source Tabs */}
            <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => {
                  setMode('file');
                  setError(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'file'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Upload PDF / TXT
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('text');
                  setError(null);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'text'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Paste text
              </button>
            </div>

            {/* Optional Custom Title */}
            <div className="space-y-1.5">
              <label
                htmlFor="customTitle"
                className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Document title (optional — auto-detected if left blank)
              </label>
              <input
                id="customTitle"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., CS401 Final Project Rubric"
                className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>

            {mode === 'file' ? (
              <div className="space-y-3">
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors cursor-pointer ${
                    dragActive
                      ? 'border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700'
                  }`}
                >
                  <UploadCloud className="h-8 w-8 text-zinc-400" />
                  <p className="mt-3 text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Drag and drop your file here, or click to browse
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Supports PDF (.pdf) and Plain Text (.txt) up to 10 MB
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) validateAndSelectFile(file);
                    }}
                  />
                </div>

                {selectedFile && (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          {formatBytes(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove selected file"
                      onClick={() => setSelectedFile(null)}
                      className="rounded p-1 text-zinc-500 hover:bg-zinc-200/60 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="pastedText"
                  className="block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Paste document text
                </label>
                <textarea
                  id="pastedText"
                  rows={10}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste an assignment brief, college notice, hackathon rules, or internship description..."
                  className="w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm outline-none focus:border-emerald-600 dark:border-zinc-800 dark:bg-zinc-900 font-mono text-xs leading-relaxed"
                />
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {pastedText.trim().length} characters
                </p>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <FileText className="h-3.5 w-3.5" />
                <span>Deterministic quote verification runs automatically</span>
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Extract Action Plan
                  </>
                )}
              </Button>
            </div>

            {submitting && stageLabel && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                {stageLabel}
              </p>
            )}
          </form>
        </Card>
      </div>
    </AppShell>
  );
}
