import { describe, expect, it } from 'vitest';
import {
  DocumentParseError,
  MAX_FILE_SIZE_BYTES,
  countWords,
  normalizeExtractedText,
  parseUploadedDocument,
  validateDocumentTextLength,
  validateFileMetadata,
} from '@/lib/document-parser';

describe('Document Parser & Validation', () => {
  it('accepts valid PDF and TXT metadata', () => {
    expect(validateFileMetadata('brief.pdf', 'application/pdf', 1024)).toBe('pdf');
    expect(validateFileMetadata('notes.txt', 'text/plain', 512)).toBe('txt');
  });

  it('rejects unsupported file types, empty files, and oversized files', () => {
    expect(() => validateFileMetadata('image.png', 'image/png', 1000)).toThrow(DocumentParseError);
    expect(() => validateFileMetadata('empty.txt', 'text/plain', 0)).toThrow(DocumentParseError);
    expect(() =>
      validateFileMetadata('huge.pdf', 'application/pdf', MAX_FILE_SIZE_BYTES + 1)
    ).toThrow(DocumentParseError);
  });

  it('normalizes whitespace and rejects too-short text', () => {
    expect(normalizeExtractedText('Hello\r\n\r\n\r\nWorld   ')).toBe('Hello\n\nWorld');
    expect(countWords('one two three')).toBe(3);
    expect(() => validateDocumentTextLength('Too short')).toThrow(DocumentParseError);
  });

  it('parses valid TXT File objects', async () => {
    const file = new File(
      ['Assignment 8 Brief: Build Briefdesk and submit by December 18, 2026.'],
      'assignment.txt',
      { type: 'text/plain' }
    );
    const parsed = await parseUploadedDocument(file);
    expect(parsed.sourceType).toBe('txt');
    expect(parsed.wordCount).toBeGreaterThan(5);
    expect(parsed.rawText).toContain('Build Briefdesk');
  });

  it('fails gracefully on corrupted PDF bytes', async () => {
    const corrupted = new File(['not-a-real-pdf-binary'], 'broken.pdf', {
      type: 'application/pdf',
    });
    await expect(parseUploadedDocument(corrupted)).rejects.toThrow(DocumentParseError);
  });
});
