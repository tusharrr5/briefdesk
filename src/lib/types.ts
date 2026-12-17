export type DocumentSourceType = 'pdf' | 'txt' | 'pasted';
export type DocumentStatus = 'processing' | 'ready' | 'failed';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'pending' | 'completed';
export type VerificationStatus = 'verified' | 'partial' | 'unverified' | 'needs_review';

export interface SourcedTextItem {
  text: string;
  sourceQuote: string;
  verificationStatus?: VerificationStatus;
  verificationReason?: string;
}

export interface DateItem {
  label: string;
  dateIso: string | null;
  rawDateText: string;
  sourceQuote: string;
  verificationStatus?: VerificationStatus;
  verificationReason?: string;
}

export interface ExtractedTaskInput {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDateIso: string | null;
  dueDateLabel: string | null;
  sourceQuote: string;
  isAmbiguous?: boolean;
  ambiguityNote?: string;
}

export interface VerificationSummary {
  totalChecked: number;
  verifiedCount: number;
  partialCount: number;
  needsReviewCount: number;
  unverifiedCount: number;
  disclaimer: string;
}

export interface ExtractedDocumentPlan {
  documentTitle: string;
  documentCategory: string;
  executiveSummary: string;
  keyInformation: SourcedTextItem[];
  importantDates: DateItem[];
  deadlines: DateItem[];
  requiredTasks: ExtractedTaskInput[];
  eligibilityCriteria: SourcedTextItem[];
  deliverables: SourcedTextItem[];
  submissionInstructions: SourcedTextItem[];
  relevantLinks: Array<{ url: string; context: string; sourceQuote: string }>;
  ambiguousRequirements: Array<{ item: string; reason: string; sourceQuote: string }>;
}

export interface DocumentRecord {
  id: string;
  userId: string;
  title: string;
  category: string;
  sourceType: DocumentSourceType;
  fileName: string | null;
  fileSizeBytes: number;
  rawText: string;
  wordCount: number;
  status: DocumentStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentAnalysisRecord {
  id: string;
  documentId: string;
  userId: string;
  executiveSummary: string;
  keyInformation: SourcedTextItem[];
  importantDates: DateItem[];
  deadlines: DateItem[];
  eligibilityCriteria: SourcedTextItem[];
  deliverables: SourcedTextItem[];
  submissionInstructions: SourcedTextItem[];
  relevantLinks: Array<{ url: string; context: string; sourceQuote: string; verificationStatus?: VerificationStatus }>;
  ambiguousRequirements: Array<{ item: string; reason: string; sourceQuote: string }>;
  verificationSummary: VerificationSummary;
  modelName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRecord {
  id: string;
  documentId: string;
  userId: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  dueDateLabel: string | null;
  sourceQuote: string | null;
  verificationStatus: VerificationStatus;
  verificationReason: string | null;
  position: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationMessage {
  id: string;
  documentId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  citations: Array<{ quote: string; verificationStatus: VerificationStatus }>;
  insufficientContext: boolean;
  createdAt: string;
}

export interface DocumentWorkspaceBundle {
  document: DocumentRecord;
  analysis: DocumentAnalysisRecord | null;
  tasks: TaskRecord[];
  conversations: ConversationMessage[];
}
