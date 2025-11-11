
import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon }) => {
  return (
    <div className="bg-slate-800 rounded-lg shadow-lg p-5 flex items-center space-x-4">
      <div className="flex-shrink-0 h-12 w-12 flex items-center justify-center rounded-lg bg-slate-700">
        {icon}
      </div>
      <div>
        <dt className="text-sm font-medium text-slate-400 truncate">{title}</dt>
        <dd className="mt-1 text-3xl font-semibold tracking-tight text-white">{value}</dd>
      </div>
    </div>
  );
};
