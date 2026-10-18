-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "RiskLevel" AS ENUM ('CONSERVATIVE', 'MODERATE', 'AGGRESSIVE');

-- CreateEnum
CREATE TYPE "TaxRegime" AS ENUM ('OLD', 'NEW');

-- CreateEnum
CREATE TYPE "UserPlan" AS ENUM ('FREE', 'PRO', 'ELITE');

-- CreateEnum
CREATE TYPE "IncomeType" AS ENUM ('SALARY', 'FREELANCE', 'BUSINESS', 'RENTAL', 'CAPITAL_GAINS', 'DIVIDEND', 'OTHER');

-- CreateEnum
CREATE TYPE "Frequency" AS ENUM ('MONTHLY', 'QUARTERLY', 'YEARLY', 'ONE_TIME');

-- CreateEnum
CREATE TYPE "ExpenseCategory" AS ENUM ('RENT', 'FOOD', 'TRANSPORT', 'EMI_HOME', 'EMI_CAR', 'EMI_PERSONAL', 'EMI_EDUCATION', 'INSURANCE', 'SUBSCRIPTION', 'EDUCATION', 'MEDICAL', 'UTILITIES', 'OTHER');

-- CreateEnum
CREATE TYPE "GoalStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'PAUSED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "InvestmentType" AS ENUM ('MUTUAL_FUND', 'STOCK', 'FD', 'BOND', 'PPF', 'NPS', 'SGB', 'ELSS', 'RD', 'OTHER');

-- CreateEnum
CREATE TYPE "InvestmentStatus" AS ENUM ('ACTIVE', 'MATURED', 'SOLD');

-- CreateEnum
CREATE TYPE "FundStatus" AS ENUM ('BUILDING', 'COMPLETE', 'USED');

-- CreateEnum
CREATE TYPE "InsuranceType" AS ENUM ('TERM', 'HEALTH', 'MOTOR', 'HOME', 'LOAN_PROTECTION', 'CRITICAL_ILLNESS');

-- CreateEnum
CREATE TYPE "InsurancePriority" AS ENUM ('CRITICAL', 'RECOMMENDED', 'OPTIONAL');

-- CreateEnum
CREATE TYPE "InsuranceStatus" AS ENUM ('SUGGESTED', 'ACTIVE', 'LAPSED');

-- CreateEnum
CREATE TYPE "AlertType" AS ENUM ('GOAL_COMPLETED', 'GOAL_AT_RISK', 'GOAL_SIP_DUE', 'STOCK_TARGET_HIT', 'STOCK_STOP_LOSS', 'MF_NAV_DROP', 'MF_UNDERPERFORMING', 'FD_MATURITY', 'BOND_MATURITY', 'BETTER_FD_AVAILABLE', 'TAX_SAVING_LIMIT', 'ADVANCE_TAX_DUE', 'FINANCIAL_YEAR_END', 'REBALANCE_NEEDED', 'HIGH_RISK_DETECTED', 'BETTER_OPTION_FOUND', 'EMERGENCY_FUNDED', 'EMERGENCY_USED', 'EMERGENCY_MILESTONE', 'INSURANCE_PREMIUM_DUE', 'INSURANCE_SUGGESTED', 'CORPUS_MILESTONE', 'EMI_COMPLETED');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "avatar" TEXT,
    "googleId" TEXT,
    "riskLevel" "RiskLevel" NOT NULL DEFAULT 'MODERATE',
    "taxRegime" "TaxRegime" NOT NULL DEFAULT 'NEW',
    "occupation" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "age" INTEGER,
    "dependents" INTEGER NOT NULL DEFAULT 0,
    "dependentDetails" TEXT,
    "earningMembers" INTEGER NOT NULL DEFAULT 1,
    "cityType" TEXT NOT NULL DEFAULT 'NON_METRO',
    "hasActiveLoans" BOOLEAN NOT NULL DEFAULT false,
    "primaryGoal" TEXT NOT NULL DEFAULT 'RETIREMENT',
    "gender" TEXT,
    "spouseDependent" BOOLEAN NOT NULL DEFAULT false,
    "parentsDependent" BOOLEAN NOT NULL DEFAULT false,
    "childrenCount" INTEGER NOT NULL DEFAULT 0,
    "siblingCount" INTEGER NOT NULL DEFAULT 0,
    "monthlyIncomeRange" TEXT,
    "maritalStatus" TEXT,
    "onboarded" BOOLEAN NOT NULL DEFAULT false,
    "plan" "UserPlan" NOT NULL DEFAULT 'FREE',
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_tokens" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);

