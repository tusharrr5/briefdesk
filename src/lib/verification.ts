import type {
  DateItem,
  ExtractedDocumentPlan,
  ExtractedTaskInput,
  SourcedTextItem,
  VerificationStatus,
  VerificationSummary,
} from './types';

export interface QuoteVerificationResult {
  status: VerificationStatus;
  reason: string;
}

const DATE_SIGNAL_REGEX =
  /\b(\d{4}|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}:\d{2}|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|today|tomorrow|eod|midnight|noon)\b/i;

export function normalizeForComparison(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeAlphaNum(text: string): string[] {
  return normalizeForComparison(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 2);
}

export function hasExplicitDateSignal(text: string): boolean {
  return DATE_SIGNAL_REGEX.test(text);
}

export function sanitizeIsoDate(dateIso: string | null | undefined): string | null {
  if (!dateIso) return null;
  const trimmed = dateIso.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

export function verifyQuotation(quote: string, sourceText: string): QuoteVerificationResult {
  const normalizedQuote = normalizeForComparison(quote);
  if (!normalizedQuote || normalizedQuote.length < 6) {
    return {
      status: 'unverified',
      reason: 'No supporting source quotation was provided.',
    };
  }

  const normalizedSource = normalizeForComparison(sourceText);
  if (!normalizedSource) {
    return {
      status: 'unverified',
      reason: 'Source document text is empty.',
    };
  }

  if (normalizedSource.includes(normalizedQuote)) {
    return {
      status: 'verified',
      reason: 'Exact quotation matched in extracted document text.',
    };
  }

  // Fallback: check ordered token window overlap for minor OCR/PDF line-break artifacts
  const quoteTokens = tokenizeAlphaNum(normalizedQuote);
  const sourceTokens = tokenizeAlphaNum(normalizedSource);

  if (quoteTokens.length >= 3 && sourceTokens.length >= quoteTokens.length) {
    const windowSize = Math.min(sourceTokens.length, quoteTokens.length * 2 + 4);
    const quoteSet = new Set(quoteTokens);
    let bestOverlap = 0;

    for (let i = 0; i <= sourceTokens.length - quoteTokens.length; i++) {
      const slice = sourceTokens.slice(i, i + windowSize);
      const sliceSet = new Set(slice);
      let hits = 0;
      for (const token of quoteSet) {
        if (sliceSet.has(token)) hits++;
      }
      const ratio = hits / quoteSet.size;
      if (ratio > bestOverlap) {
        bestOverlap = ratio;
      }
      if (bestOverlap >= 0.85) break;
    }

    if (bestOverlap >= 0.75) {
      return {
        status: 'partial',
        reason: `Close phrasing matched (${Math.round(bestOverlap * 100)}% token overlap); verify exact wording.`,
      };
    }
  }

  return {
    status: 'unverified',
    reason: 'Quotation not found in extracted document text. Flagged for manual review.',
  };
}

function verifySourcedList(items: SourcedTextItem[], sourceText: string): SourcedTextItem[] {
  return items.map((item) => {
    const check = verifyQuotation(item.sourceQuote, sourceText);
    return {
      ...item,
      verificationStatus: check.status,
      verificationReason: check.reason,
    };
  });
}

function verifyDateList(items: DateItem[], sourceText: string): DateItem[] {
  return items.map((item) => {
    const check = verifyQuotation(item.sourceQuote, sourceText);
    const sanitizedIso = sanitizeIsoDate(item.dateIso);
    const dateGrounded = hasExplicitDateSignal(item.sourceQuote);

    if (sanitizedIso && (!dateGrounded || check.status === 'unverified')) {
      return {
        ...item,
        dateIso: null,
        verificationStatus: 'needs_review',
        verificationReason:
          'Date could not be deterministically grounded in the source quotation; cleared to avoid fabricated deadlines.',
      };
    }

    return {
      ...item,
      dateIso: sanitizedIso,
      verificationStatus: check.status,
      verificationReason: check.reason,
    };
  });
}

export interface VerifiedTaskResult extends ExtractedTaskInput {
  verificationStatus: VerificationStatus;
  verificationReason: string;
}

export interface VerifiedPlanResult {
  plan: Omit<ExtractedDocumentPlan, 'requiredTasks'> & {
    requiredTasks: VerifiedTaskResult[];
  };
  summary: VerificationSummary;
}

export function verifyExtractedPlan(
  plan: ExtractedDocumentPlan,
  sourceText: string
): VerifiedPlanResult {
  const normalizedSource = normalizeForComparison(sourceText);

  const verifiedTasks: VerifiedTaskResult[] = plan.requiredTasks.map((task) => {
    const check = verifyQuotation(task.sourceQuote, sourceText);
    const sanitizedIso = sanitizeIsoDate(task.dueDateIso);
    const dateGrounded = hasExplicitDateSignal(task.sourceQuote);

    if (task.isAmbiguous) {
      return {
        ...task,
        dueDateIso: sanitizedIso && dateGrounded ? sanitizedIso : null,
        verificationStatus: 'needs_review',
        verificationReason: task.ambiguityNote || 'Marked as ambiguous in document analysis.',
      };
    }

    if (sanitizedIso && (!dateGrounded || check.status === 'unverified')) {
      return {
        ...task,
        dueDateIso: null,
        verificationStatus: 'needs_review',
        verificationReason:
          'Proposed deadline lacked a verifiable date quotation in the source text and was cleared for review.',
      };
    }

    return {
      ...task,
      dueDateIso: sanitizedIso,
      verificationStatus: check.status === 'unverified' ? 'needs_review' : check.status,
      verificationReason: check.reason,
    };
  });

  const verifiedDeadlines = verifyDateList(plan.deadlines, sourceText);
  const verifiedImportantDates = verifyDateList(plan.importantDates, sourceText);
  const verifiedKeyInfo = verifySourcedList(plan.keyInformation, sourceText);
  const verifiedEligibility = verifySourcedList(plan.eligibilityCriteria, sourceText);
  const verifiedDeliverables = verifySourcedList(plan.deliverables, sourceText);
  const verifiedSubmission = verifySourcedList(plan.submissionInstructions, sourceText);

  // Links must explicitly appear in the source document
  const verifiedLinks = plan.relevantLinks
    .filter((link) => {
      const normalizedUrl = link.url.trim().toLowerCase();
      return normalizedUrl.length > 0 && normalizedSource.includes(normalizedUrl);
    })
    .map((link) => ({
      ...link,
      verificationStatus: 'verified' as VerificationStatus,
    }));

  const allStatuses: VerificationStatus[] = [
    ...verifiedTasks.map((t) => t.verificationStatus),
    ...verifiedDeadlines.map((d) => d.verificationStatus ?? 'needs_review'),
    ...verifiedKeyInfo.map((k) => k.verificationStatus ?? 'needs_review'),
  ];

  const summary: VerificationSummary = {
    totalChecked: allStatuses.length,
    verifiedCount: allStatuses.filter((s) => s === 'verified').length,
    partialCount: allStatuses.filter((s) => s === 'partial').length,
    needsReviewCount: allStatuses.filter((s) => s === 'needs_review').length,
    unverifiedCount: allStatuses.filter((s) => s === 'unverified').length,
    disclaimer:
      'Quotation verification deterministically checks whether cited text appears in the extracted document. It does not guarantee semantic correctness—always review flagged items.',
  };

  return {
    plan: {
      ...plan,
      keyInformation: verifiedKeyInfo,
      importantDates: verifiedImportantDates,
      deadlines: verifiedDeadlines,
      requiredTasks: verifiedTasks,
      eligibilityCriteria: verifiedEligibility,
      deliverables: verifiedDeliverables,
      submissionInstructions: verifiedSubmission,
      relevantLinks: verifiedLinks,
    },
    summary,
  };
}
