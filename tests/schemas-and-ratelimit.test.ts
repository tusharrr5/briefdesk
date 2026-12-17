import { describe, expect, it } from 'vitest';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  ExtractedDocumentPlanSchema,
  QaRequestSchema,
  TaskCreateSchema,
  TaskPatchSchema,
} from '@/lib/schemas';

describe('Schemas & Rate Limiter', () => {
  it('validates extracted AI plan payloads', () => {
    const valid = ExtractedDocumentPlanSchema.safeParse({
      documentTitle: 'Test Brief',
      documentCategory: 'Assignment',
      executiveSummary: 'Build a web app.',
      requiredTasks: [
        {
          title: 'Write tests',
          priority: 'high',
          dueDateIso: null,
          sourceQuote: 'Students must write tests.',
        },
      ],
    });
    expect(valid.success).toBe(true);
  });

  it('rejects invalid task creation or Q&A payloads', () => {
    expect(TaskCreateSchema.safeParse({ documentId: '', title: '' }).success).toBe(false);
    expect(TaskPatchSchema.safeParse({ priority: 'invalid' }).success).toBe(false);
    expect(QaRequestSchema.safeParse({ documentId: 'doc-1', question: 'a' }).success).toBe(false);
  });

  it('enforces sliding-window rate limits', () => {
    const key = `test-bucket-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 10_000);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });
});
