import { useState, useEffect, useCallback } from 'react';
import {
  Users, Zap, Lock, Search, ChevronDown,
  Eye, Ban, CheckCircle2, X, UserCheck,
  Loader2, ChevronLeft, ChevronRight
} from 'lucide-react';
import { getAdminUsers, getAdminUserStats, getAdminUserDetail, toggleBanUser } from '../../services/api';
import { toast } from '../../utils/toast';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatTimeAgo = (dateStr) => {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (mins < 2) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  if (days < 30) return `${days} ngày trước`;
  return new Date(dateStr).toLocaleDateString('vi-VN');
};

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getAvatarInitials = (user) => {
  const name = user?.profile?.fullName || user?.username || '?';
  return name.charAt(0).toUpperCase();
};

const avatarBgColors = [
  'bg-violet-500', 'bg-blue-500', 'bg-emerald-500', 'bg-orange-500',
  'bg-pink-500', 'bg-teal-500', 'bg-indigo-500', 'bg-rose-500',
];

const getAvatarColor = (userId) => {
  const idx = userId ? userId.charCodeAt(userId.length - 1) % avatarBgColors.length : 0;
  return avatarBgColors[idx];
};

// ─── User Detail Modal ────────────────────────────────────────────────────────
const UserDetailModal = ({ userId, onClose, onBanToggle }) => {
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await getAdminUserDetail(userId);
        setUserData(res.user);
      } catch {
        toast.error('Không thể tải thông tin người dùng.');
        onClose();
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="bg-[#045e3f] px-6 py-4 flex items-center justify-between">
          <h2 className="text-white font-bold text-lg">Chi tiết người dùng</h2>
          <button onClick={onClose} className="text-green-200 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 size={32} className="text-[#045e3f] animate-spin" />
          </div>
        ) : userData ? (
          <div className="p-6 space-y-4">
            {/* Avatar + name */}
            <div className="flex items-center gap-4">
              {userData.profile?.avatarUrl && userData.profile.avatarUrl !== 'default-avatar.png' ? (
                <img src={userData.profile.avatarUrl} alt="avatar" className="w-16 h-16 rounded-full object-cover border-2 border-gray-100" />
              ) : (
                <div className={`w-16 h-16 rounded-full ${getAvatarColor(userData._id)} flex items-center justify-center text-white text-2xl font-bold`}>
                  {getAvatarInitials(userData)}
                </div>
              )}
              <div>
                <p className="text-gray-900 font-bold text-lg">{userData.profile?.fullName || userData.username}</p>
                <p className="text-gray-500 text-sm">@{userData.username}</p>
                <span className={`mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${
                  userData.isBanned ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                }`}>
                  {userData.isBanned ? 'BỊ KHÓA' : 'ĐANG HOẠT ĐỘNG'}
                </span>
              </div>
            </div>

            {/* Info fields */}
            <div className="space-y-3 pt-2 border-t border-gray-100">
              {[
                { label: 'Email', value: userData.email },
                { label: 'Vai trò', value: userData.role === 'teacher' ? 'Giáo viên' : 'Học viên' },
                { label: 'Ngày tham gia', value: formatDate(userData.createdAt) },
                { label: 'Đăng nhập cuối', value: formatTimeAgo(userData.lastLogin) },
                { label: 'Số điện thoại', value: userData.profile?.phoneNumber || '—' },
                { label: 'Mục tiêu học', value: userData.profile?.learningGoal || '—' },
                { label: 'Trình độ', value: userData.profile?.level || '—' },
                ...(userData.enrollmentCount !== undefined ? [{ label: 'Khóa học đã đăng ký', value: userData.enrollmentCount }] : []),
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">{label}</span>
                  <span className="text-sm font-semibold text-gray-900">{value}</span>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="pt-4 flex gap-3">
              <button
                onClick={() => { onBanToggle(userData._id, userData.isBanned); onClose(); }}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                  userData.isBanned
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                }`}
              >
                {userData.isBanned ? <><CheckCircle2 size={16} /> Mở khóa</> : <><Ban size={16} /> Khóa tài khoản</>}
              </button>
              <button onClick={onClose} className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-sm transition-colors">
                Đóng
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────
const UserManagement = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);

  // Filters & pagination
  const [activeTab, setActiveTab] = useState('user'); // 'user' | 'teacher'
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const limit = 10;

  // Modal
  const [detailUserId, setDetailUserId] = useState(null);

  // ── Fetch stats ──
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const res = await getAdminUserStats();
      setStats(res);
    } catch {
      /* ignore */
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ── Fetch users ──
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params = { role: activeTab, page, limit };
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search) params.search = search;
      const res = await getAdminUsers(params);
      setUsers(res.users || []);
      setTotal(res.total || 0);
    } catch {
      toast.error('Không thể tải danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, page, statusFilter, search]);

  useEffect(() => { Promise.resolve().then(() => fetchStats()); }, [fetchStats]);
  useEffect(() => { Promise.resolve().then(() => fetchUsers()); }, [fetchUsers]);

  // ── Handle ban toggle ──
  const handleBanToggle = async (userId) => {
    try {
      const res = await toggleBanUser(userId);
      toast.success(res.message);
      fetchUsers();
      fetchStats();
    } catch (err) {
      toast.error(err.message || 'Lỗi khi thay đổi trạng thái tài khoản.');
    }
  };

  // ── Pagination ──
  const totalPages = Math.ceil(total / limit);

  const statusOptions = [
    { value: 'all', label: 'Tất cả' },
    { value: 'active', label: 'Đang hoạt động' },
    { value: 'banned', label: 'Bị khóa' },
    { value: 'unverified', label: 'Chưa xác minh' },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Detail Modal */}
      {detailUserId && (
        <UserDetailModal
          userId={detailUserId}
          onClose={() => setDetailUserId(null)}
          onBanToggle={handleBanToggle}
        />
      )}

      {/* ── Header ── */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-1">Quản lý người dùng</h1>
        <p className="text-sm text-gray-500">Quản lý, xác minh và giám sát tất cả người tham gia nền tảng.</p>
      </div>

      {/* ── Stats Cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        {/* Total users */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 bg-emerald-50 rounded-full opacity-60" />
          <div className="flex items-start justify-between mb-3 relative z-10">
            <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
              <Users size={20} />
            </div>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
              {statsLoading ? '...' : `+${stats?.growthPercent ?? 0}% tháng này`}
            </span>
          </div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 relative z-10">TỔNG NGƯỜI DÙNG</p>
          <h2 className="text-3xl font-black text-gray-900 relative z-10">
            {statsLoading ? '—' : (stats?.total ?? 0).toLocaleString('vi-VN')}
          </h2>
          <div className="mt-3 h-1 bg-gray-100 rounded-full relative z-10">
            <div className="h-1 bg-emerald-500 rounded-full w-full" />
          </div>
        </div>

        {/* Active today */}
        <div className="bg-white rounded-2xl p-5 border border-blue-100 shadow-sm relative overflow-hidden">
          <div className="absolute -top-4 -right-4 w-20 h-20 bg-blue-50 rounded-full opacity-60" />
          <div className="flex items-start justify-between mb-3 relative z-10">
            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
              <Zap size={20} />
            </div>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
              Đang trực tuyến: {statsLoading ? '...' : stats?.activeToday ?? 0}
            </span>
          </div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 relative z-10">HOẠT ĐỘNG HÔM NAY</p>
          <h2 className="text-3xl font-black text-gray-900 relative z-10">
            {statsLoading ? '—' : (stats?.activeToday ?? 0).toLocaleString('vi-VN')}
          </h2>
          <div className="mt-3 h-1 bg-gray-100 rounded-full relative z-10">
            <div className="h-1 bg-blue-500 rounded-full" style={{ width: stats && stats.total > 0 ? `${Math.min(100, (stats.activeToday / stats.total) * 100)}%` : '0%' }} />
          </div>
        </div>

        {/* Banned users — clickable to filter */}
        <div
          className={`bg-white rounded-2xl p-5 border shadow-sm relative overflow-hidden cursor-pointer transition-all hover:shadow-md ${
            statusFilter === 'banned' ? 'border-red-400 ring-2 ring-red-200' : 'border-red-100'
          }`}
          onClick={() => {
            setStatusFilter(s => s === 'banned' ? 'all' : 'banned');
            setPage(1);
          }}
          title="Click để lọc tài khoản bị khóa"
        >
          <div className="absolute -top-4 -right-4 w-20 h-20 bg-red-50 rounded-full opacity-60" />
          <div className="flex items-start justify-between mb-3 relative z-10">
            <div className="w-10 h-10 bg-red-50 text-red-600 rounded-xl flex items-center justify-center">
              <Lock size={20} />
            </div>
            <span className="text-xs font-bold text-white bg-red-500 px-2 py-1 rounded-full">
              {statusFilter === 'banned' ? '✓ Đang lọc' : 'KHẨN CẤP'}
            </span>
          </div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-1 relative z-10">TÀI KHOẢN BỊ KHÓA</p>
          <h2 className="text-3xl font-black text-gray-900 relative z-10">
            {statsLoading ? '—' : (stats?.banned ?? 0).toLocaleString('vi-VN')}
          </h2>
          <div className="mt-3 h-1 bg-gray-100 rounded-full relative z-10">
            <div className="h-1 bg-red-500 rounded-full" style={{ width: stats?.banned > 0 ? `${Math.min(100, (stats.banned / (stats.total || 1)) * 100)}%` : '0%' }} />
          </div>
          {stats?.banned > 0 && (
            <p className="text-[10px] text-red-500 font-bold mt-2 relative z-10">Click để xem danh sách →</p>
          )}
        </div>
      </div>

      {/* ── Main table card ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        {/* Tabs + filters */}
        <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-1">
            {[{ value: 'user', label: '🎓 Học viên' }, { value: 'teacher', label: '📋 Giáo viên/Vendor' }].map(tab => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                  activeTab === tab.value
                    ? 'bg-[#045e3f] text-white shadow-sm'
                    : 'text-gray-500 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Filters row */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Search */}
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm theo tên, email..."
                className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-[#045e3f] w-56 bg-gray-50 focus:bg-white transition-all"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') setSearch(searchInput); }}
              />
            </div>

            {/* Status filter */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-[#045e3f] bg-gray-50 focus:bg-white cursor-pointer font-semibold text-gray-700"
              >
                {statusOptions.map(o => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50/70">
                {['ID NGƯỜI DÙNG', 'HỌ VÀ TÊN', 'VAI TRÒ', 'NGÀY THAM GIA', 'HOẠT ĐỘNG CUỐI', 'TRẠNG THÁI', 'THAO TÁC'].map(col => (
                  <th key={col} className="px-5 py-3.5 text-[10px] font-bold text-gray-500 uppercase tracking-widest whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center">
                    <div className="flex items-center justify-center gap-3 text-gray-400">
                      <Loader2 size={22} className="animate-spin" />
                      <span className="text-sm font-semibold">Đang tải dữ liệu...</span>
                    </div>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-14 text-center text-gray-400 text-sm font-semibold">
                    Không tìm thấy người dùng phù hợp.
                  </td>
                </tr>
              ) : (
                users.map((user) => {
                  const isBanned = user.isBanned;
                  const avatarBg = getAvatarColor(user._id);
                  const displayName = user.profile?.fullName || user.username;
                  const shortId = `#EDU-${user._id.slice(-4).toUpperCase()}`;

                  return (
                    <tr key={user._id} className="hover:bg-gray-50/50 transition-colors">
                      {/* ID */}
                      <td className="px-5 py-4 text-sm text-gray-400 font-mono">{shortId}</td>

                      {/* Name + avatar */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {user.profile?.avatarUrl && user.profile.avatarUrl !== 'default-avatar.png' ? (
                            <img
                              src={user.profile.avatarUrl}
                              alt={displayName}
                              className="w-9 h-9 rounded-full object-cover border border-gray-100 shrink-0"
                            />
                          ) : (
                            <div className={`w-9 h-9 rounded-full ${avatarBg} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                              {getAvatarInitials(user)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-gray-900 text-sm leading-tight">{displayName}</p>
                            <p className="text-xs text-gray-400">@{user.username}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-5 py-4">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          user.role === 'teacher'
                            ? 'bg-purple-50 text-purple-700'
                            : 'bg-sky-50 text-sky-700'
                        }`}>
                          {user.role === 'teacher' ? 'Giáo viên' : 'Học viên'}
                        </span>
                      </td>

                      {/* Join date */}
                      <td className="px-5 py-4 text-sm text-gray-600">{formatDate(user.createdAt)}</td>

                      {/* Last active */}
                      <td className="px-5 py-4 text-sm text-gray-600">{formatTimeAgo(user.lastLogin)}</td>

                      {/* Status */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                          isBanned
                            ? 'bg-red-50 text-red-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isBanned ? 'bg-red-500' : 'bg-emerald-500'}`} />
                          {isBanned ? 'BỊ KHÓA' : 'ĐANG HOẠT ĐỘNG'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {/* View detail */}
                          <button
                            title="Xem chi tiết"
                            onClick={() => setDetailUserId(user._id)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-[#045e3f] hover:bg-emerald-50 transition-colors"
                          >
                            <Eye size={15} />
                          </button>

                          {/* Ban / unban */}
                          <button
                            title={isBanned ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                            onClick={() => handleBanToggle(user._id, isBanned)}
                            className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${
                              isBanned
                                ? 'text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50'
                                : 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                            }`}
                          >
                            {isBanned ? <UserCheck size={15} /> : <Ban size={15} />}
                          </button>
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
        <div className="px-6 py-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-500">
          <span>
            Hiển thị {users.length === 0 ? 0 : (page - 1) * limit + 1} - {Math.min(page * limit, total)} trong tổng số <span className="font-bold text-gray-900">{total.toLocaleString('vi-VN')}</span> người dùng
          </span>

          <div className="flex items-center gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={15} />
            </button>

            {/* Page numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (page <= 3) {
                pageNum = i + 1;
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = page - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold transition-colors ${
                    page === pageNum
                      ? 'bg-[#045e3f] text-white shadow-sm'
                      : 'border border-gray-200 hover:bg-gray-50 text-gray-600'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserManagement;
