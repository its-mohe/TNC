import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getSubmissionStatus, getInitialSubmissionData } from '../constants';
import { TNRCycle } from '../types';

// ─── Helpers ────────────────────────────────────────────────────────────────

const FIXED_NOW = new Date('2026-06-15T12:00:00Z');

/** Build a TNRCycle relative to FIXED_NOW using day offsets. */
const makeCycle = (startDaysOffset: number, endDaysOffset: number): TNRCycle => ({
  id: 'cycle-1',
  name: 'Test Cycle',
  description: null,
  startDate: new Date(FIXED_NOW.getTime() + startDaysOffset * 86_400_000),
  endDate: new Date(FIXED_NOW.getTime() + endDaysOffset * 86_400_000),
  associatedTrainingYears: [],
});

// ─── getSubmissionStatus ─────────────────────────────────────────────────────

describe('getSubmissionStatus', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('when there is no active cycle', () => {
    it('returns isOpen: false with danger variant', () => {
      const result = getSubmissionStatus(null);
      expect(result.isOpen).toBe(false);
      expect(result.variant).toBe('danger');
      expect(result.shortMessage).toBe('Submissions Closed');
      expect(result.cycleName).toBeNull();
      expect(result.daysRemaining).toBeNull();
      expect(result.deadline).toBe('N/A');
    });
  });

  describe('when the cycle has not started yet', () => {
    it('returns isOpen: false with warning variant', () => {
      const cycle = makeCycle(5, 30); // starts in 5 days, ends in 30
      const result = getSubmissionStatus(cycle);
      expect(result.isOpen).toBe(false);
      expect(result.variant).toBe('warning');
      expect(result.shortMessage).toBe('Opening Soon');
      expect(result.cycleName).toBe('Test Cycle');
      expect(result.message).toContain('Test Cycle');
    });
  });

  describe('when the cycle has ended', () => {
    it('returns isOpen: false with danger variant', () => {
      const cycle = makeCycle(-30, -1); // started 30 days ago, ended yesterday
      const result = getSubmissionStatus(cycle);
      expect(result.isOpen).toBe(false);
      expect(result.variant).toBe('danger');
      expect(result.shortMessage).toBe('Submissions Closed');
      expect(result.message).toContain('has ended');
    });
  });

  describe('when the cycle is active with plenty of time remaining', () => {
    it('returns isOpen: true with success variant when > 14 days remain', () => {
      const cycle = makeCycle(-5, 30); // started 5 days ago, ends in 30
      const result = getSubmissionStatus(cycle);
      expect(result.isOpen).toBe(true);
      expect(result.variant).toBe('success');
      expect(result.shortMessage).toBe('Submissions Open');
      expect(result.daysRemaining).toBeGreaterThan(14);
      expect(result.message).toContain('open until');
    });
  });

  describe('when the cycle is closing soon (≤ 14 days)', () => {
    it('returns isOpen: true with warning variant at exactly 14 days', () => {
      const cycle = makeCycle(-1, 14); // ends in exactly 14 days
      const result = getSubmissionStatus(cycle);
      expect(result.isOpen).toBe(true);
      expect(result.variant).toBe('warning');
      expect(result.shortMessage).toBe('Submissions Closing Soon!');
      expect(result.daysRemaining).toBe(14);
    });

    it('returns isOpen: true with warning variant at 1 day remaining', () => {
      const cycle = makeCycle(-10, 1); // ends tomorrow
      const result = getSubmissionStatus(cycle);
      expect(result.isOpen).toBe(true);
      expect(result.variant).toBe('warning');
      expect(result.daysRemaining).toBe(1);
      expect(result.message).toContain('1 day(s)');
    });

    it('returns isOpen: true with warning variant at 7 days remaining', () => {
      const cycle = makeCycle(-5, 7);
      const result = getSubmissionStatus(cycle);
      expect(result.isOpen).toBe(true);
      expect(result.variant).toBe('warning');
      expect(result.daysRemaining).toBe(7);
    });
  });

  describe('message and deadline formatting', () => {
    it('includes the cycle name in the message when open', () => {
      const cycle = makeCycle(-1, 30);
      const result = getSubmissionStatus(cycle);
      expect(result.message).toContain('Test Cycle');
      expect(result.cycleName).toBe('Test Cycle');
    });

    it('deadline is a human-readable date string', () => {
      const cycle = makeCycle(-1, 30);
      const result = getSubmissionStatus(cycle);
      // e.g. "July 15, 2026"
      expect(result.deadline).toMatch(/[A-Za-z]+ \d+, \d{4}/);
    });
  });
});

// ─── getInitialSubmissionData ─────────────────────────────────────────────────

describe('getInitialSubmissionData', () => {
  it('returns an object with exactly one training requirement', () => {
    const data = getInitialSubmissionData();
    expect(data.trainingRequirements).toHaveLength(1);
  });

  it('first requirement has all required fields set to empty/null defaults', () => {
    const { trainingRequirements } = getInitialSubmissionData();
    const req = trainingRequirements[0];

    expect(req.mainField).toBe('');
    expect(req.narrowField).toBe('');
    expect(req.detailedField).toBe('');
    expect(req.specialization).toBe('');
    expect(req.trainingType).toBeNull();
    expect(req.qualificationLevel).toBe('');
    expect(req.targetGroup).toBe('');
    expect(req.traineeCount).toBe(1);
    expect(req.preferredYears).toEqual([]);
  });

  it('first requirement has a valid UUID id', () => {
    const { trainingRequirements } = getInitialSubmissionData();
    expect(trainingRequirements[0].id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    );
  });

  it('generates a different UUID on each call', () => {
    const a = getInitialSubmissionData().trainingRequirements[0].id;
    const b = getInitialSubmissionData().trainingRequirements[0].id;
    expect(a).not.toBe(b);
  });

  it('returns empty strings for all contact fields', () => {
    const data = getInitialSubmissionData();
    expect(data.justification).toBe('');
    expect(data.contactName).toBe('');
    expect(data.contactEmail).toBe('');
    expect(data.contactPhone).toBe('');
  });

  it('returns independent objects on each call (no shared references)', () => {
    const a = getInitialSubmissionData();
    const b = getInitialSubmissionData();
    a.trainingRequirements[0].mainField = 'mutated';
    expect(b.trainingRequirements[0].mainField).toBe('');
  });
});
