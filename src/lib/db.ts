import type {
  ConversationMessage,
  DocumentAnalysisRecord,
  DocumentRecord,
  TaskRecord,
} from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function mapDocumentRow(row: any): DocumentRecord {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    category: row.category,
    sourceType: row.source_type,
    fileName: row.file_name,
    fileSizeBytes: row.file_size_bytes,
    rawText: row.raw_text,
    wordCount: row.word_count,
    status: row.status,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAnalysisRow(row: any): DocumentAnalysisRecord {
  return {
    id: row.id,
    documentId: row.document_id,
    userId: row.user_id,
    executiveSummary: row.executive_summary,
    keyInformation: row.key_information ?? [],
    importantDates: row.important_dates ?? [],
    deadlines: row.deadlines ?? [],
    eligibilityCriteria: row.eligibility_criteria ?? [],
    deliverables: row.deliverables ?? [],
    submissionInstructions: row.submission_instructions ?? [],
    relevantLinks: row.relevant_links ?? [],
    ambiguousRequirements: row.ambiguous_requirements ?? [],
    verificationSummary: row.verification_summary ?? {
      totalChecked: 0,
      verifiedCount: 0,
      partialCount: 0,
      needsReviewCount: 0,
      unverifiedCount: 0,
      disclaimer: '',
    },
    modelName: row.model_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTaskRow(row: any): TaskRecord {
  return {
    id: row.id,
    documentId: row.document_id,
    userId: row.user_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    dueDate: row.due_date,
    dueDateLabel: row.due_date_label,
    sourceQuote: row.source_quote,
    verificationStatus: row.verification_status,
    verificationReason: row.verification_reason,
    position: row.position ?? 0,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapConversationRow(row: any): ConversationMessage {
  return {
    id: row.id,
    documentId: row.document_id,
    userId: row.user_id,
    role: row.role,
    content: row.content,
    citations: row.citations ?? [],
    insufficientContext: Boolean(row.insufficient_context),
    createdAt: row.created_at,
  };
}
