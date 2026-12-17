import { verifyExtractedPlan, verifyQuotation } from './verification';
import type {
  DocumentWorkspaceBundle,
  ExtractedDocumentPlan,
  VerificationStatus,
} from './types';

export const DEMO_USER_ID = 'demo-user-00000000-0000-0000-0000-000000000001';

const SAMPLE_HACKATHON_TEXT = `BUILDATHON 2026 — AI SYSTEMS TRACK BRIEF
Organized by Department of Computer Science & Engineering

Overview:
Teams of 2 to 4 undergraduate students are invited to build a working software prototype that solves a real campus or developer productivity problem using verifiable AI workflows.

Eligibility Criteria:
- Open to all full-time undergraduate and postgraduate students with a valid university ID card.
- Cross-department teams are permitted. Solo submissions are not eligible for prizes.

Important Dates & Deadlines:
- Team Registration Deadline: December 22, 2026 at 11:59 PM IST
- Architecture Proposal Checkpoint: December 24, 2026 at 6:00 PM IST
- Final Project Submission & GitHub Freeze: December 28, 2026 at 5:00 PM IST
- Demo Day Presentations: December 30, 2026 at 10:00 AM IST

Required Deliverables:
1. Public GitHub repository containing source code, README.md, and MIT or Apache-2.0 LICENSE.
2. Live deployed web application URL (Vercel, Netlify, or Render).
3. A 2-page technical architecture brief (PDF) explaining system design and failure modes.

Submission Instructions:
Submit your GitHub repository URL, deployed link, and PDF brief via the official portal at https://portal.example.edu/buildathon-2026 before the December 28, 2026 deadline. Late submissions will not be evaluated.

Note on Dataset Usage:
Teams may use open-source datasets, but exact grading rubric weights for UI polish vs. backend reliability will be announced during the kickoff session.`;

const SAMPLE_INTERNSHIP_TEXT = `SUMMER 2027 SOFTWARE ENGINEERING INTERNSHIP — BACKEND & AI INFRASTRUCTURE
Company: Veridian Systems

Role Summary:
We are looking for a Software Engineering Intern to join our Document Infrastructure team for a 12-week paid internship (May 18, 2027 – August 8, 2027).

Minimum Qualifications:
- Currently pursuing a B.Tech/B.E. or M.S. in Computer Science or related technical field, graduating between December 2027 and June 2028.
- Experience with TypeScript, Node.js, or Python and relational databases (PostgreSQL).
- Familiarity with REST APIs and automated unit/integration testing.

Application Requirements:
- Updated 1-page resume in PDF format.
- Link to GitHub profile or portfolio showcasing at least two technical projects.
- Short written response (max 300 words) describing a debugging challenge you solved.

Application Deadline:
Applications close on January 15, 2027 at 11:59 PM UTC. Apply directly at https://careers.example.com/veridian-swe-intern-2027.`;

