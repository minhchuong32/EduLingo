import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

/**
 * KPICard – glass-morphism metric tile with dark-green accent.
 *
 * Props:
 *   title        {string}
 *   value        {string|number}
 *   icon         {React.ElementType}  – lucide-react icon component
 *   trend        {number}             – % change vs prior period (optional)
 *   prefix       {string}             – e.g. "₫" (optional)
 *   color        {string}             – tailwind text color class (optional)
 */
const KPICard = ({ title, value, icon: Icon, trend, prefix = '', color = 'text-[#0f7652]' }) => {
  const hasTrend = trend !== undefined && trend !== null;
  const isPositive = trend >= 0;

  return (
    <div
      className="
        relative overflow-hidden rounded-2xl p-6
        bg-white border border-gray-100 shadow-sm
        hover:shadow-md transition-shadow duration-300
      "
      style={{ background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(8px)' }}
    >
      {/* Decorative blob */}
      <div
        className="absolute -top-6 -right-6 w-28 h-28 rounded-full opacity-10"
        style={{ background: '#045e3f' }}
      />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1">
            {title}
          </p>
          <p className={`text-3xl font-black ${color} mt-1`}>
            {prefix}{typeof value === 'number' ? value.toLocaleString('vi-VN') : value}
          </p>
          {hasTrend && (
            <div className={`flex items-center gap-1 mt-2 text-xs font-semibold ${isPositive ? 'text-emerald-600' : 'text-red-500'}`}>
              {isPositive ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
              <span>{isPositive ? '+' : ''}{trend.toFixed(1)}% vs last period</span>
            </div>
          )}
        </div>

        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'rgba(4,94,63,0.10)' }}
        >
          {Icon && <Icon size={22} style={{ color: '#045e3f' }} />}
        </div>
      </div>
    </div>
  );
};

export default KPICard;
