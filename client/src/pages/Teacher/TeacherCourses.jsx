import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus, Search, Filter, Edit2, Trash2, BookOpen,
  Users, Star, TrendingUp, ChevronLeft, ChevronRight, Eye
} from 'lucide-react';
import { getTeacherCourses, getTeacherDashboard } from '../../services/api';

const STATUS_LABELS = {
  published: { label: 'Đang bán', color: 'bg-green-50 text-green-700 border-green-200' },
  draft: { label: 'Bản nháp', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  pending: { label: 'Chờ duyệt', color: 'bg-orange-50 text-orange-600 border-orange-200' },
  rejected: { label: 'Bị từ chối', color: 'bg-red-50 text-red-600 border-red-200' },
  paused: { label: 'Tạm dừng', color: 'bg-gray-50 text-gray-500 border-gray-200' },
};

const LEVEL_LABELS = {
  beginner: 'Cơ bản',
  intermediate: 'Trung cấp',
  advanced: 'Nâng cao',
};

const TeacherCourses = () => {
  const [courses, setCourses] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, active: 0, totalStudents: 0, avgRating: 0, totalRevenue: 0 });
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [activeStatus, setActiveStatus] = useState('all');
  const [page, setPage] = useState(1);

  const navigate = useNavigate();

  const fetchStats = async () => {
    try {
      const dashRes = await getTeacherDashboard();
      if (dashRes && dashRes.overview) {
        setStats({
          total: dashRes.overview.totalCourses || 0,
          active: dashRes.overview.activeCourses || 0,
          totalStudents: dashRes.overview.totalStudents || 0,
          avgRating: dashRes.overview.avgRating || 0,
          totalRevenue: dashRes.financials?.totalGrossRevenue || 0,
        });
      }
    } catch (err) {
      console.error('Error fetching global stats:', err);
    }
  };

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const res = await getTeacherCourses({ page, limit: 5, search, status: activeStatus });
      if (res) {
        setCourses(res.courses || []);
        setPagination(res.pagination || { currentPage: 1, totalPages: 1, totalItems: 0 });
      }
    } catch (err) {
      console.error('Error fetching teacher courses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchStats());
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchCourses());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search, activeStatus]);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(searchInput); setPage(1); }, 500);
    return () => clearTimeout(t);
  }, [searchInput]);

  const formatCurrency = (num) => {
    if (!num) return '0đ';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M đ`;
    return `${num.toLocaleString('vi-VN')}đ`;
  };

  const StatusBadge = ({ status }) => {
    const s = STATUS_LABELS[status] || STATUS_LABELS.draft;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-full border ${s.color}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
        {s.label}
      </span>
    );
  };

  const tabBtns = [
    { key: 'all', label: 'Tất cả' },
    { key: 'published', label: 'Đang bán' },
    { key: 'pending', label: 'Chờ duyệt' },
    { key: 'draft', label: 'Bản nháp' },
    { key: 'paused', label: 'Tạm dừng' },
  ];

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      {/* Page Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-start gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Quản lý khóa học của tôi</h1>
            <p className="text-sm text-gray-500 mt-1">Theo dõi hiệu suất và quản lý nội dung giảng dạy của bạn.</p>
          </div>
          <button
            onClick={() => navigate('/teacher/courses/new')}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-xl shadow-lg transition-all text-sm"
          >
            <Plus size={16} /> Tạo khóa học mới
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Tổng khóa học', value: stats.total, tag: 'TOTAL', icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
            { label: 'Học viên đang học', value: stats.totalStudents.toLocaleString(), tag: 'ACTIVE', icon: Users, color: 'text-green-600 bg-green-50' },
            { label: 'Tổng doanh thu (VNĐ)', value: formatCurrency(stats.totalRevenue), tag: 'REVENUE', icon: TrendingUp, color: 'text-purple-600 bg-purple-50' },
            { label: 'Đánh giá trung bình', value: stats.avgRating, tag: 'RATING', icon: Star, color: 'text-yellow-500 bg-yellow-50' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${s.color}`}>
                  <s.icon size={18} />
                </div>
                <span className="text-[10px] font-black tracking-widest text-gray-300">{s.tag}</span>
              </div>
              <p className="text-2xl font-extrabold text-gray-900">{s.value}</p>
              <p className="text-xs font-semibold text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Filters & Search */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2 flex-1 max-w-xs bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              <Search size={16} className="text-gray-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm kiếm khóa học..."
                className="bg-transparent text-sm flex-1 focus:outline-none text-gray-700 placeholder-gray-400"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {tabBtns.map(t => (
                <button
                  key={t.key}
                  onClick={() => { setActiveStatus(t.key); setPage(1); }}
                  className={`px-4 py-1.5 text-sm font-bold rounded-lg transition-all ${
                    activeStatus === t.key
                      ? 'bg-[#1f3f2d] text-white'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <button className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-200 text-gray-500 text-sm font-semibold rounded-lg hover:bg-gray-50 transition-colors">
                <Filter size={14} /> Tất cả danh mục
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50">
                  <th className="text-left px-5 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Khóa học</th>
                  <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Danh mục/Cấp độ</th>
                  <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Học viên</th>
                  <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Trạng thái</th>
                  <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-5 py-4"><div className="flex gap-3"><div className="w-14 h-10 bg-gray-200 rounded-lg" /><div className="space-y-2"><div className="h-3 bg-gray-200 rounded w-40" /><div className="h-2 bg-gray-200 rounded w-24" /></div></div></td>
                      <td className="px-4 py-4"><div className="h-3 bg-gray-200 rounded w-20" /></td>
                      <td className="px-4 py-4"><div className="h-3 bg-gray-200 rounded w-12" /></td>
                      <td className="px-4 py-4"><div className="h-6 bg-gray-200 rounded-full w-20" /></td>
                      <td className="px-4 py-4"><div className="h-3 bg-gray-200 rounded w-16" /></td>
                    </tr>
                  ))
                ) : courses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-gray-400">
                        <BookOpen size={32} className="opacity-50" />
                        <p className="font-semibold">Không tìm thấy khóa học nào</p>
                        <button
                          onClick={() => navigate('/teacher/courses/new')}
                          className="px-4 py-2 bg-[#1f3f2d] text-white text-sm font-bold rounded-lg hover:bg-[#152a1e] transition-colors mt-2"
                        >
                          + Tạo khóa học đầu tiên
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : courses.map((course) => (
                  <tr key={course._id} className="hover:bg-gray-50/70 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-10 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                          {course.thumbnailUrl ? (
                            <img src={course.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-300">
                              <BookOpen size={16} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate max-w-[220px] text-sm">{course.title}</p>
                          <p className="text-xs text-gray-400 mt-0.5">
                            Cập nhật {course.updatedAt ? new Date(course.updatedAt).toLocaleDateString('vi-VN') : '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col gap-1">
                        {course.category && (
                          <span className="inline-block px-2 py-0.5 text-[11px] font-bold bg-green-50 text-green-700 rounded-md w-fit">{course.category}</span>
                        )}
                        <span className="text-xs text-gray-500">{LEVEL_LABELS[course.level] || course.level || 'Tất cả'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 font-bold text-gray-800">{(course.enrolledCount || 0).toLocaleString()}</td>
                    <td className="px-4 py-4"><StatusBadge status={course.status} /></td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/teacher/courses/${course._id}`}
                          className="p-1.5 text-gray-400 hover:text-[#2f6345] hover:bg-green-50 rounded-lg transition-all"
                          title="Quản lý nội dung"
                        >
                          <Edit2 size={15} />
                        </Link>
                        <Link
                          to={`/courses/${course._id}`}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Xem trang công khai"
                        >
                          <Eye size={15} />
                        </Link>
                        <button
                          className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          title="Xóa khóa học"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 0 && (
            <div className="flex items-center justify-between px-5 py-4 border-t border-gray-50">
              <p className="text-sm text-gray-500">
                Hiển thị {Math.min((page - 1) * 5 + 1, pagination.totalItems)}–{Math.min(page * 5, pagination.totalItems)} của {pagination.totalItems} khóa học
              </p>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-9 h-9 rounded-lg text-sm font-bold transition-all ${
                      page === p ? 'bg-[#1f3f2d] text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={page === pagination.totalPages}
                  className="p-2 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default TeacherCourses;
