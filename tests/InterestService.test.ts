import Decimal from 'decimal.js';
import InterestService from '../src/services/InterestService';
import Wallet from '../src/models/Wallet';
import Ledger, { LedgerType } from '../src/models/Ledger';
import sequelize from '../src/config/database';

describe('InterestService', () => {
  let interestService: InterestService;

  beforeAll(async () => {
    // Sync database (create tables)
    await sequelize.sync({ force: true });
  });

  beforeEach(async () => {
    // Initialize service with 27.5% annual rate
    interestService = new InterestService('0.275');
    
    // Clean up database before each test
    await Ledger.destroy({ where: {}, truncate: true, cascade: true });
    await Wallet.destroy({ where: {}, truncate: true, cascade: true });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('calculateDailyRate', () => {
    it('should calculate correct daily rate for normal year (365 days)', () => {
      // 2025 is not a leap year
      const date = new Date('2025-06-15');
      const dailyRate = interestService.calculateDailyRate(date);
      
      // Expected: 0.275 / 365 = 0.00075342465753...
      const expected = new Decimal('0.275').dividedBy(365);
      
      expect(dailyRate.toString()).toBe(expected.toString());
    });

    it('should calculate correct daily rate for leap year (366 days)', () => {
      // 2024 is a leap year
      const date = new Date('2024-06-15');
      const dailyRate = interestService.calculateDailyRate(date);
      
      // Expected: 0.275 / 366 = 0.00075136612021...
      const expected = new Decimal('0.275').dividedBy(366);
      
      expect(dailyRate.toString()).toBe(expected.toString());
    });

    it('should handle February 29 in leap year', () => {
      const date = new Date('2024-02-29');
      const dailyRate = interestService.calculateDailyRate(date);
      
      const expected = new Decimal('0.275').dividedBy(366);
      expect(dailyRate.toString()).toBe(expected.toString());
    });

    it('should correctly identify century leap years', () => {
      // 2000 is a leap year (divisible by 400)
      const date2000 = new Date('2000-01-01');
      const rate2000 = interestService.calculateDailyRate(date2000);
      expect(rate2000.toString()).toBe(new Decimal('0.275').dividedBy(366).toString());

      // 1900 is not a leap year (divisible by 100 but not 400)
      const date1900 = new Date('1900-01-01');
      const rate1900 = interestService.calculateDailyRate(date1900);
      expect(rate1900.toString()).toBe(new Decimal('0.275').dividedBy(365).toString());
    });
  });

  describe('calculateDailyInterest', () => {
    it('should calculate correct interest for a balance in normal year', () => {
      const balance = new Decimal('1000');
      const date = new Date('2025-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      // Expected: 1000 * (0.275 / 365) = 0.75342465753...
      const expected = balance.times(new Decimal('0.275').dividedBy(365));
      
      expect(interest.toString()).toBe(expected.toString());
    });

    it('should calculate correct interest for a balance in leap year', () => {
      const balance = new Decimal('1000');
      const date = new Date('2024-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      // Expected: 1000 * (0.275 / 366) = 0.75136612021...
      const expected = balance.times(new Decimal('0.275').dividedBy(366));
      
      expect(interest.toString()).toBe(expected.toString());
    });

    it('should return zero interest for zero balance', () => {
      const balance = new Decimal('0');
      const date = new Date('2025-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      expect(interest.toString()).toBe('0');
    });

    it('should return zero interest for negative balance', () => {
      const balance = new Decimal('-100');
      const date = new Date('2025-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      expect(interest.toString()).toBe('0');
    });

    it('should handle very small balances without precision loss', () => {
      const balance = new Decimal('0.01');
      const date = new Date('2025-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      // Expected: 0.01 * (0.275 / 365) = 0.0000075342465753...
      const expected = balance.times(new Decimal('0.275').dividedBy(365));
      
      expect(interest.toString()).toBe(expected.toString());
      expect(parseFloat(interest.toString())).toBeGreaterThan(0);
    });

    it('should handle very large balances without precision loss', () => {
      const balance = new Decimal('1000000000'); // 1 billion
      const date = new Date('2025-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      // Expected: 1000000000 * (0.275 / 365) = 753424.65753424657534...
      const expected = balance.times(new Decimal('0.275').dividedBy(365));
      
      expect(interest.toString()).toBe(expected.toString());
    });

    it('should maintain precision with many decimal places', () => {
      const balance = new Decimal('123.45678901');
      const date = new Date('2025-01-01');
      
      const interest = interestService.calculateDailyInterest(balance, date);
      
      const expected = balance.times(new Decimal('0.275').dividedBy(365));
      
      expect(interest.toString()).toBe(expected.toString());
      
      // Verify no floating point errors
      const asFloat = parseFloat(interest.toFixed(8));
      const expectedFloat = parseFloat(expected.toFixed(8));
      expect(asFloat).toBe(expectedFloat);
    });
  });

  describe('accrueInterestToWallet', () => {
    it('should accrue interest and update wallet balance', async () => {
      // Create a wallet
      const wallet = await Wallet.create({
        userId: 1,
        balance: '1000.00000000'
      });

      const date = new Date('2025-01-01');
      const result = await interestService.accrueInterestToWallet(wallet.id, date);

      // Verify result
      expect(result.walletId).toBe(wallet.id);
      expect(result.previousBalance).toBe('1000.00000000');
      
      // Calculate expected interest: 1000 * (0.275 / 365)
      const expectedInterest = new Decimal('1000').times(new Decimal('0.275').dividedBy(365));
      expect(result.interestAccrued).toBe(expectedInterest.toFixed(8));
      
      const expectedNewBalance = new Decimal('1000').plus(expectedInterest);
      expect(result.newBalance).toBe(expectedNewBalance.toFixed(8));

      // Verify wallet was updated
      await wallet.reload();
      expect(wallet.balance).toBe(expectedNewBalance.toFixed(8));

      // Verify ledger entry was created
      const ledgerEntries = await Ledger.findAll({ where: { walletId: wallet.id } });
      expect(ledgerEntries.length).toBe(1);
      expect(ledgerEntries[0].type).toBe(LedgerType.INTEREST);
      expect(ledgerEntries[0].amount).toBe(expectedInterest.toFixed(8));
    });

    it('should handle wallet not found', async () => {
      await expect(
        interestService.accrueInterestToWallet(999, new Date())
      ).rejects.toThrow('Wallet with ID 999 not found');
    });

    it('should not accrue interest for zero balance wallet', async () => {
      const wallet = await Wallet.create({
        userId: 2,
        balance: '0.00000000'
      });

      const result = await interestService.accrueInterestToWallet(wallet.id);

      expect(result.previousBalance).toBe('0.00000000');
      expect(result.interestAccrued).toBe('0.00000000');
      expect(result.newBalance).toBe('0.00000000');

      // No ledger entry should be created
      const ledgerEntries = await Ledger.findAll({ where: { walletId: wallet.id } });
      expect(ledgerEntries.length).toBe(0);
    });

    it('should correctly accrue interest in leap year', async () => {
      const wallet = await Wallet.create({
        userId: 3,
        balance: '1000.00000000'
      });

      const leapYearDate = new Date('2024-02-29');
      const result = await interestService.accrueInterestToWallet(wallet.id, leapYearDate);

      // Calculate expected interest: 1000 * (0.275 / 366)
      const expectedInterest = new Decimal('1000').times(new Decimal('0.275').dividedBy(366));
      expect(result.interestAccrued).toBe(expectedInterest.toFixed(8));
    });

    it('should handle multiple accruals to same wallet', async () => {
      const wallet = await Wallet.create({
        userId: 4,
        balance: '1000.00000000'
      });

      // First accrual
      const result1 = await interestService.accrueInterestToWallet(wallet.id, new Date('2025-01-01'));
      const balance1 = new Decimal(result1.newBalance);

      // Second accrual (should compound)
      const result2 = await interestService.accrueInterestToWallet(wallet.id, new Date('2025-01-02'));
      
      expect(result2.previousBalance).toBe(balance1.toFixed(8));
      
      // Verify two ledger entries exist
      const ledgerEntries = await Ledger.findAll({ where: { walletId: wallet.id } });
      expect(ledgerEntries.length).toBe(2);
    });
  });

  describe('accrueInterestToAllWallets', () => {
    it('should accrue interest to all wallets', async () => {
      // Create multiple wallets
      await Wallet.bulkCreate([
        { userId: 1, balance: '1000.00000000' },
        { userId: 2, balance: '2000.00000000' },
        { userId: 3, balance: '500.00000000' }
      ]);

      const date = new Date('2025-01-01');
      const results = await interestService.accrueInterestToAllWallets(date);

      expect(results.length).toBe(3);
      
      // Verify each result has correct structure
      results.forEach(result => {
        expect(result).toHaveProperty('walletId');
        expect(result).toHaveProperty('previousBalance');
        expect(result).toHaveProperty('interestAccrued');
        expect(result).toHaveProperty('newBalance');
      });

      // Verify ledger entries
      const ledgerEntries = await Ledger.findAll();
      expect(ledgerEntries.length).toBe(3);
    });

    it('should skip wallets with zero balance', async () => {
      await Wallet.bulkCreate([
        { userId: 1, balance: '1000.00000000' },
        { userId: 2, balance: '0.00000000' },
        { userId: 3, balance: '500.00000000' }
      ]);

      const results = await interestService.accrueInterestToAllWallets();

      expect(results.length).toBe(3);
      
      // Find the zero balance result
      const zeroBalanceResult = results.find(r => r.previousBalance === '0.00000000');
      expect(zeroBalanceResult?.interestAccrued).toBe('0.00000000');

      // Only 2 ledger entries should exist (non-zero wallets)
      const ledgerEntries = await Ledger.findAll();
      expect(ledgerEntries.length).toBe(2);
    });

    it('should return empty array when no wallets exist', async () => {
      const results = await interestService.accrueInterestToAllWallets();
      expect(results.length).toBe(0);
    });
  });

  describe('Precision and Edge Cases', () => {
    it('should maintain 8 decimal places precision', async () => {
      const wallet = await Wallet.create({
        userId: 1,
        balance: '0.12345678'
      });

      const result = await interestService.accrueInterestToWallet(wallet.id, new Date('2025-01-01'));

      // Verify all amounts have exactly 8 decimal places
      expect(result.previousBalance.split('.')[1].length).toBe(8);
      expect(result.interestAccrued.split('.')[1].length).toBe(8);
      expect(result.newBalance.split('.')[1].length).toBe(8);
    });

    it('should handle extremely small interest amounts', async () => {
      const wallet = await Wallet.create({
        userId: 1,
        balance: '0.00000001' // Smallest possible balance
      });

      const result = await interestService.accrueInterestToWallet(wallet.id, new Date('2025-01-01'));

      // Interest should be calculated but may be rounded to 0 at 8 decimals
      expect(parseFloat(result.interestAccrued)).toBeGreaterThanOrEqual(0);
    });

    it('should never produce floating point errors', async () => {
      // Test with values known to cause floating point issues
      const testBalances = ['0.1', '0.2', '0.3', '1.1', '2.2'];
      
      for (const balance of testBalances) {
        const wallet = await Wallet.create({
          userId: Math.floor(Math.random() * 10000),
          balance: balance
        });

        const result = await interestService.accrueInterestToWallet(wallet.id, new Date('2025-01-01'));

        // Verify result can be parsed and used in calculations
        const previousBalance = new Decimal(result.previousBalance);
        const interestAccrued = new Decimal(result.interestAccrued);
        const newBalance = new Decimal(result.newBalance);

        // Verify the math is exact
        expect(previousBalance.plus(interestAccrued).toString()).toBe(newBalance.toString());
      }
    });

    it('should handle year boundary correctly', async () => {
      const wallet = await Wallet.create({
        userId: 1,
        balance: '1000.00000000'
      });

      // Accrue on Dec 31, 2024 (leap year)
      const result2024 = await interestService.accrueInterestToWallet(wallet.id, new Date('2024-12-31'));
      const expected2024 = new Decimal('1000').times(new Decimal('0.275').dividedBy(366));
      expect(result2024.interestAccrued).toBe(expected2024.toFixed(8));

      // Accrue on Jan 1, 2025 (normal year)
      const result2025 = await interestService.accrueInterestToWallet(wallet.id, new Date('2025-01-01'));
      const balance2025 = new Decimal(result2024.newBalance);
      const expected2025 = balance2025.times(new Decimal('0.275').dividedBy(365));
      expect(result2025.interestAccrued).toBe(expected2025.toFixed(8));
    });
  });
});