export function buildDemoSeedBundles(): DocumentWorkspaceBundle[] {
  const now = new Date().toISOString();

  const hackPlan: ExtractedDocumentPlan = {
    documentTitle: 'Buildathon 2026 — AI Systems Track Brief',
    documentCategory: 'Hackathon Brief',
    executiveSummary:
      'Team-based software prototype competition (2–4 students) focused on verifiable AI workflows. Requires team registration, an architecture checkpoint, and a final submission with a public GitHub repo, live deployed URL, and 2-page PDF brief.',
    keyInformation: [
      {
        text: 'Teams must consist of 2 to 4 students; solo submissions are not eligible for prizes.',
        sourceQuote: 'Teams of 2 to 4 undergraduate students are invited to build a working software prototype',
      },
      {
        text: 'Cross-department teams are allowed.',
        sourceQuote: 'Cross-department teams are permitted. Solo submissions are not eligible for prizes.',
      },
    ],
    importantDates: [
      {
        label: 'Demo Day Presentations',
        dateIso: '2026-12-30T04:30:00.000Z',
        rawDateText: 'December 30, 2026 at 10:00 AM IST',
        sourceQuote: 'Demo Day Presentations: December 30, 2026 at 10:00 AM IST',
      },
    ],
    deadlines: [
      {
        label: 'Team Registration Deadline',
        dateIso: '2026-12-22T18:29:00.000Z',
        rawDateText: 'December 22, 2026 at 11:59 PM IST',
        sourceQuote: 'Team Registration Deadline: December 22, 2026 at 11:59 PM IST',
      },
      {
        label: 'Architecture Proposal Checkpoint',
        dateIso: '2026-12-24T12:30:00.000Z',
        rawDateText: 'December 24, 2026 at 6:00 PM IST',
        sourceQuote: 'Architecture Proposal Checkpoint: December 24, 2026 at 6:00 PM IST',
      },
      {
        label: 'Final Project Submission & GitHub Freeze',
        dateIso: '2026-12-28T11:30:00.000Z',
        rawDateText: 'December 28, 2026 at 5:00 PM IST',
        sourceQuote: 'Final Project Submission & GitHub Freeze: December 28, 2026 at 5:00 PM IST',
      },
    ],
    requiredTasks: [
      {
        title: 'Form a team of 2–4 students and complete registration',
        description: 'Ensure all members have valid university ID cards; solo entries are ineligible for prizes.',
        priority: 'urgent',
        dueDateIso: '2026-12-22T18:29:00.000Z',
        dueDateLabel: 'Dec 22, 2026 (11:59 PM IST)',
        sourceQuote: 'Team Registration Deadline: December 22, 2026 at 11:59 PM IST',
      },
      {
        title: 'Submit Architecture Proposal Checkpoint',
        description: 'Prepare initial system architecture proposal before checkpoint cutoff.',
        priority: 'high',
        dueDateIso: '2026-12-24T12:30:00.000Z',
        dueDateLabel: 'Dec 24, 2026 (6:00 PM IST)',
        sourceQuote: 'Architecture Proposal Checkpoint: December 24, 2026 at 6:00 PM IST',
      },
      {
        title: 'Prepare public GitHub repo with README and MIT/Apache-2.0 license',
        description: 'Include full source code, clear setup README.md, and an approved open-source license.',
        priority: 'high',
        dueDateIso: '2026-12-28T11:30:00.000Z',
        dueDateLabel: 'Dec 28, 2026 (5:00 PM IST)',
        sourceQuote: 'Public GitHub repository containing source code, README.md, and MIT or Apache-2.0 LICENSE.',
      },
      {
        title: 'Deploy live web application and write 2-page technical brief (PDF)',
        description: 'Deploy on Vercel, Netlify, or Render and submit via official portal.',
        priority: 'high',
        dueDateIso: '2026-12-28T11:30:00.000Z',
        dueDateLabel: 'Dec 28, 2026 (5:00 PM IST)',
        sourceQuote: 'Submit your GitHub repository URL, deployed link, and PDF brief via the official portal at https://portal.example.edu/buildathon-2026 before the December 28, 2026 deadline.',
      },
    ],
    eligibilityCriteria: [
      {
        text: 'Full-time undergraduate or postgraduate students with a valid university ID card.',
        sourceQuote: 'Open to all full-time undergraduate and postgraduate students with a valid university ID card.',
      },
    ],
    deliverables: [
      {
        text: 'Public GitHub repository with README.md and MIT or Apache-2.0 LICENSE.',
        sourceQuote: 'Public GitHub repository containing source code, README.md, and MIT or Apache-2.0 LICENSE.',
      },
      {
        text: 'Live deployed web application URL (Vercel, Netlify, or Render).',
        sourceQuote: 'Live deployed web application URL (Vercel, Netlify, or Render).',
      },
      {
        text: '2-page technical architecture brief (PDF).',
        sourceQuote: 'A 2-page technical architecture brief (PDF) explaining system design and failure modes.',
      },
    ],
    submissionInstructions: [
      {
        text: 'Submit GitHub URL, deployed URL, and PDF brief at the official portal before Dec 28, 2026.',
        sourceQuote: 'Submit your GitHub repository URL, deployed link, and PDF brief via the official portal at https://portal.example.edu/buildathon-2026 before the December 28, 2026 deadline.',
      },
    ],
    relevantLinks: [
      {
        url: 'https://portal.example.edu/buildathon-2026',
        context: 'Official Buildathon 2026 submission portal',
        sourceQuote: 'https://portal.example.edu/buildathon-2026',
      },
    ],
    ambiguousRequirements: [
      {
        item: 'Grading rubric weights',
        reason: 'Exact weights for UI polish vs. backend reliability are not yet specified and will be announced at kickoff.',
        sourceQuote: 'exact grading rubric weights for UI polish vs. backend reliability will be announced during the kickoff session.',
      },
    ],
  };

  const verifiedHack = verifyExtractedPlan(hackPlan, SAMPLE_HACKATHON_TEXT);

  const internPlan: ExtractedDocumentPlan = {
    documentTitle: 'Summer 2027 SWE Internship — Veridian Systems',
    documentCategory: 'Internship',
    executiveSummary:
      '12-week paid Software Engineering Internship on the Document Infrastructure team (May 18 – August 8, 2027) requiring TypeScript/Node.js/Python and PostgreSQL experience.',
    keyInformation: [
      {
        text: '12-week paid internship running from May 18, 2027 to August 8, 2027.',
        sourceQuote: '12-week paid internship (May 18, 2027 – August 8, 2027).',
      },
    ],
    importantDates: [
      {
        label: 'Internship Program Dates',
        dateIso: '2027-05-18T09:00:00.000Z',
        rawDateText: 'May 18, 2027 – August 8, 2027',
        sourceQuote: '12-week paid internship (May 18, 2027 – August 8, 2027).',
      },
    ],
    deadlines: [
      {
        label: 'Application Deadline',
        dateIso: '2027-01-15T23:59:00.000Z',
        rawDateText: 'January 15, 2027 at 11:59 PM UTC',
        sourceQuote: 'Applications close on January 15, 2027 at 11:59 PM UTC.',
      },
    ],
    requiredTasks: [
      {
        title: 'Update 1-page resume (PDF)',
        description: 'Highlight TypeScript, Node.js/Python, PostgreSQL, and testing experience.',
        priority: 'high',
        dueDateIso: '2027-01-15T23:59:00.000Z',
        dueDateLabel: 'Jan 15, 2027 (11:59 PM UTC)',
        sourceQuote: 'Updated 1-page resume in PDF format.',
      },
      {
        title: 'Prepare GitHub/portfolio with at least 2 technical projects',
        description: 'Ensure repositories have clean READMEs and demonstrable code.',
        priority: 'medium',
        dueDateIso: null,
        dueDateLabel: null,
        sourceQuote: 'Link to GitHub profile or portfolio showcasing at least two technical projects.',
      },
      {
        title: 'Write 300-word debugging challenge response and submit application',
        description: 'Apply through the Veridian Systems careers portal before the deadline.',
        priority: 'high',
        dueDateIso: '2027-01-15T23:59:00.000Z',
        dueDateLabel: 'Jan 15, 2027 (11:59 PM UTC)',
        sourceQuote: 'Short written response (max 300 words) describing a debugging challenge you solved.',
      },
    ],
    eligibilityCriteria: [
      {
        text: 'Pursuing B.Tech/B.E. or M.S. in CS or related field, graduating Dec 2027 – June 2028.',
        sourceQuote: 'Currently pursuing a B.Tech/B.E. or M.S. in Computer Science or related technical field, graduating between December 2027 and June 2028.',
      },
    ],
    deliverables: [
      {
        text: '1-page PDF resume, GitHub/portfolio link, and 300-word debugging response.',
        sourceQuote: 'Updated 1-page resume in PDF format.',
      },
    ],
    submissionInstructions: [
      {
        text: 'Apply directly via the Veridian Systems careers portal before Jan 15, 2027.',
        sourceQuote: 'Apply directly at https://careers.example.com/veridian-swe-intern-2027.',
      },
    ],
    relevantLinks: [
      {
        url: 'https://careers.example.com/veridian-swe-intern-2027',
        context: 'Veridian Systems internship application page',
        sourceQuote: 'https://careers.example.com/veridian-swe-intern-2027',
      },
    ],
    ambiguousRequirements: [],
  };

  const verifiedIntern = verifyExtractedPlan(internPlan, SAMPLE_INTERNSHIP_TEXT);

  const doc1Id = 'demo-doc-buildathon-2026';
  const doc2Id = 'demo-doc-veridian-intern';

  return [
    {
      document: {
        id: doc1Id,
        userId: DEMO_USER_ID,
        title: verifiedHack.plan.documentTitle,
        category: verifiedHack.plan.documentCategory,
        sourceType: 'pasted',
        fileName: 'buildathon-2026-brief.txt',
        fileSizeBytes: Buffer.byteLength(SAMPLE_HACKATHON_TEXT, 'utf8'),
        rawText: SAMPLE_HACKATHON_TEXT,
        wordCount: SAMPLE_HACKATHON_TEXT.split(/\s+/).length,
        status: 'ready',
        errorMessage: null,
        createdAt: now,
        updatedAt: now,
      },
      analysis: {
        id: 'demo-analysis-1',
        documentId: doc1Id,
        userId: DEMO_USER_ID,
        executiveSummary: verifiedHack.plan.executiveSummary,
        keyInformation: verifiedHack.plan.keyInformation,
        importantDates: verifiedHack.plan.importantDates,
        deadlines: verifiedHack.plan.deadlines,
        eligibilityCriteria: verifiedHack.plan.eligibilityCriteria,
        deliverables: verifiedHack.plan.deliverables,
        submissionInstructions: verifiedHack.plan.submissionInstructions,
        relevantLinks: verifiedHack.plan.relevantLinks,
        ambiguousRequirements: verifiedHack.plan.ambiguousRequirements,
        verificationSummary: verifiedHack.summary,
        modelName: 'demo-verified-sample',
        createdAt: now,
        updatedAt: now,
      },
      tasks: verifiedHack.plan.requiredTasks.map((t, idx) => ({
        id: `demo-task-1-${idx + 1}`,
        documentId: doc1Id,
        userId: DEMO_USER_ID,
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: idx === 0 ? 'completed' : 'pending',
        dueDate: t.dueDateIso,
        dueDateLabel: t.dueDateLabel,
        sourceQuote: t.sourceQuote,
        verificationStatus: t.verificationStatus,
        verificationReason: t.verificationReason,
        position: idx,
        completedAt: idx === 0 ? now : null,
        createdAt: now,
        updatedAt: now,
      })),
      conversations: [],
    },
    {
      document: {
        id: doc2Id,
        userId: DEMO_USER_ID,
        title: verifiedIntern.plan.documentTitle,
        category: verifiedIntern.plan.documentCategory,
        sourceType: 'pasted',
        fileName: 'veridian-swe-intern.txt',
        fileSizeBytes: Buffer.byteLength(SAMPLE_INTERNSHIP_TEXT, 'utf8'),
        rawText: SAMPLE_INTERNSHIP_TEXT,
        wordCount: SAMPLE_INTERNSHIP_TEXT.split(/\s+/).length,
        status: 'ready',
        errorMessage: null,
        createdAt: now,
        updatedAt: now,
      },
      analysis: {
        id: 'demo-analysis-2',
        documentId: doc2Id,
        userId: DEMO_USER_ID,
        executiveSummary: verifiedIntern.plan.executiveSummary,
        keyInformation: verifiedIntern.plan.keyInformation,
        importantDates: verifiedIntern.plan.importantDates,
        deadlines: verifiedIntern.plan.deadlines,
        eligibilityCriteria: verifiedIntern.plan.eligibilityCriteria,
        deliverables: verifiedIntern.plan.deliverables,
        submissionInstructions: verifiedIntern.plan.submissionInstructions,
        relevantLinks: verifiedIntern.plan.relevantLinks,
        ambiguousRequirements: verifiedIntern.plan.ambiguousRequirements,
        verificationSummary: verifiedIntern.summary,
        modelName: 'demo-verified-sample',
        createdAt: now,
        updatedAt: now,
      },
      tasks: verifiedIntern.plan.requiredTasks.map((t, idx) => ({
        id: `demo-task-2-${idx + 1}`,
        documentId: doc2Id,
        userId: DEMO_USER_ID,
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: 'pending',
        dueDate: t.dueDateIso,
        dueDateLabel: t.dueDateLabel,
        sourceQuote: t.sourceQuote,
        verificationStatus: t.verificationStatus,
        verificationReason: t.verificationReason,
        position: idx,
        completedAt: null,
        createdAt: now,
        updatedAt: now,
      })),
      conversations: [],
    },
  ];
}

