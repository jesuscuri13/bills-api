import { describe, it, expect } from '@jest/globals';
import { PaymentTransaction } from '../payment-transaction.entity';
import { PaymentProvider } from '../../value-objects/payment-provider.value-object';
import { PaymentStatusEnum } from '../../value-objects/payment-status.value-object';

const makeTx = () =>
  PaymentTransaction.create('tx-1', 'user-1', PaymentProvider.culqi(), 9900, 'PEN', 'Upgrade PRO');

describe('PaymentTransaction Entity', () => {
  describe('create()', () => {
    it('should create with PENDING status and required fields', () => {
      const tx = makeTx();

      expect(tx.id).toBe('tx-1');
      expect(tx.userId).toBe('user-1');
      expect(tx.amountCents).toBe(9900);
      expect(tx.currency).toBe('PEN');
      expect(tx.description).toBe('Upgrade PRO');
      expect(tx.status).toBe(PaymentStatusEnum.PENDING);
      expect(tx.getProviderValue()).toBe('CULQI');
      expect(tx.createdAt).toBeInstanceOf(Date);
    });

    it('should start with no providerTransactionId or processedAt', () => {
      const tx = makeTx();

      expect(tx.providerTransactionId).toBeUndefined();
      expect(tx.processedAt).toBeUndefined();
      expect(tx.failureReason).toBeUndefined();
    });
  });

  describe('complete()', () => {
    it('should set status to COMPLETED, store providerTransactionId, and set processedAt', () => {
      const tx = makeTx();
      const before = Date.now();
      tx.complete('culqi-ref-123');

      expect(tx.status).toBe(PaymentStatusEnum.COMPLETED);
      expect(tx.providerTransactionId).toBe('culqi-ref-123');
      expect(tx.processedAt).toBeInstanceOf(Date);
      expect(tx.processedAt!.getTime()).toBeGreaterThanOrEqual(before);
    });
  });

  describe('fail()', () => {
    it('should set status to FAILED, store failureReason, and set processedAt', () => {
      const tx = makeTx();
      const before = Date.now();
      tx.fail('Card declined');

      expect(tx.status).toBe(PaymentStatusEnum.FAILED);
      expect(tx.failureReason).toBe('Card declined');
      expect(tx.processedAt).toBeInstanceOf(Date);
      expect(tx.processedAt!.getTime()).toBeGreaterThanOrEqual(before);
    });
  });

  describe('status predicates', () => {
    it('isPending() is true when PENDING', () => {
      expect(makeTx().isPending()).toBe(true);
    });

    it('isCompleted() is true after complete()', () => {
      const tx = makeTx();
      tx.complete('ref');
      expect(tx.isCompleted()).toBe(true);
      expect(tx.isPending()).toBe(false);
    });

    it('isFailed() is true after fail()', () => {
      const tx = makeTx();
      tx.fail('error');
      expect(tx.isFailed()).toBe(true);
    });

    it('isManual() is true for MANUAL provider', () => {
      const tx = PaymentTransaction.create('tx-2', 'user-1', PaymentProvider.manual(), 5000);
      expect(tx.isManual()).toBe(true);
      expect(makeTx().isManual()).toBe(false);
    });
  });

  describe('getTargetPlan()', () => {
    it('should return metadata.targetPlan when set', () => {
      const tx = PaymentTransaction.createFromPersistence({
        id: 'tx-1', userId: 'user-1', provider: 'CULQI',
        amountCents: 9900, currency: 'PEN', status: 'PENDING',
        description: 'Upgrade', createdAt: new Date(),
        metadata: { targetPlan: 'PRO' },
      });

      expect(tx.getTargetPlan()).toBe('PRO');
    });

    it('should return undefined when metadata is null', () => {
      const tx = makeTx();
      expect(tx.getTargetPlan()).toBeUndefined();
    });

    it('should return undefined when metadata lacks targetPlan', () => {
      const tx = PaymentTransaction.createFromPersistence({
        id: 'tx-1', userId: 'user-1', provider: 'CULQI',
        amountCents: 9900, currency: 'PEN', status: 'PENDING',
        description: 'Upgrade', createdAt: new Date(),
        metadata: { other: 'data' },
      });

      expect(tx.getTargetPlan()).toBeUndefined();
    });
  });

  describe('createFromPersistence()', () => {
    it('should map all fields from persistence props', () => {
      const createdAt = new Date('2024-01-15');
      const processedAt = new Date('2024-01-16');

      const tx = PaymentTransaction.createFromPersistence({
        id: 'tx-persist',
        userId: 'user-persist',
        subscriptionId: 'sub-1',
        paymentMethodId: 'pm-1',
        provider: 'MANUAL',
        amountCents: 15000,
        currency: 'USD',
        status: 'COMPLETED',
        description: 'Manual payment',
        providerTransactionId: 'manual-ref',
        metadata: { note: 'paid in cash' },
        failureReason: null,
        processedAt,
        createdAt,
      });

      expect(tx.id).toBe('tx-persist');
      expect(tx.userId).toBe('user-persist');
      expect(tx.subscriptionId).toBe('sub-1');
      expect(tx.paymentMethodId).toBe('pm-1');
      expect(tx.getProviderValue()).toBe('MANUAL');
      expect(tx.amountCents).toBe(15000);
      expect(tx.currency).toBe('USD');
      expect(tx.status).toBe(PaymentStatusEnum.COMPLETED);
      expect(tx.providerTransactionId).toBe('manual-ref');
      expect(tx.processedAt).toBe(processedAt);
      expect(tx.createdAt).toBe(createdAt);
    });
  });
});
