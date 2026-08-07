import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface SectionDistributionChartProps {
  data: Array<{ name: string; percentage: number }>;
}

export default function SectionDistributionChart({ data }: SectionDistributionChartProps) {
  const COLORS = ['#3c4e3f', '#5c6f5e', '#7a8c7c', '#a8b8a9', '#3b5062', '#6b7a8d', '#8b6c5c', '#5c618b', '#7c8b5c'];

  return (
    <div className="bg-[#faf8f5] p-4 sm:p-5 rounded-2xl border border-[#ded7c8] shadow-xs flex flex-col justify-between h-80 sm:h-96">
      <h3 className="text-xs font-extrabold text-[#222a23] uppercase tracking-wider mb-2">
        Section Distribution
      </h3>
      <div className="flex-1 w-full min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="percentage" nameKey="name" cx="50%" cy="50%" outerRadius={70} label>
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: '11px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
