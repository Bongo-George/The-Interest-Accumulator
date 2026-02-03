import { Router, Request, Response } from 'express';
import InterestService from '../services/InterestService';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();

// Initialize interest service with configured annual rate
const annualRate = process.env.ANNUAL_INTEREST_RATE || '0.275';
const interestService = new InterestService(annualRate);

/**
 * POST /api/accrue-daily-interest
 * Accrue daily interest to one or all wallets
 * 
 * Optional body parameters:
 * - walletId: number (optional) - If provided, accrue interest only to this wallet
 * - accrualDate: string (optional) - ISO date string for the accrual date (defaults to today)
 */
router.post('/accrue-daily-interest', async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletId, accrualDate } = req.body;

    // Parse accrual date if provided
    const date = accrualDate ? new Date(accrualDate) : new Date();

    // Validate date
    if (isNaN(date.getTime())) {
      res.status(400).json({
        success: false,
        error: 'Invalid accrual date format'
      });
      return;
    }

    let results;

    if (walletId !== undefined) {
      // Validate walletId
      if (!Number.isInteger(walletId) || walletId <= 0) {
        res.status(400).json({
          success: false,
          error: 'Invalid wallet ID. Must be a positive integer.'
        });
        return;
      }

      // Accrue interest to specific wallet
      try {
        const result = await interestService.accrueInterestToWallet(walletId, date);
        results = [result];
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.status(404).json({
          success: false,
          error: errorMessage
        });
        return;
      }
    } else {
      // Accrue interest to all wallets
      results = await interestService.accrueInterestToAllWallets(date);
    }

    // Calculate total interest accrued
    const totalInterest = results.reduce((sum, r) => {
      return sum + parseFloat(r.interestAccrued);
    }, 0);

    res.status(200).json({
      success: true,
      data: {
        accrualDate: date.toISOString().split('T')[0],
        walletsProcessed: results.length,
        totalInterestAccrued: totalInterest.toFixed(8),
        results
      }
    });
  } catch (error) {
    console.error('Error accruing interest:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: errorMessage
    });
  }
});

export default router;