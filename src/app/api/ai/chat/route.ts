import { db } from '@/lib/db';
import { getAIAdvisorResponse } from '@/lib/ai/advisor';
import { fail, ok, readJson, requireUserId } from '@/lib/api/responses';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const messages = await db.chatMessage.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'asc' }, take: 50 });
  return ok(messages);
}

export async function POST(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  // Feature Gate: Check if AI_CHAT is globally enabled in Admin Panel
  const { getAIFeatureConfig, logAIUsage } = await import('@/lib/ai/usage-logger');
  const aiConfig = await getAIFeatureConfig('AI_CHAT');
  if (!aiConfig.isEnabled) {
    return ok({
      id: 'disabled-msg-' + Date.now(),
      role: 'assistant',
      content: 'ℹ️ The AI Chat Copilot is temporarily paused by platform administrators for scheduled maintenance. You can still view your budgets, goals, and tax reports.',
      providerUsed: 'SYSTEM_MAINTENANCE_FALLBACK',
      cached: true,
    });
  }

  // Credit Gate: Check and deduct credit for AI chat usage
  const dbUserPlan = (await db.user.findUnique({ where: { id: auth.userId }, select: { plan: true } }))?.plan || 'FREE';
  const { checkAndDeductCredits } = await import('@/lib/credits/gate');
  const gate = await checkAndDeductCredits(auth.userId, dbUserPlan, 'AI_CHAT');
  if (!gate.allowed) {
    return Response.json(
      {
        success: false,
        error: gate.reason,
        code: 'CREDITS_EXHAUSTED',
        balance: gate.balance,
        nextTopUpDate: gate.nextTopUpDate,
      },
      { status: 402 }
    );
  }

  const callStartTime = Date.now();

  try {
    const body = await readJson<{ message?: string }>(request);
    const message = body.message || 'Review my finances';
    const [user, incomes, expenses, goals, investments, insurances, taxProfile] = await Promise.all([
      db.user.findUnique({ where: { id: auth.userId } }),
      db.income.findMany({ where: { userId: auth.userId, isActive: true } }),
      db.expense.findMany({ where: { userId: auth.userId, isActive: true } }),
      db.goal.findMany({ where: { userId: auth.userId, status: 'ACTIVE' } }),
      db.investment.findMany({ where: { userId: auth.userId, status: 'ACTIVE' } }),
      db.insurance.findMany({ where: { userId: auth.userId, status: 'ACTIVE' } }),
      db.taxProfile.findUnique({ where: { userId: auth.userId } }),
    ]);

    await db.chatMessage.create({ data: { userId: auth.userId, role: 'user', content: message } });
    
    const { response: reply, providerUsed, cached } = await getAIAdvisorResponse(
      message,
      { user, incomes, expenses, goals, investments, insurances, taxProfile },
      auth.userId
    );

    const promptTokens = Math.round(message.length / 3.8);
    const responseTokens = Math.round(reply.length / 3.8);
    const totalTokens = promptTokens + responseTokens;
    const latencyMs = Date.now() - callStartTime;

    const assistant = await db.chatMessage.create({
      data: {
        userId: auth.userId,
        role: 'assistant',
        content: reply,
        providerUsed: providerUsed || 'Multi-AI Fallback',
        tokens: totalTokens,
      },
    });

    // Asynchronously log usage to DB & trigger cost spike alerts if threshold reached
    logAIUsage({
      userId: auth.userId,
      userEmail: user?.email,
      featureKey: 'AI_CHAT',
      provider: providerUsed || 'Multi-AI Engine',
      promptTokens,
      responseTokens,
      totalTokens,
      latencyMs,
      cached: Boolean(cached),
      creditsCharged: (gate as any).creditsDeducted || 1,
      success: true,
    }).catch(() => {});

    return ok({ ...assistant, providerUsed, cached });
  } catch (error: any) {
    logAIUsage({
      userId: auth.userId,
      featureKey: 'AI_CHAT',
      provider: 'FAILED',
      latencyMs: Date.now() - callStartTime,
      success: false,
      errorCode: error?.message || 'Chat generation error',
    }).catch(() => {});

    return fail(error);
  }
}
