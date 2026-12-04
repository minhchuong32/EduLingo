import React, { useState } from 'react';
import { Calendar, RefreshCw } from 'lucide-react';

const PRESETS = [
  { label: 'Hôm nay', days: 0 },
  { label: '7 ngày', days: 7 },
  { label: '30 ngày', days: 30 },
  { label: '90 ngày', days: 90 },
];

const toIso = (date) => date.toISOString().slice(0, 10);

const buildRange = (days) => {
  const end = new Date();
  const start = new Date();
  if (days === 0) {
    start.setHours(0, 0, 0, 0);
  } else {
    start.setDate(start.getDate() - days);
  }
  return { startDate: toIso(start), endDate: toIso(end) };
};

/**
 * DateRangeSelector
 *
 * Props:
 *   dateRange   { startDate, endDate }
 *   onChange    (range) => void
 *   onRefresh   () => void
 *   loading     bool
 */
const DateRangeSelector = ({ dateRange, onChange, onRefresh, loading }) => {
  const [custom, setCustom] = useState(false);

  const handlePreset = (days) => {
    setCustom(false);
    onChange(buildRange(days));
  };

  const handleCustom = () => setCustom(true);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Preset buttons */}
      {PRESETS.map((p) => {
        const range = buildRange(p.days);
        const active =
          !custom &&
          dateRange.startDate === range.startDate &&
          dateRange.endDate === range.endDate;
        return (
          <button
            key={p.label}
            onClick={() => handlePreset(p.days)}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200
              ${active
                ? 'bg-[#045e3f] text-white shadow-sm'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-[#045e3f] hover:text-[#045e3f]'}
            `}
          >
            {p.label}
          </button>
        );
      })}

      {/* Custom toggle */}
      <button
        onClick={handleCustom}
        className={`
          flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200
          ${custom
            ? 'bg-[#045e3f] text-white shadow-sm'
            : 'bg-white border border-gray-200 text-gray-600 hover:border-[#045e3f] hover:text-[#045e3f]'}
        `}
      >
        <Calendar size={12} />
        Tuỳ chỉnh
      </button>

      {/* Custom date inputs */}
      {custom && (
        <div className="flex items-center gap-2">
          <input
            id="dashboard-start-date"
            type="date"
            value={dateRange.startDate}
            max={dateRange.endDate}
            onChange={(e) => onChange({ ...dateRange, startDate: e.target.value })}
            className="px-2 py-1.5 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#045e3f] transition-colors"
          />
          <span className="text-gray-400 text-xs">→</span>
          <input
            id="dashboard-end-date"
            type="date"
            value={dateRange.endDate}
            min={dateRange.startDate}
            onChange={(e) => onChange({ ...dateRange, endDate: e.target.value })}
            className="px-2 py-1.5 text-xs border border-gray-200 rounded-lg outline-none focus:border-[#045e3f] transition-colors"
          />
        </div>
      )}

      {/* Refresh button */}
      <button
        id="dashboard-refresh-btn"
        onClick={onRefresh}
        disabled={loading}
        className="
          flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
          bg-[#0f7652] text-white hover:bg-[#066a48] transition-colors duration-200
          disabled:opacity-60 disabled:cursor-not-allowed
        "
      >
        <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
        Làm mới
      </button>
    </div>
  );
};

export default DateRangeSelector;
