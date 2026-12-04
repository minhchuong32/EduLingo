import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  TrendingUp, Users, Star, BookOpen, MessageSquare,
  Plus, ArrowRight, ChevronDown, Clock, CheckCircle
} from 'lucide-react';
import { getTeacherDashboard, getTeacherCourses } from '../../services/api';
import { authService } from '../../services/auth.service';
import GradingModal from './components/GradingModal';
import ReplyReviewModal from './components/ReplyReviewModal';

const TeacherDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [teacherProfile, setTeacherProfile] = useState(null);
  const [recentCourses, setRecentCourses] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [selectedReview, setSelectedReview] = useState(null);

  const [recentReviews, setRecentReviews] = useState([]);
  const [pendingSubmissions, setPendingSubmissions] = useState([]);

  const formatTimeAgo = (dateString) => {
    if (!dateString) return 'Vừa xong';
    const now = new Date();
    const date = new Date(dateString);
    const secondsAgo = Math.floor((now - date) / 1000);

    if (secondsAgo < 60) return 'Vừa xong';
    const minutesAgo = Math.floor(secondsAgo / 60);
    if (minutesAgo < 60) return `${minutesAgo} phút trước`;
    const hoursAgo = Math.floor(minutesAgo / 60);
    if (hoursAgo < 24) return `${hoursAgo} giờ trước`;
    const daysAgo = Math.floor(hoursAgo / 24);
    if (daysAgo === 1) return 'Hôm qua';
    if (daysAgo < 30) return `${daysAgo} ngày trước`;

    return date.toLocaleDateString('vi-VN');
  };

  const navigate = useNavigate();

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        // 1. Lấy profile thực của teacher
        const profileRes = await authService.getProfile('teacher');
        setTeacherProfile(profileRes?.data || null);

        // 2. Lấy dashboard analytics thực
        const dashRes = await getTeacherDashboard();
        setData(dashRes);
        setPendingSubmissions(dashRes?.pendingSubmissions || []);
        setRecentReviews(dashRes?.recentReviews || []);

        // 3. Lấy danh sách khóa học thực (top 5)
        const coursesRes = await getTeacherCourses({ page: 1, limit: 5 });
        setRecentCourses(coursesRes?.courses || []);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, []);


  const getHourGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Chào buổi sáng';
    if (hour < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };

  const formatCurrency = (num) => {
    if (!num) return '0đ';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M đ`;
    return `${num.toLocaleString('vi-VN')}đ`;
  };

  const StatCard = ({ icon: Icon, label, value, sub, color = 'green', badge }) => (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
          color === 'green' ? 'bg-green-50 text-green-700'
          : color === 'yellow' ? 'bg-yellow-50 text-yellow-600'
          : color === 'blue' ? 'bg-blue-50 text-blue-600'
          : 'bg-red-50 text-red-600'
        }`}>
          <Icon size={20} />
        </div>
        {badge && (
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
            badge === 'up' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-600'
          }`}>
            {badge === 'up' ? '↑ 12%' : '↓ 3%'}
          </span>
        )}
      </div>
      <p className="text-2xl font-extrabold text-gray-900 mb-1">{value}</p>
      <p className="text-sm font-semibold text-gray-500">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7f5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
          <p className="text-gray-500 font-semibold">Đang tải dashboard...</p>
        </div>
      </div>
    );
  }

  const overview = data?.overview || {};
  const monthlyRevenue = data?.monthlyRevenue || [];
  const studentsByCourse = data?.studentsByCourse || [];
  const topCourses = data?.topCourses || [];

  const maxBarHeight = Math.max(...monthlyRevenue.map(m => m.revenue), 1);

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      {/* Page Header Banner */}
      <div className="bg-gradient-to-r from-[#e8f5ec] to-[#d1ead9] border-b border-green-100 px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1a2e21]">
              {getHourGreeting()}, {teacherProfile?.profile?.fullName || teacherProfile?.username || 'Giảng viên'}! 👋
            </h1>
            <p className="text-sm text-green-700 mt-1">Dưới đây là tóm tắt hoạt động của bạn hôm nay.</p>
          </div>
          <Link
            to="/teacher/courses"
            className="flex items-center gap-2 px-5 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-xl shadow-lg transition-all text-sm"
          >
            <Plus size={16} /> Tạo khóa học mới
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
          <StatCard
            icon={TrendingUp}
            label="Doanh thu tháng"
            value={formatCurrency(overview.currentMonthRevenue)}
            sub="↑ 12% so với tháng trước"
            color="green"
            badge="up"
          />
          <StatCard
            icon={Users}
            label="Tổng học viên"
            value={(overview.totalStudents || 0).toLocaleString()}
            sub="↑ 8.1% Tổng trưởng"
            color="blue"
            badge="up"
          />
          <StatCard
            icon={Star}
            label="Đánh giá TB"
            value={`${overview.avgRating || 0}/5.0`}
            sub={`${(overview.totalRatings || 0).toLocaleString()} lượt đánh giá`}
            color="yellow"
          />
          <StatCard
            icon={BookOpen}
            label="Khóa học Active"
            value={overview.activeCourses || 0}
            sub={overview.pendingCourses > 0 ? `${overview.pendingCourses} khóa chờ duyệt` : 'Tất cả đang hoạt động'}
            color="green"
          />
          <StatCard
            icon={MessageSquare}
            label="Bài tập chờ chấm"
            value={overview.totalPendingSubmissions || 0}
            sub="Cần đánh giá ngay"
            color="red"
          />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">

          {/* Bar Chart */}
          <div className="xl:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-gray-900">Doanh thu 6 tháng</h2>
              <button className="flex items-center gap-1.5 text-xs text-gray-500 font-semibold border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                Tháng 1 - Tháng 6 <ChevronDown size={14} />
              </button>
            </div>
            <div className="flex items-end gap-3 h-40">
              {monthlyRevenue.length > 0 ? monthlyRevenue.map((m, i) => {
                const barPercent = maxBarHeight > 0 ? (m.revenue / maxBarHeight) * 100 : 0;
                const isLast = i === monthlyRevenue.length - 1;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex flex-col justify-end" style={{ height: '120px' }}>
                      <div
                        className={`w-full rounded-t-lg transition-all duration-500 ${isLast ? 'bg-[#1f3f2d]' : 'bg-[#c5ddc9]'}`}
                        style={{ height: `${Math.max(barPercent, 3)}%` }}
                        title={`${m.month}: ${formatCurrency(m.revenue)}`}
                      />
                    </div>
                    <span className="text-xs font-semibold text-gray-500">{m.month}</span>
                  </div>
                );
              }) : (
                <div className="w-full flex items-center justify-center text-sm text-gray-400">
                  Chưa có dữ liệu doanh thu
                </div>
              )}
            </div>
          </div>

          {/* Students by course */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <h2 className="text-base font-bold text-gray-900 mb-5">Học viên theo khóa học</h2>
            {studentsByCourse.length === 0 ? (
              <div className="text-sm text-gray-400 text-center py-8">Chưa có dữ liệu</div>
            ) : (
              <div className="space-y-4">
                {studentsByCourse.map((c, i) => (
                  <div key={i}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-semibold text-gray-700 truncate max-w-[70%]">{c.title}</span>
                      <span className="text-gray-500 text-xs font-bold">{c.percent}% ({c.count} HV)</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#2f6345] to-[#10B981] rounded-full transition-all duration-700"
                        style={{ width: `${c.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* My Courses Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 mb-6 overflow-hidden">
          <div className="flex items-center justify-between p-6 border-b border-gray-50">
            <h2 className="text-base font-bold text-gray-900">Khóa học của tôi</h2>
            <Link to="/teacher/courses" className="text-sm font-bold text-[#2f6345] hover:text-[#1f3f2d] flex items-center gap-1 transition-colors">
              Xem tất cả <ArrowRight size={14} />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="px-6 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Tên khóa học</th>
                  <th className="px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Học viên</th>
                  <th className="px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Đánh giá</th>
                  <th className="px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Doanh thu</th>
                  <th className="px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentCourses.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-10 text-center text-gray-400">Chưa có khóa học nào</td></tr>
                ) : recentCourses.map((c, i) => (
                  <tr key={c._id || i} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4 font-semibold text-gray-800 max-w-[240px] truncate">{c.title}</td>
                    <td className="px-4 py-4 text-gray-600">{(c.enrolledCount || c.totalEnrollments || 0).toLocaleString()}</td>
                    <td className="px-4 py-4">
                      <span className="flex items-center gap-1 text-yellow-500 font-bold">
                        <Star size={14} fill="currentColor" /> {c.averageRating || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-4 font-bold text-[#2f6345]">{formatCurrency(c.totalRevenue)}</td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-full border ${
                        c.status === 'published' ? 'bg-green-50 text-green-700 border-green-100'
                        : c.status === 'pending' ? 'bg-orange-50 text-orange-600 border-orange-100'
                        : 'bg-gray-50 text-gray-500 border-gray-100'
                      }`}>
                        <CheckCircle size={12} /> {c.status === 'published' ? 'Đang bán' : c.status === 'pending' ? 'Chờ duyệt' : 'Bản nháp'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reviews + Q&A Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Recent Reviews */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-50">
              <h2 className="text-base font-bold text-gray-900">Đánh giá gần đây</h2>
              <Link to="/teacher/reviews" className="text-sm font-bold text-[#2f6345] hover:text-[#1f3f2d] flex items-center gap-1 transition-colors">
                Xem tất cả <ArrowRight size={14} />
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {recentReviews.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-400 font-semibold">
                  Chưa có đánh giá nào cho các khóa học của bạn.
                </div>
              ) : (
                recentReviews.map((r, i) => (
                  <div key={r.id || i} className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2.5">
                        <img src={r.avatar} className="w-9 h-9 rounded-full object-cover" alt={r.name} />
                        <div>
                          <p className="text-sm font-bold text-gray-900">{r.name}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <div className="flex text-yellow-400 text-xs">
                              {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                            </div>
                            <span className="text-[10px] text-gray-400 font-semibold">({r.courseTitle})</span>
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-gray-400 font-semibold">{formatTimeAgo(r.time)}</span>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed mb-3 italic">"{r.comment}"</p>
                    {r.teacherReply ? (
                      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 mt-2">
                        <p className="text-[11px] font-bold text-gray-700 mb-1">Phản hồi của bạn:</p>
                        <p className="text-xs text-gray-600 italic">"{r.teacherReply}"</p>
                      </div>
                    ) : (
                      <button 
                        className="text-xs font-bold text-[#2f6345] hover:underline"
                        onClick={() => setSelectedReview(r)}
                      >
                        ↩ Trả lời
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending Submissions */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-50">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-gray-900">Bài tập chờ chấm</h2>
                <span className="w-5 h-5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">{overview.totalPendingSubmissions || 0}</span>
              </div>
              <Link to="/teacher/submissions" className="text-sm font-bold text-[#2f6345] hover:text-[#1f3f2d] flex items-center gap-1 transition-colors">
                Xem tất cả <ArrowRight size={14} />
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {pendingSubmissions.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-400 font-semibold">
                  Tuyệt vời! Không có bài tập nào đang chờ chấm.
                </div>
              ) : (
                pendingSubmissions.map((s, i) => (
                  <div key={s.id || i} className="p-5 hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-start gap-3">
                      <img src={s.avatar} className="w-9 h-9 rounded-full shrink-0 mt-0.5 object-cover" alt={s.name} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-bold text-gray-900 truncate">{s.name}</p>
                          <div className="flex items-center gap-1.5 text-xs text-gray-400 whitespace-nowrap">
                            <Clock size={11} /> {formatTimeAgo(s.time)}
                          </div>
                        </div>
                        <p className="text-sm font-semibold text-[#2f6345] mb-1 truncate">{s.lessonTitle}</p>
                        <p className="text-xs text-gray-500 mb-3 truncate">Khóa: {s.courseTitle}</p>
                        <button 
                          className="px-3.5 py-1.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-xs font-bold rounded-lg transition-all shadow-sm"
                          onClick={() => setSelectedSubmission(s)}
                        >
                          Chấm điểm
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>

      {selectedSubmission && (
        <GradingModal
          submission={selectedSubmission}
          onClose={() => setSelectedSubmission(null)}
          onSuccess={(id) => {
            setPendingSubmissions(prev => prev.filter(s => s.id !== id));
            setSelectedSubmission(null);
            // Optionally update total pending
            if (data && data.overview) {
              setData({ ...data, overview: { ...data.overview, totalPendingSubmissions: Math.max(0, data.overview.totalPendingSubmissions - 1) } });
            }
          }}
        />
      )}

      {selectedReview && (
        <ReplyReviewModal
          review={selectedReview}
          onClose={() => setSelectedReview(null)}
          onSuccess={(id, replyText) => {
            setRecentReviews(prev => prev.map(r => r.id === id ? { ...r, teacherReply: replyText } : r));
            setSelectedReview(null);
          }}
        />
      )}
    </div>
  );
};

export default TeacherDashboard;
