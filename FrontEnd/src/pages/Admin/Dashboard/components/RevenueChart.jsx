import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

const formatCurrency = (value) =>
  value >= 1000000
    ? `${(value / 1000000).toFixed(1)}M`
    : value >= 1000
      ? `${(value / 1000).toFixed(0)}K`
      : String(value);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-bold">
          {p.name}: ₫{Number(p.value).toLocaleString('vi-VN')}
        </p>
      ))}
    </div>
  );
};

/**
 * RevenueChart – Recharts line chart for daily revenue.
 *
 * Props:
 *   data  [{ date, revenue }]
 */
const RevenueChart = ({ data = [] }) => (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
    <h3 className="text-sm font-bold text-gray-700 mb-4 uppercase tracking-wide">
      Xu hướng doanh thu
    </h3>
    {data.length === 0 ? (
      <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
        Chưa có dữ liệu cho khoảng thời gian này
      </div>
    ) : (
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickFormatter={(d) => d.slice(5)} // MM-DD
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickFormatter={formatCurrency}
            width={50}
          />
          <Tooltip content={<CustomTooltip />} />
          <Line
            type="monotone"
            dataKey="revenue"
            name="Doanh thu"
            stroke="#045e3f"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5, fill: '#0f7652' }}
          />
        </LineChart>
      </ResponsiveContainer>
    )}
  </div>
);

export default RevenueChart;
