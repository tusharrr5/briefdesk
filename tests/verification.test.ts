import { describe, expect, it } from 'vitest';
import { verifyExtractedPlan, verifyQuotation } from '@/lib/verification';
import type { ExtractedDocumentPlan } from '@/lib/types';

const SAMPLE_DOC = `
CS401 Capstone Project Brief
Submission Deadline: December 18, 2026 at 11:59 PM.
Teams must upload a working prototype and a 3-page architecture report to https://portal.example.edu/cs401.
Late submissions will receive a 10% penalty per day.
`;

describe('Evidence Verification Engine', () => {
  it('verifies exact quotations from the source document', () => {
    const res = verifyQuotation(
      'Submission Deadline: December 18, 2026 at 11:59 PM.',
      SAMPLE_DOC
    );
    expect(res.status).toBe('verified');
  });

  it('normalizes whitespace and smart quotes during verification', () => {
    const res = verifyQuotation(
      'Teams must upload a working prototype\nand a 3-page architecture report',
      SAMPLE_DOC
    );
    expect(res.status).toBe('verified');
  });

  it('flags fabricated quotations as unverified', () => {
    const res = verifyQuotation(
      'All students must submit a video presentation by January 5, 2027.',
      SAMPLE_DOC
    );
    expect(res.status).toBe('unverified');
  });

  it('clears unsupported deadlines so dates are never fabricated', () => {
    const plan: ExtractedDocumentPlan = {
      documentTitle: 'CS401 Capstone',
      documentCategory: 'Assignment',
      executiveSummary: 'Capstone project brief.',
      keyInformation: [],
      importantDates: [],
      deadlines: [
        {
          label: 'Fabricated Deadline',
          dateIso: '2027-01-10T00:00:00.000Z',
          rawDateText: 'January 10, 2027',
          sourceQuote: 'Teams must upload a working prototype', // no date in quote!
        },
      ],
      requiredTasks: [
        {
          title: 'Upload working prototype',
          description: '',
          priority: 'high',
          dueDateIso: '2027-01-10T00:00:00.000Z',
          dueDateLabel: null,
          sourceQuote: 'Teams must upload a working prototype',
        },
        {
          title: 'Submit by official deadline',
          description: '',
          priority: 'urgent',
          dueDateIso: '2026-12-18T23:59:00.000Z',
          dueDateLabel: 'Dec 18, 2026',
          sourceQuote: 'Submission Deadline: December 18, 2026 at 11:59 PM.',
        },
      ],
      eligibilityCriteria: [],
      deliverables: [],
      submissionInstructions: [],
      relevantLinks: [
        {
          url: 'https://portal.example.edu/cs401',
          context: 'Submission portal',
          sourceQuote: 'https://portal.example.edu/cs401',
        },
        {
          url: 'https://hallucinated-url.example.com/fake',
          context: 'Fake link',
          sourceQuote: '',
        },
      ],
      ambiguousRequirements: [],
    };

    const verified = verifyExtractedPlan(plan, SAMPLE_DOC);

    // Unsupported deadline on task 0 must be cleared and flagged needs_review
    expect(verified.plan.requiredTasks[0].dueDateIso).toBeNull();
    expect(verified.plan.requiredTasks[0].verificationStatus).toBe('needs_review');

    // Grounded deadline on task 1 must remain intact and verified
    expect(verified.plan.requiredTasks[1].dueDateIso).toBe('2026-12-18T23:59:00.000Z');
    expect(verified.plan.requiredTasks[1].verificationStatus).toBe('verified');

    // Ungrounded deadline in deadlines array must be cleared
    expect(verified.plan.deadlines[0].dateIso).toBeNull();
    expect(verified.plan.deadlines[0].verificationStatus).toBe('needs_review');

    // Hallucinated URL must be stripped
    expect(verified.plan.relevantLinks).toHaveLength(1);
    expect(verified.plan.relevantLinks[0].url).toBe('https://portal.example.edu/cs401');
  });
});