-- CreateTable
CREATE TABLE "incomes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "IncomeType" NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "frequency" "Frequency" NOT NULL DEFAULT 'MONTHLY',
    "tdsDeducted" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "tdsSection" TEXT,
    "creditDay" INTEGER,
    "creditMode" TEXT NOT NULL DEFAULT 'BANK',
    "bankAccountId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "incomes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" "ExpenseCategory" NOT NULL,
    "name" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "frequency" "Frequency" NOT NULL DEFAULT 'MONTHLY',
    "isEMI" BOOLEAN NOT NULL DEFAULT false,
    "emiMonthsLeft" INTEGER,
    "emiStartDate" TIMESTAMP(3),
    "loanType" TEXT,
    "bankName" TEXT,
    "bankAccountId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bank_accounts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountType" TEXT NOT NULL DEFAULT 'SAVINGS',
    "accountAlias" TEXT NOT NULL,
    "lastFourDigits" TEXT,
    "openingBalance" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "goals" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "emoji" TEXT NOT NULL DEFAULT 'goal',
    "targetAmount" DOUBLE PRECISION NOT NULL,
    "currentAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deadline" TIMESTAMP(3) NOT NULL,
    "monthlySIP" DOUBLE PRECISION NOT NULL,
    "instrument" TEXT NOT NULL,
    "schemeCode" TEXT,
    "schemeName" TEXT,
    "expectedReturn" DOUBLE PRECISION NOT NULL DEFAULT 7.5,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "status" "GoalStatus" NOT NULL DEFAULT 'ACTIVE',
    "aiSuggestion" TEXT,
    "completedAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investments" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "InvestmentType" NOT NULL,
    "name" TEXT NOT NULL,
    "schemeCode" TEXT,
    "symbol" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "units" DOUBLE PRECISION,
    "buyPrice" DOUBLE PRECISION,
    "currentValue" DOUBLE PRECISION,
    "returns" DOUBLE PRECISION DEFAULT 0,
    "startDate" TIMESTAMP(3) NOT NULL,
    "maturityDate" TIMESTAMP(3),
    "status" "InvestmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "goalId" TEXT,
    "isCorpus" BOOLEAN NOT NULL DEFAULT false,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "investments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "emergency_funds" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetAmount" DOUBLE PRECISION NOT NULL,
    "currentAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "instrument" TEXT NOT NULL DEFAULT 'Liquid Mutual Fund',
    "schemeCode" TEXT,
    "schemeName" TEXT,
    "status" "FundStatus" NOT NULL DEFAULT 'BUILDING',
    "monthsCovered" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyAlloc" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "emergency_funds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurances" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "InsuranceType" NOT NULL,
    "provider" TEXT,
    "coverAmount" DOUBLE PRECISION NOT NULL,
    "premium" DOUBLE PRECISION NOT NULL,
    "frequency" "Frequency" NOT NULL DEFAULT 'YEARLY',
    "priority" "InsurancePriority" NOT NULL,
    "status" "InsuranceStatus" NOT NULL DEFAULT 'SUGGESTED',
    "reason" TEXT NOT NULL,
    "nextDueDate" TIMESTAMP(3),
    "policyNo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "insurances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tax_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "regime" "TaxRegime" NOT NULL DEFAULT 'NEW',
    "grossIncome" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxableIncome" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxLiability" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deductions80C" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "deductions80D" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "npsAdditional" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hraDeduction" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "homeLoanInterest" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "otherDeductions" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "taxSaved" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "remainingLimit80C" DOUBLE PRECISION NOT NULL DEFAULT 150000,
    "financialYear" TEXT NOT NULL DEFAULT '2025-26',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tax_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "corpus" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetAmount" DOUBLE PRECISION NOT NULL DEFAULT 10000000,
    "currentValue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "monthlyInvestment" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "expectedReturn" DOUBLE PRECISION NOT NULL DEFAULT 11,
    "timelineYears" INTEGER NOT NULL DEFAULT 20,
    "projections" TEXT NOT NULL,
    "allocation" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "corpus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "alerts" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "AlertType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "data" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "alerts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_data" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "data" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entityId" TEXT,
    "ipAddress" TEXT,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_mfa_records" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "totpSecret" TEXT NOT NULL,
    "isSetupDone" BOOLEAN NOT NULL DEFAULT false,
    "lastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_mfa_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_otp_challenges" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "otpHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");

