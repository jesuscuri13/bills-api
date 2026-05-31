import { describe, it, expect, beforeEach } from '@jest/globals';
import { Subscription } from '../subscription.entity';
import { SubscriptionPlan, SubscriptionStatus } from '../../value-objects';

describe('Subscription Entity', () => {
  describe('create()', () => {
    it('should create with FREE plan and ACTIVE status by default', () => {
      const sub = Subscription.create('id-1', 'user-1');

      expect(sub.id).toBe('id-1');
      expect(sub.userId).toBe('user-1');
      expect(sub.getPlanValue()).toBe('FREE');
      expect(sub.getStatusValue()).toBe('ACTIVE');
      expect(sub.currentPeriodStart).toBeInstanceOf(Date);
      expect(sub.currentPeriodEnd).toBeInstanceOf(Date);
      expect(sub.cancelledAt).toBeUndefined();
    });

    it('should set currentPeriodEnd ~30 days ahead', () => {
      const before = Date.now();
      const sub = Subscription.create('id-1', 'user-1');
      const after = Date.now();

      const diffMs = sub.currentPeriodEnd!.getTime() - before;
      const expectedMs = 30 * 24 * 60 * 60 * 1000;
      expect(diffMs).toBeGreaterThanOrEqual(expectedMs - (after - before));
      expect(diffMs).toBeLessThanOrEqual(expectedMs + 1000);
    });

    it('should accept explicit plan and status', () => {
      const sub = Subscription.create('id-1', 'user-1', SubscriptionPlan.pro(), SubscriptionStatus.trial());

      expect(sub.getPlanValue()).toBe('PRO');
      expect(sub.getStatusValue()).toBe('TRIAL');
    });
  });

  describe('upgradePlan()', () => {
    it('should change plan, set ACTIVE status, and recalculate period', () => {
      const sub = Subscription.create('id-1', 'user-1');
      const before = Date.now();
      sub.upgradePlan(SubscriptionPlan.pro(), 30);

      expect(sub.getPlanValue()).toBe('PRO');
      expect(sub.getStatusValue()).toBe('ACTIVE');
      expect(sub.currentPeriodStart!.getTime()).toBeGreaterThanOrEqual(before);
      expect(sub.currentPeriodEnd!.getTime()).toBeGreaterThan(sub.currentPeriodStart!.getTime());
    });

    it('should use provided periodDays', () => {
      const sub = Subscription.create('id-1', 'user-1');
      sub.upgradePlan(SubscriptionPlan.basic(), 365);

      const diffDays = (sub.currentPeriodEnd!.getTime() - sub.currentPeriodStart!.getTime())
        / (24 * 60 * 60 * 1000);
      expect(Math.round(diffDays)).toBe(365);
    });
  });

  describe('cancel()', () => {
    it('should set status to CANCELLED and set cancelledAt', () => {
      const sub = Subscription.create('id-1', 'user-1');
      const before = Date.now();
      sub.cancel();

      expect(sub.getStatusValue()).toBe('CANCELLED');
      expect(sub.cancelledAt).toBeInstanceOf(Date);
      expect(sub.cancelledAt!.getTime()).toBeGreaterThanOrEqual(before);
    });
  });

  describe('activate()', () => {
    it('should set ACTIVE status, recalculate period, and clear cancelledAt', () => {
      const sub = Subscription.create('id-1', 'user-1');
      sub.cancel();
      expect(sub.cancelledAt).not.toBeNull();

      sub.activate();

      expect(sub.getStatusValue()).toBe('ACTIVE');
      expect(sub.cancelledAt).toBeNull();
      expect(sub.currentPeriodStart).toBeInstanceOf(Date);
      expect(sub.currentPeriodEnd).toBeInstanceOf(Date);
    });
  });

  describe('markAsPastDue()', () => {
    it('should set PAST_DUE status', () => {
      const sub = Subscription.create('id-1', 'user-1');
      sub.markAsPastDue();

      expect(sub.getStatusValue()).toBe('PAST_DUE');
    });
  });

  describe('createFromPersistence()', () => {
    const baseProps = {
      id: 'sub-1',
      userId: 'user-1',
      plan: 'FREE',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
    };

    it.each([
      ['TRIAL', 'TRIAL'],
      ['ACTIVE', 'ACTIVE'],
      ['PAST_DUE', 'PAST_DUE'],
      ['CANCELLED', 'CANCELLED'],
      ['EXPIRED', 'EXPIRED'],
    ] as const)('should map status %s correctly', (input, expected) => {
      const sub = Subscription.createFromPersistence({ ...baseProps, status: input });

      expect(sub.getStatusValue()).toBe(expected);
    });

    it('should map all fields correctly', () => {
      const trialEndsAt = new Date('2024-02-01');
      const sub = Subscription.createFromPersistence({
        ...baseProps,
        plan: 'PRO',
        status: 'ACTIVE',
        trialEndsAt,
        currentPeriodStart: new Date('2024-01-01'),
        currentPeriodEnd: new Date('2024-02-01'),
        cancelledAt: null,
      });

      expect(sub.id).toBe('sub-1');
      expect(sub.userId).toBe('user-1');
      expect(sub.getPlanValue()).toBe('PRO');
      expect(sub.trialEndsAt).toBe(trialEndsAt);
    });

    it('should fall back to ACTIVE for unknown status', () => {
      const sub = Subscription.createFromPersistence({ ...baseProps, status: 'UNKNOWN' });
      expect(sub.getStatusValue()).toBe('ACTIVE');
    });
  });
});
