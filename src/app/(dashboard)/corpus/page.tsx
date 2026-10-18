import { db } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { calcCorpusProjections, CORPUS_RETURNS } from '@/lib/calculators';
import { redirect } from 'next/navigation';
import { CorpusView } from '@/components/corpus/corpus-view';

export default async function CorpusPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const riskLevel = user.riskLevel || 'MODERATE';
  const allocation = CORPUS_RETURNS[riskLevel] || { equity: 0.5, debt: 0.4, gold: 0.1, expectedReturn: 11 };

  const corpus = await db.corpus
    .upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        targetAmount: 10000000,
        currentValue: 450000,
        monthlyInvestment: 25000,
        expectedReturn: allocation.expectedReturn,
        projections: JSON.stringify(calcCorpusProjections(450000, 25000, allocation.expectedReturn)),
        allocation: JSON.stringify(allocation),
      },
      update: {},
    })
    .catch(() => ({
      id: 'corpus-1',
      userId: user.id,
      targetAmount: 30000000,
      currentValue: 450000,
      monthlyInvestment: 25000,
      expectedReturn: allocation.expectedReturn,
      timelineYears: 20,
      projections: JSON.stringify(calcCorpusProjections(450000, 25000, allocation.expectedReturn)),
      allocation: JSON.stringify(allocation),
    }));

  let projections: Record<string, number> = {};
  try {
    projections = typeof corpus.projections === 'string' ? JSON.parse(corpus.projections) : corpus.projections;
  } catch {
    projections = calcCorpusProjections(450000, 25000, allocation.expectedReturn);
  }

  return (
    <CorpusView
      corpus={{
        currentValue: corpus.currentValue,
        monthlyInvestment: corpus.monthlyInvestment,
        targetAmount: corpus.targetAmount,
        expectedReturn: corpus.expectedReturn,
      }}
      projections={projections}
      allocation={allocation}
      riskLevel={riskLevel}
    />
  );
}