-- CreateIndex
CREATE INDEX "accounts_userId_idx" ON "accounts"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_provider_providerAccountId_key" ON "accounts"("provider", "providerAccountId");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_sessionToken_key" ON "sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE INDEX "incomes_userId_idx" ON "incomes"("userId");

-- CreateIndex
CREATE INDEX "incomes_bankAccountId_idx" ON "incomes"("bankAccountId");

-- CreateIndex
CREATE INDEX "expenses_userId_idx" ON "expenses"("userId");

-- CreateIndex
CREATE INDEX "expenses_userId_isEMI_idx" ON "expenses"("userId", "isEMI");

-- CreateIndex
CREATE INDEX "expenses_bankAccountId_idx" ON "expenses"("bankAccountId");

-- CreateIndex
CREATE INDEX "bank_accounts_userId_idx" ON "bank_accounts"("userId");

-- CreateIndex
CREATE INDEX "goals_userId_idx" ON "goals"("userId");

-- CreateIndex
CREATE INDEX "goals_userId_status_idx" ON "goals"("userId", "status");

-- CreateIndex
CREATE INDEX "investments_userId_idx" ON "investments"("userId");

-- CreateIndex
CREATE INDEX "investments_userId_type_idx" ON "investments"("userId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "emergency_funds_userId_key" ON "emergency_funds"("userId");

-- CreateIndex
CREATE INDEX "insurances_userId_idx" ON "insurances"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "tax_profiles_userId_key" ON "tax_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "corpus_userId_key" ON "corpus"("userId");

-- CreateIndex
CREATE INDEX "alerts_userId_idx" ON "alerts"("userId");

-- CreateIndex
CREATE INDEX "alerts_userId_read_idx" ON "alerts"("userId", "read");

-- CreateIndex
CREATE INDEX "chat_messages_userId_idx" ON "chat_messages"("userId");

-- CreateIndex
CREATE INDEX "chat_messages_userId_createdAt_idx" ON "chat_messages"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "market_data_type_idx" ON "market_data"("type");

-- CreateIndex
CREATE UNIQUE INDEX "market_data_type_code_key" ON "market_data"("type", "code");

-- CreateIndex
CREATE INDEX "audit_logs_userId_idx" ON "audit_logs"("userId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "admin_mfa_records_userId_key" ON "admin_mfa_records"("userId");

-- CreateIndex
CREATE INDEX "admin_mfa_records_userId_idx" ON "admin_mfa_records"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "admin_otp_challenges_userId_key" ON "admin_otp_challenges"("userId");

-- CreateIndex
CREATE INDEX "admin_otp_challenges_userId_idx" ON "admin_otp_challenges"("userId");

