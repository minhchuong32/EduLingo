import React, { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchDashboard,
  exportDashboard,
  setDateRange,
} from '../../../store/adminDashboardSlice';

import KPICard from './components/KPICard';
import DateRangeSelector from './components/DateRangeSelector';
import ExportButton from './components/ExportButton';
import RevenueChart from './components/RevenueChart';
import SignUpChart from './components/SignUpChart';
import TopCoursesSidebar from './components/TopCoursesSidebar';
import PendingApprovalsTable from './components/PendingApprovalsTable';
import GoalProgress from './components/GoalProgress';

import {
  DollarSign,
  TrendingUp,
  Users,
  BookOpen,
  Loader2,
  AlertCircle,
} from 'lucide-react';

// ── KPI card definitions ────────────────────────────────────────────────────
const buildKpiCards = (summary) => [
  {
    title: 'Tổng doanh thu',
    value: summary?.totalRevenue ?? 0,
    icon: DollarSign,
    prefix: '₫',
    color: 'text-[#045e3f]',
  },
  {
    title: 'Hoa hồng nền tảng',
    value: summary?.platformFee ?? 0,
    icon: TrendingUp,
    prefix: '₫',
    color: 'text-[#0f7652]',
  },
  {
    title: 'Thanh toán giảng viên',
    value: summary?.teacherPayout ?? 0,
    icon: Users,
    prefix: '₫',
    color: 'text-[#16a34a]',
  },
  {
    title: 'Tổng đơn hàng',
    value: summary?.totalOrders ?? 0,
    icon: BookOpen,
    color: 'text-[#065f46]',
  },
];

// ── Secondary stats ─────────────────────────────────────────────────────────
const SecondaryStats = ({ summary }) => {
  const stats = [
    { label: 'Người dùng', value: summary?.totalUsers ?? '—' },
    { label: 'Giảng viên', value: summary?.totalTeachers ?? '—' },
    { label: 'Khoá học', value: summary?.totalCourses ?? '—' },
    { label: 'Đã xuất bản', value: summary?.publishedCourses ?? '—' },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map((s) => (
        <div
          key={s.label}
          className="bg-white rounded-xl px-4 py-3 border border-gray-100 shadow-sm text-center"
        >
          <p className="text-xl font-black text-[#045e3f]">
            {typeof s.value === 'number' ? s.value.toLocaleString('vi-VN') : s.value}
          </p>
          <p className="text-xs text-gray-500 mt-0.5 font-medium">{s.label}</p>
        </div>
      ))}
    </div>
  );
};

// ── Main page ───────────────────────────────────────────────────────────────
const AdminDashboard = () => {
  const dispatch = useDispatch();
  const { data, loading, error, exporting, dateRange } = useSelector(
    (state) => state.adminDashboard
  );

  // Fetch on mount and whenever dateRange changes
  useEffect(() => {
    dispatch(fetchDashboard(dateRange));
  }, [dispatch, dateRange]);

  const handleDateChange = useCallback(
    (range) => {
      dispatch(setDateRange(range));
      // dateRange change triggers the useEffect above
    },
    [dispatch]
  );

  const handleRefresh = useCallback(() => {
    dispatch(fetchDashboard(dateRange));
  }, [dispatch, dateRange]);

  const handleExport = useCallback(() => {
    dispatch(exportDashboard(dateRange));
  }, [dispatch, dateRange]);

  const kpiCards = buildKpiCards(data?.summary);

  return (
    <div className="min-h-screen bg-gray-50 px-4 sm:px-6 py-6 space-y-6">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            Bảng điều khiển Admin
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Tổng quan tài chính &amp; hoạt động nền tảng
          </p>
        </div>
        <ExportButton onExport={handleExport} loading={exporting} />
      </div>

      {/* ── Date range selector ── */}
      <div className="bg-white rounded-2xl px-5 py-4 border border-gray-100 shadow-sm">
        <DateRangeSelector
          dateRange={dateRange}
          onChange={handleDateChange}
          onRefresh={handleRefresh}
          loading={loading}
        />
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-sm text-red-700">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ── Loading overlay (first load) ── */}
      {loading && !data && (
        <div className="flex items-center justify-center py-24">
          <Loader2
            size={40}
            className="animate-spin"
            style={{ color: '#045e3f' }}
          />
        </div>
      )}

      {/* ── Dashboard content ── */}
      {data && (
        <div className="space-y-6">

          {/* KPI cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpiCards.map((card) => (
              <KPICard key={card.title} {...card} />
            ))}
          </div>

          {/* Secondary stats */}
          <SecondaryStats summary={data.summary} />

          {/* Monthly goal */}
          <GoalProgress
            target={data.monthlyGoal?.target}
            achieved={data.monthlyGoal?.achieved}
            percentage={data.monthlyGoal?.percentage}
          />

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <RevenueChart data={data.revenueTrend} />
            <SignUpChart data={data.signUpTrend} />
          </div>

          {/* Top courses + Pending approvals */}
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
            <div className="xl:col-span-2">
              <TopCoursesSidebar courses={data.topCourses} />
            </div>
            <div className="xl:col-span-3">
              <PendingApprovalsTable rows={data.pendingInstructorApprovals} />
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
