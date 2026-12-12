import { db } from '@/lib/db';

/**
 * Ensures default platform operational records exist in PostgreSQL:
 * 1. Default Scheduled Tasks (Crons)
 * 2. Default AI Feature Configs
 * 3. Initial Administrative Alerts
 */
export async function ensurePlatformDefaultsSeeded() {
  try {
    // 1. Seed Scheduled Tasks
    const defaultTasks = [
      {
        key: 'MONTHLY_CREDIT_TOPUP',
        label: 'Monthly Credit Quota Top-Up & Notifications',
        description: 'Auto-dispenses monthly AI credits to all active investors up to tier limits (FREE/PRO/ELITE) in 500-user chunked cursor batches and issues credit alerts.',
        cronExpression: '0 0 1 * *', // 1st of every month at midnight
        isEnabled: true,
      },
      {
        key: 'AI_HEALTH_CHECK',
        label: 'Multi-LLM Health Check & Latency Ping',
        description: 'Probes Gemini, Claude, and OpenAI provider APIs, checks token availability, and records real-time latency diagnostics.',
        cronExpression: '*/5 * * * *', // Every 5 minutes
        isEnabled: true,
      },
      {
        key: 'MARKET_DATA_SYNC',
        label: 'Emergency Deals & Market Yields Sync',
        description: 'Refreshes verified Liquid Funds, Sweep-in FDs, and Arbitrage yields in marketData cache and purges expired Redis entries.',
        cronExpression: '0 9 * * *', // Daily at 9:00 AM
        isEnabled: true,
      },
      {
        key: 'THRESHOLD_CHECK',
        label: 'Partner Monetization Milestone & Canary Monitor',
        description: 'Monitors total verified user count milestones, triggers automated activation of partner modules, and adjusts canary traffic.',
        cronExpression: '0 * * * *', // Every hour
        isEnabled: true,
      },
      {
        key: 'AUDIT_LOG_ARCHIVAL',
        label: 'Regulatory Audit Log Maintenance & Retention',
        description: 'Verifies data retention integrity and compresses audit trail records older than 90 days for SEBI/RBI compliance reporting.',
        cronExpression: '0 2 * * 0', // Weekly on Sunday at 2:00 AM
        isEnabled: false,
      },
    ];

    for (const t of defaultTasks) {
      await db.scheduledTask.upsert({
        where: { key: t.key },
        create: t,
        update: {
          label: t.label,
          description: t.description,
        },
      });
    }

    // 2. Seed AI Feature Configurations
    const defaultAIConfigs = [
      {
        key: 'AI_CHAT',
        label: 'Interactive Financial Copilot Chat',
        description: 'Primary natural language financial copilot providing personalized cashflow, debt, and investment guidance.',
        isEnabled: true,
        preferredProvider: null, // multi-provider auto fallback
        maxTokensPerCall: 2000,
        cacheEnabled: true,
        cacheTtlSeconds: 3600,
        dailyCallLimit: 0,
        monthlyCostCapInr: 0,
        alertThresholdInr: 1000,
      },
      {
        key: 'AI_ANALYZE',
        label: 'Cashflow & Surplus Intelligence Engine',
        description: 'Deep analytical calculations computing surplus, savings rate, 50-30-20 budget breakdown, and debt stress score.',
        isEnabled: true,
        preferredProvider: null,
        maxTokensPerCall: 1500,
        cacheEnabled: true,
        cacheTtlSeconds: 86400,
        dailyCallLimit: 0,
        monthlyCostCapInr: 0,
        alertThresholdInr: 500,
      },
      {
        key: 'AI_SUGGEST',
        label: 'Tax Regime & Deduction Advisory',
        description: 'Automatic comparison between New and Old Tax Regimes under Budget 2024 with 80C, 80D, and NPS optimization.',
        isEnabled: true,
        preferredProvider: null,
        maxTokensPerCall: 1500,
        cacheEnabled: true,
        cacheTtlSeconds: 86400,
        dailyCallLimit: 0,
        monthlyCostCapInr: 0,
        alertThresholdInr: 500,
      },
      {
        key: 'INSURANCE_COPILOT',
        label: 'Insurance Coverage & Policy Analyzer',
        description: 'Rule-backed AI assessing Human Life Value (HLV), health sum insured adequacy, and partner plan recommendations.',
        isEnabled: true,
        preferredProvider: null,
        maxTokensPerCall: 2500,
        cacheEnabled: true,
        cacheTtlSeconds: 43200,
        dailyCallLimit: 0,
        monthlyCostCapInr: 0,
        alertThresholdInr: 1000,
      },
      {
        key: 'TAX_ADVISOR',
        label: 'CA Tax Simulation & Capital Gains Advisory',
        description: 'Evaluates short-term and long-term equity capital gains (STCG/LTCG) with Section 87A rebate and surcharge checks.',
        isEnabled: true,
        preferredProvider: null,
        maxTokensPerCall: 2000,
        cacheEnabled: true,
        cacheTtlSeconds: 3600,
        dailyCallLimit: 0,
        monthlyCostCapInr: 0,
        alertThresholdInr: 1000,
      },
    ];

    for (const a of defaultAIConfigs) {
      await db.aIFeatureConfig.upsert({
        where: { key: a.key },
        create: a,
        update: {
          label: a.label,
          description: a.description,
        },
      });
    }

    // 3. Ensure a starter operational alert exists if table empty
    const alertCount = await db.adminAlert.count();
    if (alertCount === 0) {
      await db.adminAlert.create({
        data: {
          type: 'SYSTEM_OPERATIONAL_READY',
          severity: 'INFO',
          title: 'DhanAI Governance Console Initialized',
          message: 'All platform automation tasks, multi-LLM routing, and maker/checker pipelines are operational.',
          actionUrl: '/admin/scheduler',
        },
      });
    }
  } catch (err) {
    console.error('[Platform Seed] Error ensuring platform defaults:', err);
  }
}
