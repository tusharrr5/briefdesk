import { extractText } from 'unpdf';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MIN_DOCUMENT_CHARS = 20;
export const MAX_DOCUMENT_CHARS = 150_000;

export class DocumentParseError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'DocumentParseError';
    this.statusCode = statusCode;
  }
}

export function normalizeExtractedText(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function validateFileMetadata(fileName: string, mimeType: string, sizeBytes: number): 'pdf' | 'txt' {
  if (sizeBytes <= 0) {
    throw new DocumentParseError('The uploaded file is empty.');
  }
  if (sizeBytes > MAX_FILE_SIZE_BYTES) {
    throw new DocumentParseError('File exceeds the 10 MB size limit.');
  }

  const lowerName = fileName.toLowerCase();
  const isPdf = mimeType === 'application/pdf' || lowerName.endsWith('.pdf');
  const isTxt = mimeType === 'text/plain' || lowerName.endsWith('.txt');

  if (!isPdf && !isTxt) {
    throw new DocumentParseError('Unsupported file type. Please upload a PDF (.pdf) or plain text (.txt) file.');
  }

  return isPdf ? 'pdf' : 'txt';
}

export async function parseUploadedDocument(file: File): Promise<{
  sourceType: 'pdf' | 'txt';
  rawText: string;
  wordCount: number;
  pageCount?: number;
}> {
  const sourceType = validateFileMetadata(file.name, file.type, file.size);

  if (sourceType === 'txt') {
    const text = normalizeExtractedText(await file.text());
    validateDocumentTextLength(text);
    return {
      sourceType: 'txt',
      rawText: text.slice(0, MAX_DOCUMENT_CHARS),
      wordCount: countWords(text),
    };
  }

  try {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const result = await extractText(bytes, { mergePages: true });
    const raw = Array.isArray(result.text) ? result.text.join('\n\n') : String(result.text ?? '');
    const cleaned = normalizeExtractedText(raw);

    if (cleaned.length < MIN_DOCUMENT_CHARS) {
      throw new DocumentParseError(
        'No readable text could be extracted from this PDF. It may be a scanned image-only PDF or password-protected.',
        422
      );
    }

    const bounded = cleaned.slice(0, MAX_DOCUMENT_CHARS);
    return {
      sourceType: 'pdf',
      rawText: bounded,
      wordCount: countWords(bounded),
      pageCount: result.totalPages,
    };
  } catch (err) {
    if (err instanceof DocumentParseError) {
      throw err;
    }
    throw new DocumentParseError(
      'Unable to parse the PDF file. Please verify the file is not corrupted or encrypted.',
      422
    );
  }
}

export function validateDocumentTextLength(text: string): string {
  const cleaned = normalizeExtractedText(text);
  if (cleaned.length < MIN_DOCUMENT_CHARS) {
    throw new DocumentParseError(
      `Document text is too short (${cleaned.length} characters). Provide at least ${MIN_DOCUMENT_CHARS} characters.`
    );
  }
  return cleaned.slice(0, MAX_DOCUMENT_CHARS);
}
