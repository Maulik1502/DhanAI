'use client';

import { PieChart, Pie, ResponsiveContainer, Cell, Tooltip } from 'recharts';
import { PORTFOLIO_PIE_PALETTE } from '@/lib/theme/portfolio-colors';

export function AllocationDonut({ data }: { data: Array<{ name: string; value: number }> }) {
  return (
    <div className='h-72 rounded-2xl border border-gray-200/80 dark:border-gray-800/80 bg-white/80 dark:bg-gray-900/60 backdrop-blur-md p-4 shadow-xs'>
      <ResponsiveContainer width='100%' height='100%'>
        <PieChart>
          <Pie data={data} dataKey='value' nameKey='name' innerRadius={70} outerRadius={110} paddingAngle={3}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={PORTFOLIO_PIE_PALETTE[index % PORTFOLIO_PIE_PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => `${value}%`}
            contentStyle={{
              borderRadius: '0.75rem',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              backgroundColor: 'rgba(15, 23, 42, 0.92)',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