/**
 * Deterministic local heuristic extractor used ONLY in Demo Mode when GEMINI_API_KEY is not configured.
 */
export function buildHeuristicDemoPlan(rawText: string, fallbackTitle: string): ExtractedDocumentPlan {
  const lines = rawText
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const firstLine = lines[0] ?? fallbackTitle;
  const title = firstLine.length <= 90 ? firstLine : fallbackTitle;

  const urlRegex = /https?:\/\/[^\s)>\]"']+/gi;
  const foundUrls = Array.from(new Set(rawText.match(urlRegex) ?? []));

  const dateLineRegex = /\b(?:deadline|due|submit|before|by|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4})\b/i;
  const actionLineRegex = /^(?:[-•*]|\d+[.)])\s+(.+)|.*\b(?:must|required|submit|complete|upload|prepare|include|deliver)\b.*/i;

  const deadlineLines = lines.filter((l) => dateLineRegex.test(l)).slice(0, 5);
  const actionLines = lines.filter((l) => actionLineRegex.test(l)).slice(0, 6);

  return {
    documentTitle: title,
    documentCategory: 'General',
    executiveSummary: `Demo-mode heuristic extraction of "${title}" (${lines.length} paragraphs/lines). Configure GEMINI_API_KEY for full semantic AI extraction.`,
    keyInformation: lines.slice(0, 3).map((l) => ({
      text: l,
      sourceQuote: l,
    })),
    importantDates: [],
    deadlines: deadlineLines.map((l) => ({
      label: l.slice(0, 60),
      dateIso: null,
      rawDateText: l,
      sourceQuote: l,
    })),
    requiredTasks: (actionLines.length > 0 ? actionLines : lines.slice(0, 2)).map((l, idx) => ({
      title: l.replace(/^(?:[-•*]|\d+[.)])\s+/, '').slice(0, 120),
      description: 'Extracted via Demo Mode heuristic parser. Review and set due date if applicable.',
      priority: idx === 0 ? 'high' : 'medium',
      dueDateIso: null,
      dueDateLabel: null,
      sourceQuote: l,
      isAmbiguous: true,
      ambiguityNote: 'Demo Mode heuristic extraction (GEMINI_API_KEY not configured).',
    })),
    eligibilityCriteria: [],
    deliverables: [],
    submissionInstructions: [],
    relevantLinks: foundUrls.map((url) => ({
      url,
      context: 'URL detected in document text',
      sourceQuote: url,
    })),
    ambiguousRequirements: [
      {
        item: 'Demo Mode Heuristic Analysis',
        reason: 'Processed without Gemini API key; review extracted items manually.',
        sourceQuote: '',
      },
    ],
  };
}

export function answerDemoQuestion(
  rawText: string,
  question: string
): {
  answer: string;
  citations: Array<{ quote: string; verificationStatus: VerificationStatus }>;
  insufficientContext: boolean;
} {
  const tokens = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const sentences = rawText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const scored = sentences
    .map((sentence) => {
      const lower = sentence.toLowerCase();
      const score = tokens.reduce((acc, t) => acc + (lower.includes(t) ? 1 : 0), 0);
      return { sentence, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  if (scored.length === 0) {
    return {
      answer:
        'The uploaded document does not appear to contain sufficient information to answer that question.',
      citations: [],
      insufficientContext: true,
    };
  }

  return {
    answer: `Based on the document text (Demo Mode keyword match): ${scored
      .map((s) => s.sentence)
      .join(' ')}`,
    citations: scored.map((s) => ({
      quote: s.sentence,
      verificationStatus: verifyQuotation(s.sentence, rawText).status,
    })),
    insufficientContext: false,
  };
}
