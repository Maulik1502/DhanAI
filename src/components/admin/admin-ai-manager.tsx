'use client';

import { useState } from 'react';
import {
  Sparkles,
  Cpu,
  DollarSign,
  Zap,
  TrendingUp,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Check,
  X,
  Loader2,
  ShieldAlert,
  Layers,
  Database,
  BarChart3,
  Bot,
} from 'lucide-react';

export type AIFeatureConfigItem = {
  id: string;
  key: string;
  label: string;
  description: string;
  isEnabled: boolean;
  preferredProvider: string | null;
  modelOverride: string | null;
  maxTokensPerCall: number;
  cacheEnabled: boolean;
  cacheTtlSeconds: number;
  dailyCallLimit: number;
  monthlyCostCapInr: number;
  alertThresholdInr: number;
};

type Props = {
  initialMetrics: {
    todayCalls: number;
    todayTokens: number;
    todayCostInr: number;
    monthCalls: number;
    monthTokens: number;
    monthCostInr: number;
    cacheHitRate: number;
  };
  initialConfigs: AIFeatureConfigItem[];
  initialFeatureStats: Record<string, { calls: number; tokens: number; cost: number; latencyTotal: number }>;
  initialProviderStats: Record<string, { calls: number; tokens: number; cost: number }>;
  initialTopUsers: Array<{ userId: string; email: string; calls: number; tokens: number; cost: number }>;
};

