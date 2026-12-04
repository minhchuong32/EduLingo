import React from 'react';
import { Target } from 'lucide-react';

const formatVND = (value) =>
  value >= 1000000
    ? `${(value / 1000000).toFixed(1)}M ₫`
    : value >= 1000
      ? `${(value / 1000).toFixed(0)}K ₫`
      : `${value} ₫`;

/**
 * GoalProgress – progress bar toward monthly revenue goal.
 *
 * Props:
 *   target      {number}  – VND
 *   achieved    {number}  – VND
 *   percentage  {number}  – 0-100
 */
const GoalProgress = ({ target = 50000000, achieved = 0, percentage = 0 }) => {
  const pct = Math.min(100, Math.max(0, percentage));

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: 'rgba(4,94,63,0.10)' }}
          >
            <Target size={16} style={{ color: '#045e3f' }} />
          </div>
          <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">
            Mục tiêu doanh thu tháng
          </span>
        </div>
        <span
          className="text-xs font-black px-2.5 py-1 rounded-full"
          style={{
            background: pct >= 100 ? '#045e3f' : 'rgba(4,94,63,0.10)',
            color: pct >= 100 ? '#fff' : '#045e3f',
          }}
        >
          {pct}%
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden mb-3">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${pct}%`,
            background:
              pct >= 100
                ? '#045e3f'
                : pct >= 70
                  ? '#0f7652'
                  : pct >= 40
                    ? '#16a34a'
                    : '#22c55e',
          }}
        />
      </div>

      {/* Labels */}
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>
          Đã đạt:{' '}
          <span className="font-bold text-[#045e3f]">{formatVND(achieved)}</span>
        </span>
        <span>
          Mục tiêu:{' '}
          <span className="font-semibold text-gray-700">{formatVND(target)}</span>
        </span>
      </div>

      {pct >= 100 && (
        <p className="mt-2 text-xs font-semibold text-[#045e3f] text-center">
          Chúc mừng! Đã đạt mục tiêu tháng này!
        </p>
      )}
    </div>
  );
};

export default GoalProgress;
