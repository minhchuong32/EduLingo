import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      <p className="font-bold text-[#045e3f]">
        {payload[0].value} người dùng mới
      </p>
    </div>
  );
};

/**
 * SignUpChart – Recharts bar chart for daily new user registrations.
 *
 * Props:
 *   data  [{ date, count }]
 */
const SignUpChart = ({ data = [] }) => (
  <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
    <h3 className="text-sm font-bold text-gray-700 mb-4 uppercase tracking-wide">
      Người dùng đăng ký mới
    </h3>
    {data.length === 0 ? (
      <div className="h-48 flex items-center justify-center text-gray-400 text-sm">
        Chưa có dữ liệu cho khoảng thời gian này
      </div>
    ) : (
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickFormatter={(d) => d.slice(5)}
            interval="preserveStartEnd"
          />
          <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} allowDecimals={false} width={35} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(4,94,63,0.05)' }} />
          <Bar dataKey="count" name="Đăng ký" radius={[4, 4, 0, 0]} maxBarSize={32}>
            {data.map((_, i) => (
              <Cell key={i} fill={i % 2 === 0 ? '#045e3f' : '#0f7652'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    )}
  </div>
);

export default SignUpChart;
