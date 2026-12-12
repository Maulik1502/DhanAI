export interface DemoMarketIndex {
  name: string;
  symbol: string;
  currentValue: number;
  change: number;
  changePct: number;
}

export interface DemoFundQuote {
  name: string;
  category: string;
  nav: number;
  oneYearReturn: number;
  threeYearReturn: number;
  rating: number;
  risk: string;
}

export interface DemoStockQuote {
  name: string;
  ticker: string;
  price: number;
  change: number;
  changePct: number;
  volume: string;
  marketCap: string;
}

export interface DemoFDRate {
  institution: string;
  duration: string;
  regularRate: number;
  seniorRate: number;
  features: string;
}

export interface DemoNewsItem {
  id: string;
  title: string;
  source: string;
  time: string;
  category: string;
  snippet: string;
}

export const demoIndices: DemoMarketIndex[] = [
  { name: 'Nifty 50 Index', symbol: 'NIFTY50', currentValue: 24830.45, change: 142.3, changePct: 0.58 },
  { name: 'BSE Sensex', symbol: 'SENSEX', currentValue: 81210.8, change: 480.1, changePct: 0.59 },
  { name: 'S&P 500 Index', symbol: 'SPX', currentValue: 5864.2, change: 32.4, changePct: 0.55 },
  { name: 'FTSE 100', symbol: 'FTSE', currentValue: 8245.6, change: -12.3, changePct: -0.15 },
  { name: 'Gold Bullion (10g / Sovereign)', symbol: 'GOLD', currentValue: 78450, change: 320, changePct: 0.41 },
];

export const demoFunds: DemoFundQuote[] = [
  {
    name: 'Vanguard FTSE All-World UCITS ETF',
    category: 'Global Equity Index',
    nav: 124.8,
    oneYearReturn: 21.4,
    threeYearReturn: 14.8,
    rating: 5,
    risk: 'Moderate-High',
  },
  {
    name: 'iShares Core S&P 500 UCITS ETF',
    category: 'US Large Cap',
    nav: 540.2,
    oneYearReturn: 26.8,
    threeYearReturn: 16.2,
    rating: 5,
    risk: 'High',
  },
  {
    name: 'Parag Parikh Flexi Cap Fund Direct-Growth',
    category: 'Flexi Cap',
    nav: 84.12,
    oneYearReturn: 24.6,
    threeYearReturn: 19.4,
    rating: 5,
    risk: 'High',
  },
  {
    name: 'HDFC Mid-Cap Opportunities Direct-Growth',
    category: 'Mid Cap',
    nav: 182.4,
    oneYearReturn: 32.1,
    threeYearReturn: 24.8,
    rating: 5,
    risk: 'Very High',
  },
  {
    name: 'Barclays Sterling Overnight Liquidity',
    category: 'Liquid Debt',
    nav: 1045.2,
    oneYearReturn: 5.2,
    threeYearReturn: 4.8,
    rating: 4,
    risk: 'Low',
  },
];

export const demoStocks: DemoStockQuote[] = [
  {
    name: 'Apple Inc.',
    ticker: 'AAPL',
    price: 234.5,
    change: 3.2,
    changePct: 1.38,
    volume: '42.1M',
    marketCap: '$3.58T',
  },
  {
    name: 'Microsoft Corporation',
    ticker: 'MSFT',
    price: 428.1,
    change: 4.8,
    changePct: 1.13,
    volume: '21.4M',
    marketCap: '$3.18T',
  },
  {
    name: 'Reliance Industries',
    ticker: 'RELIANCE',
    price: 2742.0,
    change: 18.5,
    changePct: 0.68,
    volume: '6.8M',
    marketCap: '₹18.5L Cr',
  },
  {
    name: 'AstraZeneca PLC',
    ticker: 'AZN',
    price: 118.2,
    change: -0.8,
    changePct: -0.67,
    volume: '3.4M',
    marketCap: '£182B',
  },
  {
    name: 'Rolls-Royce Holdings',
    ticker: 'RR',
    price: 542.0,
    change: 14.6,
    changePct: 2.76,
    volume: '15.2M',
    marketCap: '£46B',
  },
];

export const demoFDRates: DemoFDRate[] = [
  {
    institution: 'Barclays Premier Tier-1',
    duration: '1 Year - 3 Years',
    regularRate: 7.25,
    seniorRate: 7.75,
    features: 'Quarterly compound or monthly interest payout options',
  },
  {
    institution: 'HSBC Global Sovereign Term',
    duration: '2 Years - 5 Years',
    regularRate: 7.4,
    seniorRate: 7.9,
    features: 'Zero penalty on auto-reinvestment & overdraft facility',
  },
  {
    institution: 'State Bank of India (Amrit Vrishti)',
    duration: '444 Days',
    regularRate: 7.25,
    seniorRate: 7.75,
    features: 'High liquidity with online loan against deposit up to 90%',
  },
  {
    institution: 'HDFC Bank Special Deposit',
    duration: '55 Months',
    regularRate: 7.4,
    seniorRate: 7.9,
    features: 'Tax Saver 80C eligible under Old Regime',
  },
];

export const demoNews: DemoNewsItem[] = [
  {
    id: 'news-1',
    title: 'Central Banks Hold Rates Steady as Disinflationary Trend Strengthens',
    source: 'Financial Times',
    time: '45 mins ago',
    category: 'Macroeconomics',
    snippet:
      'Global central bank governors signaled that benchmark lending rates have likely crested, providing support for equity index flows and tech valuations.',
  },
  {
    id: 'news-2',
    title: 'Budget 2025: Long-Term Capital Gains Framework & Indexation Update',
    source: 'Economic Times',
    time: '2 hours ago',
    category: 'Tax & Regulation',
    snippet:
      'Finance ministry emphasizes simplified tax brackets with standard deduction enhancements for salaried taxpayers navigating hybrid regime options.',
  },
  {
    id: 'news-3',
    title: 'Global Tech Giants Expand Cloud Infrastructure Capital Expenditure',
    source: 'Bloomberg Markets',
    time: '4 hours ago',
    category: 'Equities',
    snippet:
      'S&P 500 tech constituents announce accelerated capital deployments in automated enterprise systems and energy-efficient data campuses.',
  },
  {
    id: 'news-4',
    title: 'Gold Bullion Crosses Historic Milestone Amid Sovereign Reserve Purchases',
    source: 'Reuters Wealth',
    time: '6 hours ago',
    category: 'Commodities',
    snippet:
      'Institutional asset allocators boost allocation to physical gold as a portfolio hedge against geopolitical volatility and currency debasement.',
  },
];
