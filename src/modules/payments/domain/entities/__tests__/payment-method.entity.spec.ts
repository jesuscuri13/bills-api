import { describe, it, expect } from '@jest/globals';
import { PaymentMethod } from '../payment-method.entity';
import { PaymentProvider } from '../../value-objects/payment-provider.value-object';

const makeMethod = () =>
  PaymentMethod.create('pm-1', 'user-1', PaymentProvider.culqi(), 'tok_test_123');

describe('PaymentMethod Entity', () => {
  describe('create()', () => {
    it('should create with isDefault=false by default', () => {
      const pm = makeMethod();

      expect(pm.id).toBe('pm-1');
      expect(pm.userId).toBe('user-1');
      expect(pm.getProviderValue()).toBe('CULQI');
      expect(pm.providerTokenId).toBe('tok_test_123');
      expect(pm.isDefault).toBe(false);
      expect(pm.createdAt).toBeInstanceOf(Date);
    });

    it('should have no card details or expiry by default', () => {
      const pm = makeMethod();

      expect(pm.cardLast4).toBeUndefined();
      expect(pm.cardBrand).toBeUndefined();
      expect(pm.expiresAt).toBeUndefined();
    });
  });

  describe('setAsDefault()', () => {
    it('should set isDefault to true', () => {
      const pm = makeMethod();
      expect(pm.isDefault).toBe(false);

      pm.setAsDefault();

      expect(pm.isDefault).toBe(true);
    });
  });

  describe('isExpired()', () => {
    it('should return false when expiresAt is null/undefined', () => {
      const pm = makeMethod();
      expect(pm.isExpired()).toBe(false);
    });

    it('should return true when expiresAt is in the past', () => {
      const pm = PaymentMethod.createFromPersistence({
        id: 'pm-1', userId: 'user-1', provider: 'CULQI',
        providerTokenId: 'tok_123', isDefault: false,
        expiresAt: new Date('2020-01-01'), createdAt: new Date(),
      });

      expect(pm.isExpired()).toBe(true);
    });

    it('should return false when expiresAt is in the future', () => {
      const pm = PaymentMethod.createFromPersistence({
        id: 'pm-1', userId: 'user-1', provider: 'CULQI',
        providerTokenId: 'tok_123', isDefault: false,
        expiresAt: new Date('2099-12-31'), createdAt: new Date(),
      });

      expect(pm.isExpired()).toBe(false);
    });
  });

  describe('createFromPersistence()', () => {
    it('should map all fields from persistence props', () => {
      const createdAt = new Date('2024-03-01');
      const expiresAt = new Date('2027-12-31');

      const pm = PaymentMethod.createFromPersistence({
        id: 'pm-persist',
        userId: 'user-persist',
        provider: 'MANUAL',
        providerTokenId: 'manual-tok',
        cardLast4: '4242',
        cardBrand: 'VISA',
        phoneNumber: '+51999000111',
        isDefault: true,
        expiresAt,
        createdAt,
      });

      expect(pm.id).toBe('pm-persist');
      expect(pm.userId).toBe('user-persist');
      expect(pm.getProviderValue()).toBe('MANUAL');
      expect(pm.providerTokenId).toBe('manual-tok');
      expect(pm.cardLast4).toBe('4242');
      expect(pm.cardBrand).toBe('VISA');
      expect(pm.phoneNumber).toBe('+51999000111');
      expect(pm.isDefault).toBe(true);
      expect(pm.expiresAt).toBe(expiresAt);
      expect(pm.createdAt).toBe(createdAt);
    });

    it('should not be expired when expiresAt is null', () => {
      const pm = PaymentMethod.createFromPersistence({
        id: 'pm-1', userId: 'user-1', provider: 'CULQI',
        providerTokenId: 'tok', isDefault: false,
        expiresAt: null, createdAt: new Date(),
      });

      expect(pm.isExpired()).toBe(false);
    });
  });
});
