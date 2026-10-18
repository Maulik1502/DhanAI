import { NextResponse } from 'next/server';
import { getBestEmergencyDeals } from '@/lib/market/emergency-deals';
import { verifyAdminAuth } from '@/lib/admin/mfa';

export async function GET() {
  const adminAuth = await verifyAdminAuth();
  if ('error' in adminAuth) return adminAuth.error;

  try {
    const deals = await getBestEmergencyDeals(undefined, true);

    const escapeCsv = (val: any) => {
      if (val === undefined || val === null) return '""';
      const str = Array.isArray(val) ? val.join('; ') : String(val);
      const clean = str.replace(/"/g, '""');
      return `"${clean}"`;
    };

    const headers = [
      'ID',
      'Priority Order',
      'Category',
      'Provider',
      'Instrument Name',
      'Expected Return (%)',
      'Instant Liquidity',
      'Lock-in Period',
      'Min Investment (INR)',
      'Rating',
      'Discount / Benefit',
      'Features',
      'Sponsored',
      'Active',
      'Affiliate Link',
      'DhanAI Commission',
    ];

    const rows = deals.map((d) => [
      escapeCsv(d.id),
      escapeCsv(d.priorityOrder ?? 99),
      escapeCsv(d.category),
      escapeCsv(d.provider),
      escapeCsv(d.instrumentName),
      escapeCsv(d.expectedReturn),
      escapeCsv(d.instantLiquidity),
      escapeCsv(d.lockInPeriod),
      escapeCsv(d.minInvestment),
      escapeCsv(d.rating),
      escapeCsv(d.discountText),
      escapeCsv(d.features),
      escapeCsv(d.isSponsored ? 'YES' : 'NO'),
      escapeCsv(d.isActive !== false ? 'ACTIVE' : 'HIDDEN'),
      escapeCsv(d.sourceUrl),
      escapeCsv(d.affiliateCommission),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const timestamp = new Date().toISOString().split('T')[0];

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="dhanai-emergency-deals-${timestamp}.csv"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Failed to export emergency deals.' }, { status: 500 });
  }
}
