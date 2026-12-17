import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getGeminiEnv, isDemoModeEnabled } from '@/lib/env';
import { checkRateLimit } from '@/lib/rate-limit';
import {
  DocumentParseError,
  countWords,
  parseUploadedDocument,
  validateDocumentTextLength,
} from '@/lib/document-parser';
import { AiServiceError, extractDocumentPlanWithGemini } from '@/lib/gemini';
import { verifyExtractedPlan } from '@/lib/verification';
import { DEMO_USER_ID, buildHeuristicDemoPlan } from '@/lib/demo-data';
import { mapAnalysisRow, mapDocumentRow, mapTaskRow } from '@/lib/db';
import type { DocumentWorkspaceBundle } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const userResult = supabase ? await supabase.auth.getUser() : { data: { user: null } };
    const user = userResult.data.user;
    const isDemoCookie = request.cookies.get('briefdesk_demo')?.value === '1';

    if (!user && !(isDemoCookie && isDemoModeEnabled())) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in or enable Demo Mode.' },
        { status: 401 }
      );
    }

    const rateKey = `analyze:${user?.id ?? request.headers.get('x-forwarded-for') ?? 'demo'}`;
    const rate = checkRateLimit(rateKey, 12, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded. Try again in ${rate.retryAfterSeconds}s.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    const pastedText = formData.get('pastedText');
    const customTitle = String(formData.get('title') ?? '').trim();

    let sourceType: 'pdf' | 'txt' | 'pasted' = 'pasted';
    let fileName: string | null = null;
    let fileSizeBytes = 0;
    let rawText = '';
    let wordCount = 0;

    if (file instanceof File && file.size > 0) {
      const parsed = await parseUploadedDocument(file);
      sourceType = parsed.sourceType;
      fileName = file.name;
      fileSizeBytes = file.size;
      rawText = parsed.rawText;
      wordCount = parsed.wordCount;
    } else if (typeof pastedText === 'string' && pastedText.trim().length > 0) {
      rawText = validateDocumentTextLength(pastedText);
      sourceType = 'pasted';
      fileSizeBytes = Buffer.byteLength(rawText, 'utf8');
      wordCount = countWords(rawText);
    } else {
      return NextResponse.json(
        { error: 'Please upload a PDF/TXT file or paste document text.' },
        { status: 400 }
      );
    }

    const fallbackTitle = customTitle || fileName || 'Untitled Document';
    const geminiEnv = getGeminiEnv();

    let extractedPlan;
    let modelName = 'demo-heuristic-extractor';

    if (geminiEnv.isConfigured) {
      const aiResult = await extractDocumentPlanWithGemini(rawText, fallbackTitle);
      extractedPlan = aiResult.plan;
      modelName = aiResult.modelName;
    } else if (!user && isDemoCookie && isDemoModeEnabled()) {
      extractedPlan = buildHeuristicDemoPlan(rawText, fallbackTitle);
    } else {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 503 }
      );
    }

    const verified = verifyExtractedPlan(extractedPlan, rawText);
    const finalTitle = customTitle || verified.plan.documentTitle || fallbackTitle;

    // Demo Mode: return bundle for browser localStorage persistence
    if (!user || !supabase) {
      const now = new Date().toISOString();
      const docId = `demo-doc-${crypto.randomUUID()}`;
      const bundle: DocumentWorkspaceBundle = {
        document: {
          id: docId,
          userId: DEMO_USER_ID,
          title: finalTitle,
          category: verified.plan.documentCategory,
          sourceType,
          fileName,
          fileSizeBytes,
          rawText,
          wordCount,
          status: 'ready',
          errorMessage: null,
          createdAt: now,
          updatedAt: now,
        },
        analysis: {
          id: `demo-analysis-${crypto.randomUUID()}`,
          documentId: docId,
          userId: DEMO_USER_ID,
          executiveSummary: verified.plan.executiveSummary,
          keyInformation: verified.plan.keyInformation,
          importantDates: verified.plan.importantDates,
          deadlines: verified.plan.deadlines,
          eligibilityCriteria: verified.plan.eligibilityCriteria,
          deliverables: verified.plan.deliverables,
          submissionInstructions: verified.plan.submissionInstructions,
          relevantLinks: verified.plan.relevantLinks,
          ambiguousRequirements: verified.plan.ambiguousRequirements,
          verificationSummary: verified.summary,
          modelName,
          createdAt: now,
          updatedAt: now,
        },
        tasks: verified.plan.requiredTasks.map((t, idx) => ({
          id: `demo-task-${crypto.randomUUID()}`,
          documentId: docId,
          userId: DEMO_USER_ID,
          title: t.title,
          description: t.description || null,
          priority: t.priority,
          status: 'pending',
          dueDate: t.dueDateIso,
          dueDateLabel: t.dueDateLabel,
          sourceQuote: t.sourceQuote || null,
          verificationStatus: t.verificationStatus,
          verificationReason: t.verificationReason,
          position: idx,
          completedAt: null,
          createdAt: now,
          updatedAt: now,
        })),
        conversations: [],
      };
      return NextResponse.json({ bundle, mode: 'demo' }, { status: 201 });
    }

    // Authenticated Supabase Mode: persist to PostgreSQL with RLS
    const { data: docRow, error: docError } = await supabase
      .from('documents')
      .insert({
        user_id: user.id,
        title: finalTitle,
        category: verified.plan.documentCategory,
        source_type: sourceType,
        file_name: fileName,
        file_size_bytes: fileSizeBytes,
        raw_text: rawText,
        word_count: wordCount,
        status: 'ready',
      })
      .select()
      .single();

    if (docError || !docRow) {
      return NextResponse.json(
        { error: docError?.message ?? 'Failed to save document.' },
        { status: 500 }
      );
    }

    const { data: analysisRow, error: analysisError } = await supabase
      .from('document_analyses')
      .insert({
        document_id: docRow.id,
        user_id: user.id,
        executive_summary: verified.plan.executiveSummary,
        key_information: verified.plan.keyInformation,
        important_dates: verified.plan.importantDates,
        deadlines: verified.plan.deadlines,
        eligibility_criteria: verified.plan.eligibilityCriteria,
        deliverables: verified.plan.deliverables,
        submission_instructions: verified.plan.submissionInstructions,
        relevant_links: verified.plan.relevantLinks,
        ambiguous_requirements: verified.plan.ambiguousRequirements,
        verification_summary: verified.summary,
        model_name: modelName,
      })
      .select()
      .single();

    if (analysisError || !analysisRow) {
      return NextResponse.json(
        { error: analysisError?.message ?? 'Failed to save document analysis.' },
        { status: 500 }
      );
    }

    let insertedTasks: unknown[] = [];
    if (verified.plan.requiredTasks.length > 0) {
      const taskPayloads = verified.plan.requiredTasks.map((t, idx) => ({
        document_id: docRow.id,
        user_id: user.id,
        title: t.title,
        description: t.description || null,
        priority: t.priority,
        status: 'pending',
        due_date: t.dueDateIso,
        due_date_label: t.dueDateLabel,
        source_quote: t.sourceQuote || null,
        verification_status: t.verificationStatus,
        verification_reason: t.verificationReason,
        position: idx,
      }));

      const { data: taskRows, error: tasksError } = await supabase
        .from('tasks')
        .insert(taskPayloads)
        .select();

      if (tasksError) {
        return NextResponse.json(
          { error: tasksError.message ?? 'Failed to save extracted tasks.' },
          { status: 500 }
        );
      }
      insertedTasks = taskRows ?? [];
    }

    const bundle: DocumentWorkspaceBundle = {
      document: mapDocumentRow(docRow),
      analysis: mapAnalysisRow(analysisRow),
      tasks: insertedTasks.map(mapTaskRow),
      conversations: [],
    };

    return NextResponse.json({ bundle, mode: 'supabase' }, { status: 201 });
  } catch (err) {
    if (err instanceof DocumentParseError || err instanceof AiServiceError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
