import { z } from 'zod';
import { db } from '@/lib/db';
import { fail, ok, requireUserId, requireWritableUserId, validateJson } from '@/lib/api/responses';
import { toMonthly } from '@/lib/calculators';

const frequency = z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY', 'ONE_TIME']);
const incomeType = z.enum(['SALARY', 'FREELANCE', 'BUSINESS', 'RENTAL', 'CAPITAL_GAINS', 'DIVIDEND', 'OTHER']);
const expenseCategory = z.enum(['RENT', 'FOOD', 'TRANSPORT', 'EMI_HOME', 'EMI_CAR', 'EMI_PERSONAL', 'EMI_EDUCATION', 'INSURANCE', 'SUBSCRIPTION', 'EDUCATION', 'MEDICAL', 'UTILITIES', 'OTHER']);
const incomeSchema = z.object({
  kind: z.literal('income'),
  type: incomeType.optional(),
  name: z.string().min(1),
  amount: z.number().nonnegative(),
  frequency: frequency.optional(),
  tdsDeducted: z.number().nonnegative().optional(),
  tdsSection: z.string().optional(),
  creditDay: z.number().int().min(1).max(31).optional(),
  creditMode: z.enum(['BANK', 'CASH']).optional(),
  bankAccountId: z.string().optional(),
  note: z.string().optional(),
});
const expenseSchema = z.object({
  kind: z.literal('expense'),
  category: expenseCategory.optional(),
  name: z.string().min(1),
  amount: z.number().nonnegative(),
  frequency: frequency.optional(),
  isEMI: z.boolean().optional(),
  emiMonthsLeft: z.number().int().nonnegative().optional(),
  loanType: z.string().optional(),
  bankName: z.string().optional(),
  bankAccountId: z.string().optional(),
  note: z.string().optional(),
});
const createSchema = z.discriminatedUnion('kind', [incomeSchema, expenseSchema]);
const updateIncomeSchema = incomeSchema.partial().extend({ kind: z.literal('income'), id: z.string().min(1) });
const updateExpenseSchema = expenseSchema.partial().extend({ kind: z.literal('expense'), id: z.string().min(1) });
const updateSchema = z.discriminatedUnion('kind', [updateIncomeSchema, updateExpenseSchema]);
const deleteSchema = z.object({ kind: z.enum(['income', 'expense']), id: z.string().min(1) });

import { isDemoUser, getDemoData } from '@/lib/demo-data';

export async function GET() {
  const auth = await requireUserId();
  if ('error' in auth) return auth.error;

  const [incomes, expenses] = await Promise.all([
    db.income.findMany({ where: { userId: auth.userId, isActive: true }, orderBy: { createdAt: 'desc' } }).catch(() => []),
    db.expense.findMany({ where: { userId: auth.userId, isActive: true }, orderBy: { createdAt: 'desc' } }).catch(() => []),
  ]);

  const monthlyIncome = incomes.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency as any), 0);
  const monthlyExpenses = expenses.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency as any), 0);
  const monthlyEmi = expenses.filter((item) => item.isEMI).reduce((sum, item) => sum + toMonthly(item.amount, item.frequency as any), 0);
  return ok({ incomes, expenses, summary: { monthlyIncome, monthlyExpenses, monthlyEmi, surplus: monthlyIncome - monthlyExpenses } });
}

export async function POST(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;
  try {
    const body = await validateJson(request, createSchema);
    if (body.kind === 'income') {
      const created = await db.income.create({
        data: {
          userId: auth.userId,
          type: body.type ?? 'SALARY',
          name: body.name,
          amount: body.amount,
          frequency: body.frequency ?? 'MONTHLY',
          tdsDeducted: body.tdsDeducted ?? 0,
          tdsSection: body.tdsSection,
          creditDay: body.creditDay,
          creditMode: body.creditMode ?? 'BANK',
          bankAccountId: body.creditMode === 'CASH' ? null : (body.bankAccountId ?? null),
          note: body.note,
        },
      });
      return ok(created, 'Income added', 201);
    }
    const createdExp = await db.expense.create({
      data: {
        userId: auth.userId,
        category: body.category ?? 'OTHER',
        name: body.name,
        amount: body.amount,
        frequency: body.frequency ?? 'MONTHLY',
        isEMI: body.isEMI ?? false,
        emiMonthsLeft: body.emiMonthsLeft,
        loanType: body.loanType,
        bankName: body.bankName,
        bankAccountId: body.bankAccountId ?? null,
        note: body.note,
      },
    });
    return ok(createdExp, 'Expense added', 201);
  } catch (error) { return fail(error, 400); }
}

export async function PATCH(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;
  try {
    const body = await validateJson(request, updateSchema);
    if (body.kind === 'income') {
      await db.income.updateMany({
        where: { id: body.id, userId: auth.userId },
        data: {
          type: body.type,
          name: body.name,
          amount: body.amount,
          frequency: body.frequency,
          tdsDeducted: body.tdsDeducted,
          tdsSection: body.tdsSection,
          creditDay: body.creditDay,
          creditMode: body.creditMode,
          bankAccountId: body.creditMode === 'CASH' ? null : body.bankAccountId,
          note: body.note,
        },
      });
      return ok({ id: body.id }, 'Income updated');
    }
    await db.expense.updateMany({
      where: { id: body.id, userId: auth.userId },
      data: {
        category: body.category,
        name: body.name,
        amount: body.amount,
        frequency: body.frequency,
        isEMI: body.isEMI,
        emiMonthsLeft: body.emiMonthsLeft,
        loanType: body.loanType,
        bankName: body.bankName,
        bankAccountId: body.bankAccountId,
        note: body.note,
      },
    });
    return ok({ id: body.id }, 'Expense updated');
  } catch (error) { return fail(error, 400); }
}

export async function DELETE(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;
  try {
    const body = await validateJson(request, deleteSchema);
    if (body.kind === 'income') {
      await db.income.deleteMany({
        where: { id: body.id, userId: auth.userId },
      }).catch(() => {});
    } else {
      await db.expense.deleteMany({
        where: { id: body.id, userId: auth.userId },
      }).catch(() => {});
    }
    return ok({ id: body.id }, `${body.kind} deleted`);
  } catch (error) { return fail(error, 400); }
}
