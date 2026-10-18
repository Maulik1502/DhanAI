import { db } from '@/lib/db';
import { getAIAdvisorResponse } from '@/lib/ai/advisor';
import { fail, ok, readJson, requireUserId } from '@/lib/api/responses';

import { isDemoUser, getDemoData } from '@/lib/demo-data';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  if (isDemoUser(auth.userId)) {
    return ok(getDemoData().aiChatDemo);
  }

  const messages = await db.chatMessage.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'asc' }, take: 50 });
  return ok(messages);
}

export async function POST(request: Request) {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  if (isDemoUser(auth.userId)) {
    return ok({
      id: 'demo-msg-' + Date.now(),
      role: 'assistant',
      content: '🤖 [Demo Mode AI Copilot]: In product tour mode, I provide simulated financial advisory using static dummy data. To connect live AI models (Claude/OpenAI), sign in with Google!',
      providerUsed: 'DEMO_STATIC_MOCK',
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

    const assistant = await db.chatMessage.create({ data: { userId: auth.userId, role: 'assistant', content: reply } });
    return ok({ ...assistant, providerUsed, cached });
  } catch (error) {
    return fail(error);
  }
}
