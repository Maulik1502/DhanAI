import { db } from '@/lib/db';

export async function ensureDemoDataSeeded(userId: string) {
  try {
    // 1. Ensure Demo User Profile exists
    const existingUser = await db.user.findUnique({ where: { id: userId } });
    if (!existingUser) {
      await db.user.create({
        data: {
          id: userId,
          email: 'demo@dhanai.com',
          name: 'Demo Investor',
          onboarded: true,
          plan: 'PRO',
          riskLevel: 'MODERATE',
          taxRegime: 'NEW',
          occupation: 'Senior Software Engineer',
          age: 29,
          dependents: 1,
        },
      });
    } else if (!existingUser.onboarded) {
      await db.user.update({
        where: { id: userId },
        data: { onboarded: true },
      });
    }

    // 2. Ensure Incomes exist
    const incomeCount = await db.income.count({ where: { userId } });
    if (incomeCount === 0) {
      await db.income.createMany({
        data: [
          {
            userId,
            name: 'Primary Salary (Tech Corp)',
            type: 'SALARY',
            amount: 150000,
            frequency: 'MONTHLY',
            isActive: true,
          },
          {
            userId,
            name: 'Rental Income (Suburban Apt)',
            type: 'RENTAL',
            amount: 15000,
            frequency: 'MONTHLY',
            isActive: true,
          },
        ],
      });
    }

    // 3. Ensure Expenses exist
    const expenseCount = await db.expense.count({ where: { userId } });
    if (expenseCount === 0) {
      await db.expense.createMany({
        data: [
          {
            userId,
            name: 'Apartment Rent / Maintenance',
            category: 'RENT',
            amount: 32000,
            frequency: 'MONTHLY',
            isEMI: false,
            isActive: true,
          },
          {
            userId,
            name: 'Home Loan EMI (HDFC Bank)',
            category: 'EMI_HOME',
            amount: 28000,
            frequency: 'MONTHLY',
            isEMI: true,
            emiMonthsLeft: 180,
            loanType: 'Home Loan',
            bankName: 'HDFC Bank',
            isActive: true,
          },
          {
            userId,
            name: 'Groceries & Household Needs',
            category: 'FOOD',
            amount: 15000,
            frequency: 'MONTHLY',
            isEMI: false,
            isActive: true,
          },
          {
            userId,
            name: 'Utilities (Electricity & Wifi)',
            category: 'UTILITIES',
            amount: 6000,
            frequency: 'MONTHLY',
            isEMI: false,
            isActive: true,
          },
        ],
      });
    }

    // 4. Ensure Goals exist
    const goalCount = await db.goal.count({ where: { userId } });
    if (goalCount === 0) {
      await db.goal.createMany({
        data: [
          {
            userId,
            name: 'Home Down Payment',
            emoji: '🏠',
            targetAmount: 5000000,
            currentAmount: 1850000,
            deadline: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000),
            monthlySIP: 45000,
            instrument: 'Flexi-Cap Equity Mutual Fund',
            expectedReturn: 12,
            priority: 1,
            status: 'ACTIVE',
          },
          {
            userId,
            name: 'Retirement Corpus (₹10 Cr Target)',
            emoji: '🌴',
            targetAmount: 100000000,
            currentAmount: 1250000,
            deadline: new Date(Date.now() + 20 * 365 * 24 * 60 * 60 * 1000),
            monthlySIP: 35000,
            instrument: 'Nifty 50 Index + Midcap SIP',
            expectedReturn: 12.5,
            priority: 2,
            status: 'ACTIVE',
          },
        ],
      });
    }

    // 5. Ensure Emergency Fund exists
    const emergency = await db.emergencyFund.findUnique({ where: { userId } });
    if (!emergency) {
      await db.emergencyFund.create({
        data: {
          userId,
          targetAmount: 480000,
          currentAmount: 420000,
          instrument: 'Nippon India Liquid Fund',
          monthsCovered: 5.25,
          monthlyAlloc: 10000,
          status: 'BUILDING',
        },
      });
    }

    // 6. Ensure Tax Profile exists
    const taxProfile = await db.taxProfile.findUnique({ where: { userId } });
    if (!taxProfile) {
      await db.taxProfile.create({
        data: {
          userId,
          regime: 'NEW',
          grossIncome: 1980000,
          taxableIncome: 1905000,
          taxLiability: 245000,
          deductions80C: 150000,
          deductions80D: 25000,
          npsAdditional: 50000,
          financialYear: '2025-26',
        },
      });
    }

    // 7. Ensure Investments exist
    const investmentCount = await db.investment.count({ where: { userId } });
    if (investmentCount === 0) {
      await db.investment.createMany({
        data: [
          {
            userId,
            name: 'Parag Parikh Flexi Cap Fund Direct-Growth',
            type: 'MUTUAL_FUND',
            amount: 850000,
            currentValue: 1020000,
            returns: 20.0,
            startDate: new Date('2023-01-15'),
            status: 'ACTIVE',
          },
          {
            userId,
            name: 'UTI Nifty 50 Index Fund Direct-Growth',
            type: 'MUTUAL_FUND',
            amount: 600000,
            currentValue: 710000,
            returns: 18.3,
            startDate: new Date('2023-03-10'),
            status: 'ACTIVE',
          },
          {
            userId,
            name: 'HDFC Bank Tax Saver Fixed Deposit (7.75%)',
            type: 'FD',
            amount: 150000,
            currentValue: 168000,
            returns: 7.75,
            startDate: new Date('2024-04-01'),
            maturityDate: new Date('2029-04-01'),
            status: 'ACTIVE',
          },
        ],
      });
    }

    // 8. Ensure Bank Accounts exist
    const bankCount = await db.bankAccount.count({ where: { userId } });
    if (bankCount === 0) {
      await db.bankAccount.createMany({
        data: [
          {
            userId,
            bankName: 'HDFC Bank',
            accountType: 'SALARY',
            accountAlias: 'Primary Salary Account',
            lastFourDigits: '4192',
            openingBalance: 185000,
            isActive: true,
            note: 'Tech Corp monthly salary credited here',
          },
          {
            userId,
            bankName: 'SBI',
            accountType: 'SAVINGS',
            accountAlias: 'SBI Family Savings',
            lastFourDigits: '8310',
            openingBalance: 65000,
            isActive: true,
            note: 'Emergency cash & household bills',
          },
          {
            userId,
            bankName: 'ICICI Bank',
            accountType: 'SAVINGS',
            accountAlias: 'ICICI Investment Sweep',
            lastFourDigits: '9021',
            openingBalance: 170000,
            isActive: true,
            note: 'Mutual fund SIP auto-debits',
          },
        ],
      });
    }

    // 9. Ensure Insurances exist
    const insuranceCount = await db.insurance.count({ where: { userId } });
    if (insuranceCount === 0) {
      await db.insurance.createMany({
        data: [
          {
            userId,
            type: 'TERM',
            provider: 'HDFC Life Click 2 Protect',
            coverAmount: 15000000,
            premium: 16500,
            frequency: 'YEARLY',
            priority: 'CRITICAL',
            status: 'ACTIVE',
            reason: 'Primary breadwinner income replacement cover',
            nextDueDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
            policyNo: 'HD-TERM-99214',
          },
          {
            userId,
            type: 'HEALTH',
            provider: 'Care Supreme Comprehensive Floater',
            coverAmount: 1500000,
            premium: 18000,
            frequency: 'YEARLY',
            priority: 'CRITICAL',
            status: 'ACTIVE',
            reason: 'Family Floater covering self, spouse, and parent',
            nextDueDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
            policyNo: 'CARE-MED-44120',
          },
        ],
      });
    }

    // 10. Ensure Corpus exists
    const corpus = await db.corpus.findUnique({ where: { userId } });
    if (!corpus) {
      await db.corpus.create({
        data: {
          userId,
          targetAmount: 100000000,
          currentValue: 1850000,
          monthlyInvestment: 35000,
          expectedReturn: 12.5,
          timelineYears: 20,
          projections: '{}',
          allocation: JSON.stringify({ equity: 70, debt: 20, gold: 10 }),
        },
      });
    }
  } catch (err) {
    console.error('Demo data seed error:', err);
  }
}
