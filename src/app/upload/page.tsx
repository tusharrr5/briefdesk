'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  FileCheck2,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/app-shell';
import { Button, Surface } from '@/components/ui/primitives';
import { formatBytes } from '@/lib/utils';
import { isDemoModeClient, loadDemoBundles, saveDemoBundles } from '@/lib/client-store';
import type { DocumentWorkspaceBundle } from '@/lib/types';

const MAX_BYTES = 10 * 1024 * 1024;
type ProcessingStage = 'idle' | 'uploading' | 'analyzing' | 'redirecting';

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<'file' | 'text'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [stage, setStage] = useState<ProcessingStage>('idle');
  const [error, setError] = useState<string | null>(null);

  const submitting = stage !== 'idle';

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

    try {
      setStage('uploading');
      const formData = new FormData();
      if (customTitle.trim()) formData.append('title', customTitle.trim());
      if (mode === 'file' && selectedFile) {
        formData.append('file', selectedFile);
      } else {
        formData.append('pastedText', pastedText);
      }

      setStage('analyzing');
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

      setStage('redirecting');
      router.push(`/documents/${bundle.document.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze document.');
      setStage('idle');
    }
  };

  return (
    <AppShell
      title="New Document"
      subtitle="Upload a PDF, TXT file, or paste text to extract verified tasks and deadlines"
    >
      <div className="mx-auto max-w-2xl space-y-5">
        <Surface className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Mode Switcher */}
            <div className="flex items-center justify-between gap-4 border-b border-border pb-3">
              <div className="inline-flex rounded-md border border-border bg-bg p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('file');
                    setError(null);
                  }}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'file'
                      ? 'bg-surface text-fg border border-border/60'
                      : 'text-muted hover:text-fg'
                  }`}
                >
                  Upload file
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('text');
                    setError(null);
                  }}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'text'
                      ? 'bg-surface text-fg border border-border/60'
                      : 'text-muted hover:text-fg'
                  }`}
                >
                  Paste text
                </button>
              </div>
              <span className="text-[11px] font-mono text-muted">
                PDF / TXT · Max 10 MB
              </span>
            </div>

            {/* Optional Custom Title */}
            <div className="space-y-1.5">
              <label htmlFor="customTitle" className="block text-xs font-medium text-fg">
                Document title <span className="text-muted font-normal">(optional)</span>
              </label>
              <input
                id="customTitle"
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., CS401 Final Project Rubric"
                className="w-full rounded-md border border-border bg-bg px-3 py-2 text-[13px] text-fg outline-none focus:border-accent"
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
                  className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors cursor-pointer ${
                    dragActive
                      ? 'border-accent bg-accent-soft'
                      : 'border-border hover:border-muted bg-bg/50'
                  }`}
                >
                  <UploadCloud className="h-7 w-7 text-muted" />
                  <p className="mt-3 text-[13px] font-medium text-fg">
                    Drop your document here, or click to browse
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Text-based PDF (.pdf) or Plain Text (.txt) up to 10 MB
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
                  <div className="flex items-center justify-between rounded-md border border-border bg-elevated/60 px-3 py-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileCheck2 className="h-4 w-4 shrink-0 text-accent" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-fg">
                          {selectedFile.name}
                        </p>
                        <p className="text-[11px] font-mono text-muted">
                          {formatBytes(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Remove selected file"
                      onClick={() => setSelectedFile(null)}
                      className="rounded p-1 text-muted hover:bg-elevated hover:text-fg cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="pastedText" className="block text-xs font-medium text-fg">
                  Document text
                </label>
                <textarea
                  id="pastedText"
                  rows={10}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste an assignment brief, college notice, hackathon rules, or internship description..."
                  className="w-full rounded-md border border-border bg-bg p-3 font-mono text-xs leading-relaxed text-fg outline-none focus:border-accent"
                />
                <p className="text-[11px] font-mono text-muted">
                  {pastedText.trim().length} / 20 min characters
                </p>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50/70 p-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Real Multi-Stage Processing Indicator */}
            {submitting && (
              <div className="rounded-md border border-border bg-elevated/50 p-3 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  {stage === 'uploading' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-accent" />
                  )}
                  <span className={stage === 'uploading' ? 'text-fg font-medium' : 'text-muted'}>
                    1. Validating &amp; uploading document
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {stage === 'analyzing' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  ) : stage === 'redirecting' ? (
                    <Check className="h-3.5 w-3.5 text-accent" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full border border-border inline-block" />
                  )}
                  <span className={stage === 'analyzing' ? 'text-fg font-medium' : 'text-muted'}>
                    2. Parsing text, running AI extraction &amp; verifying quotations
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {stage === 'redirecting' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  ) : (
                    <span className="h-3.5 w-3.5 rounded-full border border-border inline-block" />
                  )}
                  <span className={stage === 'redirecting' ? 'text-fg font-medium' : 'text-muted'}>
                    3. Opening verified workspace
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Processing...' : 'Extract Action Plan'}
              </Button>
            </div>
          </form>
        </Surface>
      </div>
    </AppShell>
  );
}