export function AdminAIManager({
  initialMetrics,
  initialConfigs,
  initialFeatureStats,
  initialProviderStats,
  initialTopUsers,
}: Props) {
  const [metrics, setMetrics] = useState(initialMetrics);
  const [configs, setConfigs] = useState<AIFeatureConfigItem[]>(initialConfigs);
  const [featureStats, setFeatureStats] = useState(initialFeatureStats);
  const [providerStats, setProviderStats] = useState(initialProviderStats);
  const [topUsers, setTopUsers] = useState(initialTopUsers);

  const [activeTab, setActiveTab] = useState<'METRICS' | 'CONFIG'>('METRICS');
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/ai');
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setMetrics(json.data.metrics);
          setConfigs(json.data.configs);
          setFeatureStats(json.data.featureStats);
          setProviderStats(json.data.providerStats);
          setTopUsers(json.data.topUsers);
          showToast('AI metrics and feature configurations refreshed');
        }
      }
    } catch {
      showToast('Failed to refresh AI data');
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateConfig = async (config: AIFeatureConfigItem) => {
    setSavingKey(config.key);
    try {
      const res = await fetch('/api/admin/ai', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setConfigs((prev) =>
          prev.map((c) => (c.key === config.key ? { ...c, ...config } : c))
        );
        showToast(`Saved configuration for ${config.label}`);
      } else {
        showToast(`Failed to save: ${json.error || 'Server error'}`);
      }
    } catch {
      showToast('Network error while saving config');
    } finally {
      setSavingKey(null);
    }
  };

  const handleToggleFeature = async (config: AIFeatureConfigItem) => {
    const updated = { ...config, isEnabled: !config.isEnabled };
    await handleUpdateConfig(updated);
  };

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-2xl bg-slate-900 text-white border border-purple-500/40 px-5 py-3.5 text-xs font-semibold shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 backdrop-blur-xl'>
          <Check className='h-4 w-4 text-emerald-400 shrink-0' />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-950/80 text-purple-300 border border-purple-500/30 text-[10px] font-extrabold px-3 py-0.5 inline-flex items-center gap-1.5 uppercase tracking-wider'>
              <Cpu className='h-3 w-3 text-purple-400' /> AI Engine & Cost Control
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-black text-white tracking-tight mt-1.5'>
            AI Usage & Cost Management
          </h1>
          <p className='text-xs sm:text-sm text-gray-400 mt-1 max-w-3xl'>
            Monitor LLM hit volume, track ₹ expenditure across providers, configure per-task models (Chat, Insurance, Tax) and enforce cost caps.
          </p>
        </div>

        <div className='flex items-center gap-2.5'>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-gray-300 hover:text-white hover:border-purple-500/40 hover:bg-slate-800 transition-all disabled:opacity-50'
          >
            <RefreshCw className={`h-3.5 w-3.5 text-purple-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Metrics'}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
        <div className='rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm backdrop-blur-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Total Invocations</span>
          <p className='text-2xl font-black text-white mt-1'>
            {metrics.todayCalls}{' '}
            <span className='text-xs font-normal text-gray-400'>today</span>
          </p>
          <span className='text-[10px] text-gray-400'>{metrics.monthCalls} calls in last 30d</span>
        </div>

        <div className='rounded-2xl border border-purple-500/30 bg-purple-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-purple-400'>Tokens Consumed</span>
          <p className='text-2xl font-black text-purple-400 mt-1'>
            {metrics.todayTokens > 1000 ? `${(metrics.todayTokens / 1000).toFixed(1)}k` : metrics.todayTokens}
          </p>
          <span className='text-[10px] text-purple-300/70'>
            {(metrics.monthTokens / 1000000).toFixed(2)}M tokens (30d)
          </span>
        </div>

        <div className='rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-emerald-400'>Est. AI Spend</span>
          <p className='text-2xl font-black text-emerald-400 mt-1 font-mono'>
            ₹{metrics.todayCostInr.toFixed(2)}
          </p>
          <span className='text-[10px] text-emerald-300/70'>
            ₹{metrics.monthCostInr.toFixed(2)} total (30d)
          </span>
        </div>

        <div className='rounded-2xl border border-blue-500/30 bg-blue-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-blue-400'>Cache Hit Efficiency</span>
          <p className='text-2xl font-black text-blue-400 mt-1'>
            {metrics.cacheHitRate}%
          </p>
          <span className='text-[10px] text-blue-300/70'>Redis AI cache savings</span>
        </div>
      </div>

      {/* Tabs Row */}
      <div className='flex items-center gap-2 border-b border-slate-800 pb-3'>
        <button
          onClick={() => setActiveTab('METRICS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'METRICS'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
          }`}
        >
          <BarChart3 className='h-4 w-4' />
          <span>Usage & Cost Intelligence</span>
        </button>

        <button
          onClick={() => setActiveTab('CONFIG')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
            activeTab === 'CONFIG'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
          }`}
        >
          <Sliders className='h-4 w-4' />
          <span>Feature Gates & Models ({configs.length})</span>
        </button>
      </div>

      {/* TAB 1: USAGE INTELLIGENCE */}
      {activeTab === 'METRICS' && (
        <div className='space-y-6'>
          {/* Feature Breakdown Table */}
          <div className='rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-sm'>
            <div className='p-4 border-b border-slate-800 flex items-center justify-between'>
              <div>
                <h3 className='font-black text-white text-sm'>AI Feature Breakdown (Last 30 Days)</h3>
                <p className='text-xs text-gray-400'>Live call volumes, token usage, and ₹ costs per feature</p>
              </div>
            </div>

            <div className='overflow-x-auto'>
              <table className='w-full text-left text-xs text-gray-300'>
                <thead className='bg-slate-950/80 text-[10px] uppercase font-bold text-gray-400 border-b border-slate-800 tracking-wider'>
                  <tr>
                    <th className='p-3.5'>Feature Task</th>
                    <th className='p-3.5'>Key</th>
                    <th className='p-3.5'>Total Invocations</th>
                    <th className='p-3.5'>Tokens Consumed</th>
                    <th className='p-3.5'>Est. Cost (₹)</th>
                    <th className='p-3.5'>Avg Latency</th>
                    <th className='p-3.5 text-right'>Status</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-slate-800/80'>
                  {configs.map((c) => {
                    const stat = featureStats[c.key] || { calls: 0, tokens: 0, cost: 0, latencyTotal: 0 };
                    const avgLatency = stat.calls > 0 ? Math.round(stat.latencyTotal / stat.calls) : 0;

                    return (
                      <tr key={c.key} className='hover:bg-slate-800/40 transition-colors'>
                        <td className='p-3.5 font-bold text-white'>{c.label}</td>
                        <td className='p-3.5 font-mono text-[11px] text-purple-300'>{c.key}</td>
                        <td className='p-3.5 font-mono font-bold'>{stat.calls.toLocaleString()}</td>
                        <td className='p-3.5 font-mono'>{stat.tokens.toLocaleString()}</td>
                        <td className='p-3.5 font-mono font-bold text-emerald-400'>
                          ₹{stat.cost.toFixed(2)}
                        </td>
                        <td className='p-3.5 font-mono text-gray-400'>
                          {avgLatency > 0 ? `${avgLatency}ms` : '—'}
                        </td>
                        <td className='p-3.5 text-right'>
                          {c.isEnabled ? (
                            <span className='px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'>
                              ACTIVE
                            </span>
                          ) : (
                            <span className='px-2 py-0.5 rounded-md text-[10px] font-black bg-slate-800 text-gray-400 border border-slate-700'>
                              DISABLED
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
            {/* Multi-Engine Providers Breakdown */}
            <div className='rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4'>
              <div>
                <h3 className='font-black text-white text-sm'>AI Engine & Provider Split</h3>
                <p className='text-xs text-gray-400'>Traffic distribution across underlying LLMs</p>
              </div>

              {Object.keys(providerStats).length === 0 ? (
                <p className='text-xs text-gray-500 py-6 text-center'>
                  No provider logs recorded yet. Send chat queries to populate.
                </p>
              ) : (
                <div className='space-y-3'>
                  {Object.entries(providerStats).map(([provider, st]) => (
                    <div
                      key={provider}
                      className='p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs'
                    >
                      <div>
                        <p className='font-bold text-white'>{provider}</p>
                        <p className='text-[10px] text-gray-400 font-mono'>
                          {st.calls} calls • {st.tokens.toLocaleString()} tokens
                        </p>
                      </div>
                      <span className='font-mono font-black text-emerald-400'>
                        ₹{st.cost.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Consuming Investors */}
            <div className='rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4'>
              <div>
                <h3 className='font-black text-white text-sm'>Top AI Users by Consumption</h3>
                <p className='text-xs text-gray-400'>Investors driving the highest token volume</p>
              </div>

              {topUsers.length === 0 ? (
                <p className='text-xs text-gray-500 py-6 text-center'>
                  No user logs recorded yet.
                </p>
              ) : (
                <div className='space-y-2.5'>
                  {topUsers.slice(0, 5).map((u) => (
                    <div
                      key={u.userId}
                      className='p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs'
                    >
                      <div className='min-w-0 pr-2'>
                        <p className='font-mono text-purple-200 truncate'>{u.email}</p>
                        <p className='text-[10px] text-gray-400 font-mono'>
                          {u.calls} queries • {(u.tokens / 1000).toFixed(1)}k tokens
                        </p>
                      </div>
                      <span className='font-mono font-bold text-emerald-400 shrink-0'>
                        ₹{u.cost.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONFIGURATION & FEATURE GATES */}
      {activeTab === 'CONFIG' && (
        <div className='space-y-4'>
          {configs.map((c) => {
            const isSaving = savingKey === c.key;

            return (
              <div
                key={c.key}
                className={`rounded-2xl border transition-all p-5 space-y-4 ${
                  !c.isEnabled
                    ? 'border-slate-800 bg-slate-950/50 opacity-75'
                    : 'border-slate-800 bg-slate-900/90 shadow-sm'
                }`}
              >
                {/* Header row */}
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  <div className='flex items-center gap-3'>
                    <div className='p-2.5 rounded-xl bg-purple-950 text-purple-300 border border-purple-700/50'>
                      <Bot className='h-4 w-4' />
                    </div>
                    <div>
                      <div className='flex items-center gap-2'>
                        <h3 className='font-black text-white text-base'>{c.label}</h3>
                        <code className='text-[10px] font-mono text-purple-300 bg-purple-950/60 px-2 py-0.5 rounded-md border border-purple-800/60'>
                          {c.key}
                        </code>
                      </div>
                      <p className='text-xs text-gray-400 mt-0.5'>{c.description}</p>
                    </div>
                  </div>

                  {/* Enable / Disable Switch */}
                  <div className='flex items-center gap-2'>
                    <button
                      onClick={() => handleToggleFeature(c)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                        c.isEnabled
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                          : 'border-slate-700 bg-slate-800 text-gray-400 hover:bg-slate-700'
                      }`}
                    >
                      {c.isEnabled ? (
                        <>
                          <Check className='h-3.5 w-3.5 text-emerald-400' />
                          <span>AI Enabled</span>
                        </>
                      ) : (
                        <>
                          <X className='h-3.5 w-3.5 text-gray-400' />
                          <span>AI Disabled</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Form Controls Grid */}
                <div className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80 text-xs'>
                  {/* Field 1: Preferred Provider */}
                  <div>
                    <label className='block font-bold text-gray-300 mb-1'>Preferred Provider</label>
                    <select
                      value={c.preferredProvider || ''}
                      onChange={(e) => {
                        const val = e.target.value || null;
                        setConfigs((prev) =>
                          prev.map((item) => (item.key === c.key ? { ...item, preferredProvider: val } : item))
                        );
                      }}
                      className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white font-medium focus:border-purple-500 focus:outline-none'
                    >
                      <option value=''>Auto Multi-Engine (Fallback)</option>
                      <option value='gemini'>Google Gemini 2.5 Flash (~₹30/1M)</option>
                      <option value='anthropic'>Anthropic Claude 3.5 (~₹350/1M)</option>
                      <option value='openai'>OpenAI GPT-4o Mini (~₹45/1M)</option>
                    </select>
                  </div>

                  {/* Field 2: Max Tokens */}
                  <div>
                    <label className='block font-bold text-gray-300 mb-1'>Max Response Tokens</label>
                    <input
                      type='number'
                      min='100'
                      max='8000'
                      step='100'
                      value={c.maxTokensPerCall}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 2000;
                        setConfigs((prev) =>
                          prev.map((item) => (item.key === c.key ? { ...item, maxTokensPerCall: val } : item))
                        );
                      }}
                      className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono focus:border-purple-500 focus:outline-none'
                    />
                  </div>

                  {/* Field 3: Cache TTL */}
                  <div>
                    <label className='block font-bold text-gray-300 mb-1'>Redis Cache TTL (Sec)</label>
                    <input
                      type='number'
                      min='0'
                      step='300'
                      value={c.cacheTtlSeconds}
                      onChange={(e) => {
                        const val = parseInt(e.target.value) || 3600;
                        setConfigs((prev) =>
                          prev.map((item) => (item.key === c.key ? { ...item, cacheTtlSeconds: val } : item))
                        );
                      }}
                      className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono focus:border-purple-500 focus:outline-none'
                    />
                  </div>

                  {/* Field 4: Alert Threshold */}
                  <div>
                    <label className='block font-bold text-gray-300 mb-1'>Daily Cost Alert (₹)</label>
                    <input
                      type='number'
                      min='0'
                      step='100'
                      value={c.alertThresholdInr}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setConfigs((prev) =>
                          prev.map((item) => (item.key === c.key ? { ...item, alertThresholdInr: val } : item))
                        );
                      }}
                      className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white font-mono focus:border-purple-500 focus:outline-none'
                    />
                  </div>
                </div>

                {/* Save button */}
                <div className='flex items-center justify-end pt-2 border-t border-slate-800/40'>
                  <button
                    onClick={() => handleUpdateConfig(c)}
                    disabled={isSaving}
                    className='inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-900/30 disabled:opacity-50 transition-all'
                  >
                    {isSaving ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Check className='h-3.5 w-3.5' />}
                    <span>Save Parameters</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
