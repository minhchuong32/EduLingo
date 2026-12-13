import { useState, useEffect, useCallback } from 'react';
import { 
  Eye, EyeOff, CheckCircle, AlertCircle, 
  X, Check, XCircle, ChevronDown, DollarSign, TrendingUp, BookOpen, 
  Search, Loader2, RefreshCw, AlertTriangle
} from 'lucide-react';
import { getAdminAllCourses, getAdminCourseStats, moderateCourse, toggleArchiveCourse } from '../../services/api';
import { toast } from '../../utils/toast';

const CourseMonitor = () => {
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    published: 0,
    pending: 0,
    rejected: 0,
    archived: 0,
    totalRevenue: 0
  });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [rejectModal, setRejectModal] = useState({ isOpen: false, courseId: null, note: '' });

  // Filters & Pagination
  const [activeTab, setActiveTab] = useState('all'); // 'all', 'pending', 'published', 'rejected', 'archived', 'draft'
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const limit = 10;

  // ── Fetch statistics ──
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await getAdminCourseStats();
      setStats(res);
    } catch (error) {
      console.error("Failed to fetch course stats:", error);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ── Fetch courses ──
  const fetchCourses = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        status: activeTab,
        category: categoryFilter };
      if (search.trim()) {
        params.search = search;
      }
      const res = await getAdminAllCourses(params);
      setCourses(res.courses || []);
      setTotalItems(res.total || 0);
    } catch (error) {
      console.error("Failed to fetch courses:", error);
      toast.error("Không thể tải danh sách khóa học.");
    } finally {
      setLoading(false);
    }
  }, [page, activeTab, categoryFilter, search]);

  useEffect(() => {
    Promise.resolve().then(() => fetchStats());
  }, [fetchStats]);

  useEffect(() => {
    Promise.resolve().then(() => fetchCourses());
  }, [fetchCourses]);

  const handleApprove = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn duyệt khóa học này? Khóa học sẽ được đăng bán ngay lập tức.")) return;
    try {
      await moderateCourse(id, { status: 'published' });
      toast.success("Đã duyệt khóa học thành công!");
      fetchCourses();
      fetchStats();
    } catch (error) {
      toast.error(error.message || "Lỗi khi duyệt khóa học.");
    }
  };

  const handleReject = async () => {
    if (!rejectModal.note.trim()) return toast.error("Vui lòng nhập lý do từ chối!");
    try {
      await moderateCourse(rejectModal.courseId, { status: 'rejected', reviewNote: rejectModal.note });
      toast.success("Đã từ chối khóa học!");
      setRejectModal({ isOpen: false, courseId: null, note: '' });
      fetchCourses();
      fetchStats();
    } catch (error) {
      toast.error(error.message || "Lỗi khi từ chối khóa học.");
    }
  };

  const handleToggleArchive = async (id, currentStatus) => {
    const actionText = currentStatus === 'published' ? 'ẩn' : 'khôi phục';
    if (!window.confirm(`Bạn có chắc chắn muốn ${actionText} khóa học này?`)) return;
    try {
      const res = await toggleArchiveCourse(id);
      toast.success(res.message);
      fetchCourses();
      fetchStats();
    } catch (error) {
      toast.error(error.message || "Lỗi khi thay đổi trạng thái ẩn/hiện.");
    }
  };

  const categories = [
    { value: 'all', label: 'Tất cả danh mục' },
    { value: 'IELTS', label: 'IELTS' },
    { value: 'TOEIC', label: 'TOEIC' },
    { value: 'Giao tiếp', label: 'Giao tiếp' },
    { value: 'Công việc', label: 'Công việc' },
    { value: 'Học tập', label: 'Học tập' },
  ];

  const tabs = [
    { value: 'all', label: 'Tất cả', count: stats.total },
    { value: 'pending', label: 'Chờ duyệt', count: stats.pending, badgeColor: 'bg-yellow-100 text-yellow-800' },
    { value: 'published', label: 'Đã xuất bản', count: stats.published, badgeColor: 'bg-green-100 text-green-800' },
    { value: 'rejected', label: 'Bị từ chối', count: stats.rejected, badgeColor: 'bg-red-100 text-red-800' },
    { value: 'archived', label: 'Đã ẩn', count: stats.archived, badgeColor: 'bg-gray-100 text-gray-800' },
  ];

  const totalPages = Math.ceil(totalItems / limit);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Reject Modal */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-[450px] shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Từ chối khóa học</h3>
            <p className="text-sm text-gray-500 mb-4">Vui lòng cung cấp lý do từ chối phê duyệt khóa học này.</p>
            <textarea 
              autoFocus
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:border-red-500 resize-none text-sm mb-4"
              rows={4}
              placeholder="Nhập lý do chi tiết..."
              value={rejectModal.note}
              onChange={e => setRejectModal({...rejectModal, note: e.target.value})}
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejectModal({isOpen: false, courseId: null, note: ''})} className="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-lg">Hủy</button>
              <button onClick={handleReject} className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg">Xác nhận Từ chối</button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-1 sm:mb-2">Giám sát Khóa học & Nội dung</h1>
          <p className="text-sm text-gray-500">Giám sát, phê duyệt và quản lý các khóa học trên hệ thống.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => { fetchStats(); fetchCourses(); }} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-lg shadow-sm hover:bg-gray-50">
            <RefreshCw size={16} /> Làm mới
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="bg-white rounded-2xl p-5 border border-yellow-200 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-5 opacity-20"><BookOpen size={60} className="text-yellow-600"/></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <p className="text-sm font-bold text-gray-600">Chờ duyệt</p>
            <div className="w-8 h-8 rounded-lg bg-yellow-50 text-yellow-600 flex items-center justify-center"><AlertCircle size={18}/></div>
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-2 relative z-10">{statsLoading ? '...' : stats.pending}</h2>
          <p className="text-xs font-bold text-yellow-600 flex items-center gap-1 relative z-10">
            Cần ưu tiên phê duyệt sớm
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-green-200 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-5 opacity-10"><BookOpen size={60} className="text-green-600"/></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <p className="text-sm font-bold text-gray-600">Đang hoạt động</p>
            <div className="w-8 h-8 rounded-lg bg-green-50 text-green-600 flex items-center justify-center"><CheckCircle size={18}/></div>
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-2 relative z-10">{statsLoading ? '...' : stats.published}</h2>
          <p className="text-xs font-bold text-green-600 flex items-center gap-1 relative z-10">
            <TrendingUp size={14}/> Sẵn sàng cho học viên mua
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-5 opacity-10"><DollarSign size={60} className="text-blue-600"/></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <p className="text-sm font-bold text-gray-600">Tổng doanh thu bán khóa học</p>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center"><DollarSign size={18}/></div>
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-2 relative z-10">
            {statsLoading ? '...' : `${stats.totalRevenue.toLocaleString('vi-VN')} đ`}
          </h2>
          <p className="text-xs font-bold text-blue-600 flex items-center gap-1 relative z-10">
            Tổng cộng doanh thu tích lũy
          </p>
        </div>
        <div className="bg-white rounded-2xl p-5 border border-red-100 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 p-5 opacity-10"><XCircle size={60} className="text-red-600"/></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <p className="text-sm font-bold text-gray-600">Đã ẩn / Bị từ chối</p>
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center"><XCircle size={18}/></div>
          </div>
          <h2 className="text-3xl font-black text-gray-900 mb-2 relative z-10">{statsLoading ? '...' : (stats.archived + stats.rejected)}</h2>
          <p className="text-xs font-bold text-red-600 flex items-center gap-1 relative z-10">
            {stats.archived} đã ẩn, {stats.rejected} bị từ chối
          </p>
        </div>
      </div>

      {/* Main Table Area */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm mb-8">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-none w-full sm:w-auto">
            {tabs.map(tab => (
              <button 
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`whitespace-nowrap font-bold text-sm pb-3 sm:pb-4 sm:-mb-4 px-1 transition-all ${
                  activeTab === tab.value 
                    ? 'text-[#045e3f] border-b-2 border-[#045e3f]' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`ml-1.5 text-xs py-0.5 px-1.5 rounded-full ${tab.badgeColor || 'bg-gray-100 text-gray-700'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input 
                type="text"
                placeholder="Tìm theo tên khóa học..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#045e3f] w-full sm:w-64 bg-gray-50 focus:bg-white transition-all"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') setSearch(searchInput); }}
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <select 
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
                className="w-full sm:w-auto appearance-none pl-3 pr-8 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-[#045e3f] bg-gray-50 focus:bg-white cursor-pointer font-semibold text-gray-700"
              >
                {categories.map(c => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Tên khóa học</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Giáo viên</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Giá bán</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Danh mục</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center">
                    <div className="flex items-center justify-center gap-3 text-gray-400">
                      <Loader2 size={24} className="animate-spin text-[#045e3f]" />
                      <span className="text-sm font-semibold">Đang tải danh sách khóa học...</span>
                    </div>
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-14 text-center text-gray-500 font-semibold">
                    Không tìm thấy khóa học nào phù hợp.
                  </td>
                </tr>
              ) : (
                courses.map(course => {
                  const isFree = course.price === 0;
                  const priceStr = isFree ? 'Miễn phí' : `${course.price.toLocaleString('vi-VN')} đ`;
                  
                  return (
                    <tr key={course._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4 text-xs text-gray-400 font-mono">#{course._id.slice(-4).toUpperCase()}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img 
                            src={course.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100"} 
                            alt={course.title}
                            className="w-10 h-10 rounded-lg object-cover border border-gray-100 shrink-0"
                            onError={e => { e.target.src = "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=100"; }}
                          />
                          <div>
                            <span className="font-bold text-gray-900 block leading-tight">{course.title}</span>
                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wide">
                              {course.level === 'beginner' ? 'Sơ cấp' : course.level === 'intermediate' ? 'Trung cấp' : 'Cao cấp'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <span className="font-semibold text-gray-800 block leading-tight">
                            {course.teacherId?.profile?.fullName || course.teacherId?.username || 'Chưa rõ'}
                          </span>
                          <span className="text-[10px] text-gray-400 block">{course.teacherId?.email || ''}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm font-bold text-gray-950">{priceStr}</td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 uppercase tracking-wide">
                          {course.category || 'Chung'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {course.status === 'pending' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-yellow-50 text-yellow-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                            Chờ duyệt
                          </span>
                        )}
                        {course.status === 'published' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            Đã xuất bản
                          </span>
                        )}
                        {course.status === 'rejected' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                            Bị từ chối
                          </span>
                        )}
                        {course.status === 'archived' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
                            Đã ẩn
                          </span>
                        )}
                        {course.status === 'draft' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                            Bản nháp
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Approve/Reject for pending */}
                          {course.status === 'pending' && (
                            <>
                              <button 
                                onClick={() => handleApprove(course._id)} 
                                className="px-3 py-1.5 bg-[#045e3f] text-white text-xs font-bold rounded-lg hover:bg-[#06734d] transition-colors shadow-sm flex items-center gap-1"
                              >
                                <Check size={14}/> Duyệt
                              </button>
                              <button 
                                onClick={() => setRejectModal({ isOpen: true, courseId: course._id, note: '' })} 
                                className="px-3 py-1.5 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 transition-colors flex items-center gap-1"
                              >
                                <X size={14}/> Từ chối
                              </button>
                            </>
                          )}

                          {/* Hide/Show for published/archived */}
                          {course.status === 'published' && (
                            <button 
                              onClick={() => handleToggleArchive(course._id, course.status)} 
                              className="px-3 py-1.5 bg-gray-100 text-gray-600 text-xs font-bold rounded-lg hover:bg-gray-200 transition-colors flex items-center gap-1"
                              title="Ẩn khỏi marketplace"
                            >
                              <EyeOff size={14}/> Ẩn
                            </button>
                          )}
                          {course.status === 'archived' && (
                            <button 
                              onClick={() => handleToggleArchive(course._id, course.status)} 
                              className="px-3 py-1.5 bg-emerald-50 text-[#045e3f] text-xs font-bold rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-1"
                              title="Hiện lại trên marketplace"
                            >
                              <Eye size={14}/> Hiện lại
                            </button>
                          )}

                          {course.status === 'rejected' && course.reviewNote && (
                            <span 
                              className="text-xs text-red-500 font-semibold cursor-help flex items-center gap-1"
                              title={`Lý do từ chối: ${course.reviewNote}`}
                            >
                              <AlertTriangle size={14}/> Lý do
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between text-sm text-gray-500">
          <span>
            Hiển thị {courses.length === 0 ? 0 : (page - 1) * limit + 1} - {Math.min(page * limit, totalItems)} trong tổng số <span className="font-bold text-gray-900">{totalItems}</span> kết quả
          </span>
          <div className="flex gap-1">
            <button 
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="w-8 h-8 flex items-center justify-center border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ‹
            </button>
            {Array.from({ length: totalPages }, (_, i) => (
              <button 
                key={i + 1}
                onClick={() => setPage(i + 1)}
                className={`w-8 h-8 flex items-center justify-center font-bold rounded-lg transition-all ${
                  page === i + 1 
                    ? 'bg-[#045e3f] text-white shadow-sm' 
                    : 'border border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button 
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="w-8 h-8 flex items-center justify-center border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseMonitor;
