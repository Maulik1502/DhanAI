import { requireUserId, requireWritableUserId, fail, ok } from '@/lib/api/responses';

type ParsedHolding = {
  id: string;
  name: string;
  type: 'MUTUAL_FUND' | 'STOCK' | 'FD' | 'PPF' | 'NPS' | 'SGB' | 'ELSS' | 'BOND' | 'RD' | 'OTHER';
  amount: number;
  currentValue: number;
  units?: number;
  buyPrice?: number;
  symbol?: string;
  schemeCode?: string;
  selected?: boolean;
};

// Parser for CSV and text statements
function parseCSVOrText(content: string): ParsedHolding[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const holdings: ParsedHolding[] = [];

  // Identify delimiter (, or \t or ;)
  const sampleLine = lines.find((l) => l.includes(',') || l.includes('\t') || l.includes(';')) || lines[0];
  const delimiter = sampleLine.includes('\t') ? '\t' : sampleLine.includes(';') ? ';' : ',';

  const rows = lines.map((line) => {
    // Basic CSV splitting handling quotes
    const regex = new RegExp(`(?:^|${delimiter})\\s*(?:"([^"]*)"|([^${delimiter}]*))`, 'g');
    const cols: string[] = [];
    let match;
    while ((match = regex.exec(line)) !== null) {
      cols.push((match[1] ?? match[2] ?? '').trim());
    }
    return cols;
  });

  if (rows.length === 0) return [];

  // Detect header indices
  const header = rows[0].map((c) => c.toLowerCase());
  let nameIdx = header.findIndex((h) => h.includes('name') || h.includes('scheme') || h.includes('stock') || h.includes('security') || h.includes('instrument') || h.includes('company'));
  let typeIdx = header.findIndex((h) => h.includes('type') || h.includes('category') || h.includes('asset'));
  let amountIdx = header.findIndex((h) => h.includes('invested') || h.includes('cost') || h.includes('purchase') || h.includes('amount') || h.includes('total_cost'));
  let currentValIdx = header.findIndex((h) => h.includes('current') || h.includes('valuation') || h.includes('present') || h.includes('market_value') || h.includes('value'));
  let unitsIdx = header.findIndex((h) => h.includes('unit') || h.includes('qty') || h.includes('quantity') || h.includes('shares'));
  let priceIdx = header.findIndex((h) => h.includes('price') || h.includes('nav') || h.includes('avg_price') || h.includes('rate'));
  let symbolIdx = header.findIndex((h) => h.includes('symbol') || h.includes('ticker') || h.includes('code') || h.includes('isin'));

  const hasHeader = nameIdx !== -1 || amountIdx !== -1 || currentValIdx !== -1;
  const startRow = hasHeader ? 1 : 0;

  for (let i = startRow; i < rows.length; i++) {
    const cols = rows[i];
    if (cols.length < 2) continue;

    const rawName = nameIdx !== -1 ? cols[nameIdx] : cols[0];
    if (!rawName || rawName.toLowerCase().includes('total') || rawName.length < 2) continue;

    // Parse numbers cleanly
    const parseNum = (val?: string) => {
      if (!val) return 0;
      const clean = val.replace(/[^0-9.-]/g, '');
      const num = parseFloat(clean);
      return isNaN(num) ? 0 : Math.abs(num);
    };

    let amount = amountIdx !== -1 ? parseNum(cols[amountIdx]) : 0;
    let currentValue = currentValIdx !== -1 ? parseNum(cols[currentValIdx]) : 0;
    const units = unitsIdx !== -1 ? parseNum(cols[unitsIdx]) : undefined;
    const buyPrice = priceIdx !== -1 ? parseNum(cols[priceIdx]) : undefined;
    const symbol = symbolIdx !== -1 ? cols[symbolIdx] : undefined;

    // Calculate missing amounts if units & price are available
    if (amount === 0 && units && buyPrice) {
      amount = Math.round(units * buyPrice);
    }
    if (currentValue === 0 && amount > 0) {
      currentValue = amount;
    }
    if (amount === 0 && currentValue > 0) {
      amount = currentValue;
    }

    if (amount === 0 && currentValue === 0) continue;

    // Infer asset type from name or explicit column
    const rawType = (typeIdx !== -1 ? cols[typeIdx] : '').toUpperCase();
    let type: ParsedHolding['type'] = 'MUTUAL_FUND';

    const lowerName = rawName.toLowerCase();
    if (rawType.includes('STOCK') || rawType.includes('EQUITY') || lowerName.includes('ltd') || lowerName.includes('limited') || lowerName.includes('share')) {
      type = 'STOCK';
    } else if (rawType.includes('FD') || lowerName.includes('fixed deposit') || lowerName.includes(' fd')) {
      type = 'FD';
    } else if (lowerName.includes('gold') || lowerName.includes('sgb') || rawType.includes('SGB')) {
      type = 'SGB';
    } else if (lowerName.includes('elss') || lowerName.includes('tax saver')) {
      type = 'ELSS';
    } else if (lowerName.includes('ppf') || lowerName.includes('provident')) {
      type = 'PPF';
    } else if (lowerName.includes('nps') || lowerName.includes('pension')) {
      type = 'NPS';
    } else if (lowerName.includes('bond') || lowerName.includes('debenture')) {
      type = 'BOND';
    } else {
      type = 'MUTUAL_FUND';
    }

    holdings.push({
      id: `parsed-${i}-${Date.now()}`,
      name: rawName.replace(/^["']|["']$/g, ''),
      type,
      amount,
      currentValue: currentValue || amount,
      units: units || undefined,
      buyPrice: buyPrice || undefined,
      symbol: symbol || undefined,
      selected: true,
    });
  }

  return holdings;
}

export async function POST(request: Request) {
  const auth = await requireWritableUserId();
  if ('error' in auth) return auth.error;

  try {
    const contentType = request.headers.get('content-type') || '';

    let fileText = '';
    let fileName = 'statement.csv';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;

      if (!file) {
        return fail('No file uploaded', 400);
      }

      fileName = file.name;
      fileText = await file.text();
    } else {
      // Direct raw text or JSON payload
      const body = await request.json();
      fileText = body.content || '';
      fileName = body.fileName || 'statement.csv';
    }

    if (!fileText.trim()) {
      return fail('Uploaded file is empty', 400);
    }

    let holdings: ParsedHolding[] = [];

    // Check if JSON format
    if (fileText.trim().startsWith('[') || fileText.trim().startsWith('{')) {
      try {
        const parsedJson = JSON.parse(fileText);
        const arr = Array.isArray(parsedJson) ? parsedJson : parsedJson.holdings || [parsedJson];
        holdings = arr.map((item: any, idx: number) => ({
          id: `json-${idx}-${Date.now()}`,
          name: item.name || item.schemeName || item.stockName || 'Unknown Holding',
          type: item.type || 'MUTUAL_FUND',
          amount: parseFloat(item.amount || item.invested || item.costValue) || 1000,
          currentValue: parseFloat(item.currentValue || item.marketValue || item.amount) || 1000,
          units: parseFloat(item.units || item.quantity) || undefined,
          buyPrice: parseFloat(item.buyPrice || item.nav || item.avgPrice) || undefined,
          symbol: item.symbol || item.code || undefined,
          selected: true,
        }));
      } catch {
        holdings = parseCSVOrText(fileText);
      }
    } else {
      holdings = parseCSVOrText(fileText);
    }

    // If still 0 holdings detected, return helpful feedback
    if (holdings.length === 0) {
      return ok({
        fileName,
        count: 0,
        holdings: [],
        message: 'No structured holdings could be auto-detected from this file. Please verify it contains headers like Scheme Name, Amount, and Current Value.',
      });
    }

    return ok({
      fileName,
      count: holdings.length,
      holdings,
    });
  } catch (err: any) {
    return fail(err.message || 'Failed to process statement file', 500);
  }
}
