import Decimal from 'decimal.js';
import { Op } from 'sequelize';
import Wallet from '../models/Wallet';
import Ledger, { LedgerType } from '../models/Ledger';
import sequelize from '../config/database';

/**
 * Service for calculating and accruing daily interest on wallets
 */
class InterestService {
  private annualRate: Decimal;

  constructor(annualRate: string = '0.275') {
    // Store annual rate as Decimal for precision
    this.annualRate = new Decimal(annualRate);
  }

  /**
   * Determine if a year is a leap year
   * @param year The year to check
   * @returns true if leap year, false otherwise
   */
  private isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  }

  /**
   * Get the number of days in a year
   * @param year The year to check
   * @returns 366 for leap years, 365 for normal years
   */
  private getDaysInYear(year: number): number {
    return this.isLeapYear(year) ? 366 : 365;
  }

  /**
   * Calculate daily interest rate for a specific date
   * @param accrualDate The date for which to calculate the rate
   * @returns Daily interest rate as Decimal
   */
  public calculateDailyRate(accrualDate: Date = new Date()): Decimal {
    const year = accrualDate.getFullYear();
    const daysInYear = this.getDaysInYear(year);
    
    // Daily rate = annual rate / days in year
    const dailyRate = this.annualRate.dividedBy(daysInYear);
    
    return dailyRate;
  }

  /**
   * Calculate daily interest for a specific balance
   * @param balance The wallet balance
   * @param accrualDate The date for interest calculation
   * @returns Interest amount as Decimal
   */
  public calculateDailyInterest(balance: Decimal, accrualDate: Date = new Date()): Decimal {
    // If balance is zero or negative, no interest accrues
    if (balance.lessThanOrEqualTo(0)) {
      return new Decimal(0);
    }

    const dailyRate = this.calculateDailyRate(accrualDate);
    
    // Interest = balance * daily rate
    const interest = balance.times(dailyRate);
    
    return interest;
  }

  /**
   * Accrue daily interest to a specific wallet
   * @param walletId The ID of the wallet
   * @param accrualDate The date for interest accrual (defaults to current date)
   * @returns Object containing wallet info and accrued interest
   */
  public async accrueInterestToWallet(
    walletId: number,
    accrualDate: Date = new Date()
  ): Promise<{ walletId: number; previousBalance: string; interestAccrued: string; newBalance: string; alreadyAccrued: boolean }> {
    // Use a transaction to ensure atomicity
    const result = await sequelize.transaction(async (transaction) => {
      // Lock the wallet row for update to prevent race conditions
      const wallet = await Wallet.findByPk(walletId, {
        lock: transaction.LOCK.UPDATE,
        transaction
      });

      if (!wallet) {
        throw new Error(`Wallet with ID ${walletId} not found`);
      }

      // Check if interest has already been accrued for this wallet on this date
      const accrualDateOnly = new Date(accrualDate);
      accrualDateOnly.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(accrualDateOnly);
      endOfDay.setUTCHours(23, 59, 59, 999);

      const existingEntry = await Ledger.findOne({
        where: {
          walletId: wallet.id,
          type: LedgerType.INTEREST,
          transactionDate: {
            [Op.between]: [accrualDateOnly, endOfDay]
          }
        },
        transaction
      });

      if (existingEntry) {
        // Interest already accrued for this date, return the current wallet state
        return {
          walletId: wallet.id,
          previousBalance: new Decimal(existingEntry.amount).negated().plus(wallet.getBalanceAsDecimal()).toFixed(8),
          interestAccrued: existingEntry.amount,
          newBalance: wallet.getBalanceAsDecimal().toFixed(8),
          alreadyAccrued: true
        };
      }

      // Get current balance as Decimal
      const currentBalance = wallet.getBalanceAsDecimal();
      const previousBalance = currentBalance.toFixed(8);

      // Calculate interest
      const interest = this.calculateDailyInterest(currentBalance, accrualDate);

      // If interest is zero, no need to update
      if (interest.equals(0)) {
        return {
          walletId: wallet.id,
          previousBalance,
          interestAccrued: '0.00000000',
          newBalance: previousBalance,
          alreadyAccrued: false
        };
      }

      // Calculate new balance
      const newBalance = currentBalance.plus(interest);

      // Update wallet balance
      wallet.setBalanceFromDecimal(newBalance);
      await wallet.save({ transaction });

      // Create ledger entry
      await Ledger.create(
        {
          walletId: wallet.id,
          amount: interest.toFixed(8),
          type: LedgerType.INTEREST,
          description: `Daily interest accrual for ${accrualDate.toISOString().split('T')[0]} at ${this.annualRate.times(100).toFixed(2)}% p.a.`,
          transactionDate: accrualDate
        },
        { transaction }
      );

      return {
        walletId: wallet.id,
        previousBalance,
        interestAccrued: interest.toFixed(8),
        newBalance: newBalance.toFixed(8),
        alreadyAccrued: false
      };
    });

    return result;
  }

  /**
   * Accrue daily interest to all wallets
   * @param accrualDate The date for interest accrual (defaults to current date)
   * @returns Array of results for each wallet
   */
  public async accrueInterestToAllWallets(
    accrualDate: Date = new Date()
  ): Promise<Array<{ walletId: number; previousBalance: string; interestAccrued: string; newBalance: string }>> {
    // Get all wallets
    const wallets = await Wallet.findAll();

    // Process each wallet
    const results = [];
    for (const wallet of wallets) {
      try {
        const result = await this.accrueInterestToWallet(wallet.id, accrualDate);
        results.push(result);
      } catch (error) {
        console.error(`Error accruing interest for wallet ${wallet.id}:`, error);
        // Continue with other wallets even if one fails
      }
    }

    return results;
  }
}

export default InterestService;