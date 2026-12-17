import { z } from 'zod';

export const SourcedTextItemSchema = z.object({
  text: z.string().min(1),
  sourceQuote: z.string().default(''),
});

export const DateItemSchema = z.object({
  label: z.string().min(1),
  dateIso: z.string().nullable().default(null),
  rawDateText: z.string().default(''),
  sourceQuote: z.string().default(''),
});

export const ExtractedTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(''),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  dueDateIso: z.string().nullable().default(null),
  dueDateLabel: z.string().nullable().default(null),
  sourceQuote: z.string().default(''),
  isAmbiguous: z.boolean().optional().default(false),
  ambiguityNote: z.string().optional().default(''),
});

export const ExtractedDocumentPlanSchema = z.object({
  documentTitle: z.string().min(1),
  documentCategory: z.string().min(1).default('General'),
  executiveSummary: z.string().min(1),
  keyInformation: z.array(SourcedTextItemSchema).default([]),
  importantDates: z.array(DateItemSchema).default([]),
  deadlines: z.array(DateItemSchema).default([]),
  requiredTasks: z.array(ExtractedTaskSchema).default([]),
  eligibilityCriteria: z.array(SourcedTextItemSchema).default([]),
  deliverables: z.array(SourcedTextItemSchema).default([]),
  submissionInstructions: z.array(SourcedTextItemSchema).default([]),
  relevantLinks: z
    .array(
      z.object({
        url: z.string().min(1),
        context: z.string().default(''),
        sourceQuote: z.string().default(''),
      })
    )
    .default([]),
  ambiguousRequirements: z
    .array(
      z.object({
        item: z.string().min(1),
        reason: z.string().min(1),
        sourceQuote: z.string().default(''),
      })
    )
    .default([]),
});

export const QaModelResponseSchema = z.object({
  answer: z.string().min(1),
  citations: z.array(z.string()).default([]),
  insufficientContext: z.boolean().default(false),
});

export const TaskCreateSchema = z.object({
  documentId: z.string().min(1),
  title: z.string().trim().min(1).max(240),
  description: z.string().trim().max(2000).optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  dueDate: z.string().nullable().optional(),
  dueDateLabel: z.string().max(120).nullable().optional(),
});

export const TaskPatchSchema = z.object({
  title: z.string().trim().min(1).max(240).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  status: z.enum(['pending', 'completed']).optional(),
  dueDate: z.string().nullable().optional(),
  dueDateLabel: z.string().max(120).nullable().optional(),
});

export const QaRequestSchema = z.object({
  documentId: z.string().min(1),
  question: z.string().trim().min(2).max(1000),
});
