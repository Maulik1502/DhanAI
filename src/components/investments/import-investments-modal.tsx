'use client';

import { useState, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  ShieldCheck,
  ArrowRight,
  TrendingUp,
  Download,
  Sparkles,
  PieChart,
  Landmark,
  Coins,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';

type Holding = {
  id: string;
  name: string;
  type: string;
  amount: number;
  currentValue: number;
  units?: number;
  buyPrice?: number;
  symbol?: string;
  selected?: boolean;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (imported: any[]) => void;
};

const SAMPLE_CSV = `Scheme / Stock Name,Type,Units,Buy Price,Invested Amount,Current Value,Symbol
Parag Parikh Flexi Cap Fund Direct-Growth,MUTUAL_FUND,2450.5,61.2,150000,184500,PPFCF
Nippon India Small Cap Fund Direct-Growth,MUTUAL_FUND,540.2,148.1,80000,102400,NISCF
Reliance Industries Ltd,STOCK,20,3000,60000,63800,RELIANCE
HDFC Bank Ltd,STOCK,40,1500,60000,65200,HDFCBANK
IDFC FIRST Bank Fixed Deposit,FD,1,100000,100000,107500,IDFCFD
RBI Sovereign Gold Bond 2024,SGB,15,6200,93000,108500,SGB2024`;

export function ImportInvestmentsModal({ isOpen, onClose, onSuccess }: Props) {
  const [step, setStep] = useState<'UPLOAD' | 'PREVIEW'>('UPLOAD');
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [fileName, setFileName] = useState('');
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = async (file: File) => {
    setError('');
    setLoading(true);
    setFileName(file.name);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/investments/upload', {
        method: 'POST',
        body: formData,
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || 'Failed to parse file');
      }

      if (json.data && json.data.holdings && json.data.holdings.length > 0) {
        setHoldings(
          json.data.holdings.map((h: any) => ({
            ...h,
            selected: true,
          }))
        );
        setStep('PREVIEW');
      } else {
        throw new Error(
          json.data?.message ||
            'No investment holdings could be identified. Please make sure your file has columns like Name, Amount, and Current Value.'
        );
      }
    } catch (err: any) {
      setError(err.message || 'Error processing file');
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      await processFile(file);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      await processFile(file);
    }
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'dhanai_portfolio_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Preview modifications
  const toggleSelect = (id: string) => {
    setHoldings((prev) =>
      prev.map((h) => (h.id === id ? { ...h, selected: !h.selected } : h))
    );
  };

  const toggleSelectAll = (checked: boolean) => {
    setHoldings((prev) => prev.map((h) => ({ ...h, selected: checked })));
  };

  const handleRemoveRow = (id: string) => {
    setHoldings((prev) => prev.filter((h) => h.id !== id));
  };

  const handleUpdateField = (id: string, field: keyof Holding, val: any) => {
    setHoldings((prev) =>
      prev.map((h) => (h.id === id ? { ...h, [field]: val } : h))
    );
  };

  const selectedHoldings = holdings.filter((h) => h.selected);
  const totalInvested = selectedHoldings.reduce((sum, h) => sum + (h.amount || 0), 0);
  const totalValuation = selectedHoldings.reduce((sum, h) => sum + (h.currentValue || 0), 0);
  const totalGain = totalValuation - totalInvested;
  const gainPct = totalInvested > 0 ? ((totalGain / totalInvested) * 100).toFixed(1) : '0';

  const handleAuthorizeAndImport = async () => {
    if (selectedHoldings.length === 0) {
      setError('Please select at least one holding to authorize and import.');
      return;
    }

    setError('');
    setImporting(true);

    try {
      const payload = {
        holdings: selectedHoldings.map((h) => ({
          type: h.type || 'MUTUAL_FUND',
          name: h.name,
          amount: h.amount,
          currentValue: h.currentValue || h.amount,
          units: h.units,
          buyPrice: h.buyPrice,
          symbol: h.symbol,
        })),
      };

      const res = await fetch('/api/investments/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || 'Failed to authorize and import holdings');
      }

      onSuccess(json.data.investments || []);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to import holdings');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/65 backdrop-blur-sm animate-in fade-in duration-200'>
      <div className='relative w-full max-w-4xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 max-h-[92vh] flex flex-col'>
        {/* Header */}
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0'>
          <div className='flex items-center gap-2.5'>
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
              <FileSpreadsheet className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>
                {step === 'UPLOAD' ? 'Import Portfolio Statement' : 'Authorize & Review Extracted Holdings'}
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                {step === 'UPLOAD'
                  ? 'Drag and drop your CAMS, KFintech CAS, Zerodha/Groww tradebook, or Excel/CSV'
                  : `Reviewing ${holdings.length} holding(s) detected from "${fileName}"`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start gap-2 shrink-0'>
            <AlertCircle className='h-4 w-4 shrink-0 mt-0.5' />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: DRAG AND DROP UPLOAD ZONE */}
        {step === 'UPLOAD' && (
          <div className='mt-6 space-y-6 flex-1 overflow-y-auto'>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center space-y-3 ${
                isDragging
                  ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30 scale-[1.01]'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50/40 dark:bg-gray-800/20 hover:border-blue-400 hover:bg-blue-50/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type='file'
                accept='.csv,.xlsx,.xls,.txt,.json,.pdf'
                onChange={handleFileInputChange}
                className='hidden'
              />

              <div className='h-14 w-14 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shadow-xs'>
                {loading ? <Loader2 className='h-7 w-7 animate-spin' /> : <UploadCloud className='h-7 w-7' />}
              </div>

              <div>
                <p className='text-sm sm:text-base font-bold text-gray-900 dark:text-white'>
                  {loading ? 'Analyzing & Extracting Holdings...' : 'Drop your statement file here, or click to browse'}
                </p>
                <p className='text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-md mx-auto'>
                  Supports CAS Statement (CAMS / KFintech), Zerodha / Groww / Angel One holding exports, or custom CSV/Excel files.
                </p>
              </div>

              <div className='flex items-center gap-2 pt-2'>
                <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-200/80 dark:bg-gray-700 text-gray-700 dark:text-gray-300'>
                  .CSV
                </span>
                <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-200/80 dark:bg-gray-700 text-gray-700 dark:text-gray-300'>
                  .XLSX
                </span>
                <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-200/80 dark:bg-gray-700 text-gray-700 dark:text-gray-300'>
                  .JSON / .TXT
                </span>
              </div>
            </div>

            <div className='flex items-center justify-between text-xs text-gray-500 px-1'>
              <span>Supported: CAMS / KFintech CAS, Zerodha Kite, Groww, Angel One, ICICI Direct</span>
              <button
                type='button'
                onClick={handleDownloadTemplate}
                className='inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium'
              >
                <Download className='h-3 w-3' />
                <span>Download Sample Template</span>
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: DETAILS REVIEW & AUTHORIZATION */}
        {step === 'PREVIEW' && (
          <div className='mt-4 flex-1 overflow-y-auto space-y-4 flex flex-col'>
            {/* Aggregate Metrics Bar */}
            <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 shrink-0'>
              <div>
                <span className='text-[10px] text-gray-400 uppercase font-semibold block'>Selected Holdings</span>
                <span className='font-mono font-extrabold text-base text-gray-900 dark:text-white'>
                  {selectedHoldings.length} of {holdings.length}
                </span>
              </div>
              <div>
                <span className='text-[10px] text-gray-400 uppercase font-semibold block'>Total Cost / Invested</span>
                <span className='font-mono font-extrabold text-base text-gray-900 dark:text-white'>
                  {formatINR(totalInvested)}
                </span>
              </div>
              <div>
                <span className='text-[10px] text-gray-400 uppercase font-semibold block'>Current Valuation</span>
                <span className='font-mono font-extrabold text-base text-emerald-600 dark:text-emerald-400'>
                  {formatINR(totalValuation)}
                </span>
              </div>
              <div>
                <span className='text-[10px] text-gray-400 uppercase font-semibold block'>Unrealized Gain</span>
                <span className='font-mono font-extrabold text-base text-emerald-600 dark:text-emerald-400'>
                  +{formatINR(totalGain)} ({gainPct}%)
                </span>
              </div>
            </div>

            {/* Table of detected holdings */}
            <div className='border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden flex-1 overflow-y-auto'>
              <table className='w-full text-left text-xs border-collapse'>
                <thead className='bg-gray-100/70 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300 sticky top-0 border-b border-gray-200 dark:border-gray-800 z-10'>
                  <tr>
                    <th className='p-3 w-10 text-center'>
                      <input
                        type='checkbox'
                        checked={selectedHoldings.length === holdings.length && holdings.length > 0}
                        onChange={(e) => toggleSelectAll(e.target.checked)}
                        className='rounded text-blue-600 h-3.5 w-3.5'
                      />
                    </th>
                    <th className='p-3 font-semibold'>Holding Name</th>
                    <th className='p-3 font-semibold w-28'>Type</th>
                    <th className='p-3 font-semibold text-right w-28'>Invested (₹)</th>
                    <th className='p-3 font-semibold text-right w-28'>Current (₹)</th>
                    <th className='p-3 font-semibold text-right w-24'>Gain/Loss</th>
                    <th className='p-3 w-10 text-center'></th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100 dark:divide-gray-800'>
                  {holdings.map((h) => {
                    const diff = (h.currentValue || 0) - (h.amount || 0);
                    const diffPct = h.amount > 0 ? ((diff / h.amount) * 100).toFixed(1) : '0';
                    const isPos = diff >= 0;

                    return (
                      <tr
                        key={h.id}
                        className={`transition-colors ${
                          h.selected
                            ? 'hover:bg-blue-50/20 dark:hover:bg-blue-950/10'
                            : 'opacity-50 bg-gray-50/50 dark:bg-gray-900/30'
                        }`}
                      >
                        <td className='p-3 text-center'>
                          <input
                            type='checkbox'
                            checked={!!h.selected}
                            onChange={() => toggleSelect(h.id)}
                            className='rounded text-blue-600 h-3.5 w-3.5'
                          />
                        </td>
                        <td className='p-3'>
                          <input
                            type='text'
                            value={h.name}
                            onChange={(e) => handleUpdateField(h.id, 'name', e.target.value)}
                            className='w-full rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-gray-700 bg-transparent px-2 py-1 font-semibold text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-800 focus:border-blue-500 focus:outline-none text-xs'
                          />
                          {h.units && h.buyPrice && (
                            <span className='text-[10px] text-gray-400 block px-2'>
                              {h.units} units @ ₹{h.buyPrice}
                            </span>
                          )}
                        </td>
                        <td className='p-3'>
                          <select
                            value={h.type}
                            onChange={(e) => handleUpdateField(h.id, 'type', e.target.value)}
                            className='rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-[11px] font-semibold text-gray-800 dark:text-gray-200'
                          >
                            <option value='MUTUAL_FUND'>Mutual Fund</option>
                            <option value='STOCK'>Stock</option>
                            <option value='FD'>Fixed Deposit</option>
                            <option value='PPF'>PPF</option>
                            <option value='SGB'>Gold / SGB</option>
                            <option value='ELSS'>ELSS</option>
                            <option value='NPS'>NPS</option>
                            <option value='BOND'>Bond</option>
                          </select>
                        </td>
                        <td className='p-3 text-right'>
                          <input
                            type='number'
                            value={h.amount}
                            onChange={(e) =>
                              handleUpdateField(h.id, 'amount', parseFloat(e.target.value) || 0)
                            }
                            className='w-24 text-right rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-gray-700 bg-transparent px-2 py-1 font-mono font-medium text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-800 focus:border-blue-500 focus:outline-none text-xs'
                          />
                        </td>
                        <td className='p-3 text-right'>
                          <input
                            type='number'
                            value={h.currentValue}
                            onChange={(e) =>
                              handleUpdateField(h.id, 'currentValue', parseFloat(e.target.value) || 0)
                            }
                            className='w-24 text-right rounded-lg border border-transparent hover:border-gray-200 dark:hover:border-gray-700 bg-transparent px-2 py-1 font-mono font-bold text-gray-900 dark:text-white focus:bg-white dark:focus:bg-gray-800 focus:border-blue-500 focus:outline-none text-xs'
                          />
                        </td>
                        <td className='p-3 text-right font-mono font-bold text-[11px]'>
                          <span
                            className={`px-2 py-0.5 rounded-full inline-block ${
                              isPos
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
                                : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                            }`}
                          >
                            {isPos ? '+' : ''}
                            {diffPct}%
                          </span>
                        </td>
                        <td className='p-3 text-center'>
                          <button
                            onClick={() => handleRemoveRow(h.id)}
                            title='Remove item'
                            className='p-1 rounded-md text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors'
                          >
                            <Trash2 className='h-3.5 w-3.5' />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Authorize Footer Bar */}
            <div className='pt-3 flex items-center justify-between border-t border-gray-100 dark:border-gray-800 shrink-0'>
              <button
                type='button'
                onClick={() => setStep('UPLOAD')}
                className='text-xs font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors'
              >
                ← Upload Different Statement
              </button>

              <div className='flex items-center gap-2.5'>
                <button
                  type='button'
                  onClick={onClose}
                  className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'
                >
                  Cancel
                </button>
                <button
                  type='button'
                  onClick={handleAuthorizeAndImport}
                  disabled={importing || selectedHoldings.length === 0}
                  className='inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-5 py-2 text-xs font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-500 disabled:opacity-50 transition-all'
                >
                  {importing ? (
                    <>
                      <Loader2 className='h-3.5 w-3.5 animate-spin' />
                      <span>Authorizing & Saving...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className='h-3.5 w-3.5' />
                      <span>Authorize & Import ({selectedHoldings.length})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
