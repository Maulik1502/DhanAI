'use client';

import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

export function ProjectionChart({ data }: { data: Array<{ year: number; value: number }> }) {
  return (
    <div className='h-72 rounded-2xl border border-gray-200/80 dark:border-gray-800/80 bg-white/80 dark:bg-gray-900/60 backdrop-blur-md p-4 shadow-xs'>
      <ResponsiveContainer width='100%' height='100%'>
        <AreaChart data={data}>
          <XAxis dataKey='year' tickLine={false} axisLine={false} stroke='#94a3b8' fontSize={11} />
          <YAxis tickLine={false} axisLine={false} stroke='#94a3b8' fontSize={11} />
          <Tooltip
            formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`}
            contentStyle={{
              borderRadius: '0.75rem',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Area type='monotone' dataKey='value' stroke='#2563EB' strokeWidth={2} fill='#3B82F6' fillOpacity={0.22} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
