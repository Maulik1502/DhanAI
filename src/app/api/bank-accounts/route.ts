import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, fail, validateJson, requireUserId, requireWritableUserId } from '@/lib/api/responses';
import { toMonthly } from '@/lib/calculators';

const bankAccountSchema = z.object({
  bankName:       z.string().min(1),
  accountType:    z.enum(['SAVINGS', 'CURRENT', 'SALARY', 'ZERO_BALANCE']).default('SAVINGS'),
  accountAlias:   z.string().min(1),
  lastFourDigits: z.string().max(4).optional(),
  openingBalance: z.number().nonnegative().default(0),
  note:           z.string().optional(),
});

const updateSchema = bankAccountSchema.partial().extend({ id: z.string().min(1) });
const deleteSchema = z.object({ id: z.string().min(1) });

/** Compute running balance for a bank account from its incomes and expenses */
async function computeBalance(accountId: string, openingBalance: number): Promise<number> {
  const [incomes, expenses] = await Promise.all([
    db.income.findMany({ where: { bankAccountId: accountId, isActive: true } }),
    db.expense.findMany({ where: { bankAccountId: accountId, isActive: true } }),
  ]);

  const monthlyCredits  = incomes.reduce((s, i) => s + toMonthly(i.amount - (i.tdsDeducted ?? 0), i.frequency), 0);
  const monthlyDebits   = expenses.reduce((s, e) => s + toMonthly(e.amount, e.frequency), 0);

  // Balance = opening + net monthly inflow (we show a snapshot of 1 month's net)
  return openingBalance + monthlyCredits - monthlyDebits;
}

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const accounts = await db.bankAccount.findMany({
    where: { userId: auth.userId, isActive: true },
    orderBy: { createdAt: 'asc' },
    include: {
      incomes:  { where: { isActive: true }, select: { amount: true, frequency: true, tdsDeducted: true } },
      expenses: { where: { isActive: true }, select: { amount: true, frequency: true } },
    },
  });

  const result = accounts.map((acc) => {
    const monthlyCredits = acc.incomes.reduce((s, i) => s + toMonthly(i.amount - (i.tdsDeducted ?? 0), i.frequency), 0);
    const monthlyDebits  = acc.expenses.reduce((s, e) => s + toMonthly(e.amount, e.frequency), 0);
    const balance        = acc.openingBalance + monthlyCredits - monthlyDebits;
    return { ...acc, monthlyCredits, monthlyDebits, balance };
  });

  const totalBalance   = result.reduce((s, a) => s + a.balance, 0);
  const totalMonthlyIn = result.reduce((s, a) => s + a.monthlyCredits, 0);

  return ok({ accounts: result, totalBalance, totalMonthlyIn });
}

export async function POST(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await validateJson(request, bankAccountSchema);
    const created = await db.bankAccount.create({
      data: { userId: auth.userId, ...body },
    });
    const balance = await computeBalance(created.id, created.openingBalance);
    return ok({ ...created, balance }, 'Bank account added', 201);
  } catch (error) { return fail(error, 400); }
}

export async function PATCH(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await validateJson(request, updateSchema);
    const { id, ...data } = body;
    await db.bankAccount.updateMany({ where: { id, userId: auth.userId }, data });
    return ok({ id }, 'Bank account updated');
  } catch (error) { return fail(error, 400); }
}

export async function DELETE(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const body = await validateJson(request, deleteSchema);
    await Promise.allSettled([
      db.income.updateMany({ where: { bankAccountId: body.id, userId: auth.userId }, data: { bankAccountId: null } }),
      db.expense.updateMany({ where: { bankAccountId: body.id, userId: auth.userId }, data: { bankAccountId: null } }),
    ]);
    await db.bankAccount.deleteMany({ where: { id: body.id, userId: auth.userId } }).catch(() => {});
    return ok({ id: body.id }, 'Bank account deleted');
  } catch (error) { return fail(error, 400); }
}
