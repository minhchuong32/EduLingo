import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyCourses, deleteOrder } from '../../services/api';
import { toast } from '../../utils/toast';

const MyCourses = () => {
  const [courses, setCourses] = useState({ paid: [], pending: [] });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('paid'); // 'paid' or 'pending'
  const [error, setError] = useState('');

  // Filter & Search States (similar to CourseList.jsx)
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState(''); // Debounced helper
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const limit = 6; // Items per page

  // Predefined Categories & Levels matching CourseList.jsx
  const categories = ['All', 'IELTS', 'TOEIC', 'Giao tiếp', 'Từ vựng', 'Ngữ pháp', 'Phát âm', 'Chuyên ngành'];
  const levels = [
    { value: 'All', label: 'Tất cả trình độ' },
    { value: 'beginner', label: 'Cơ bản (Beginner)' },
    { value: 'intermediate', label: 'Trung cấp (Intermediate)' },
    { value: 'advanced', label: 'Nâng cao (Advanced)' }
  ];

  // Dynamic sort options based on active tab
  const sortOptions = activeTab === 'paid' ? [
    { value: 'newest', label: 'Mới đăng ký' },
    { value: 'titleAsc', label: 'Tên khóa học (A-Z)' },
    { value: 'titleDesc', label: 'Tên khóa học (Z-A)' },
    { value: 'progressDesc', label: 'Tiến độ (Cao → Thấp)' },
    { value: 'progressAsc', label: 'Tiến độ (Thấp → Cao)' }
  ] : [
    { value: 'newest', label: 'Mới đăng ký' },
    { value: 'titleAsc', label: 'Tên khóa học (A-Z)' },
    { value: 'titleDesc', label: 'Tên khóa học (Z-A)' },
    { value: 'priceDesc', label: 'Giá (Cao → Thấp)' },
    { value: 'priceAsc', label: 'Giá (Thấp → Cao)' }
  ];

  const fetchMyCourses = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyCourses();
      if (res) {
        setCourses(res);
      }
    } catch (err) {
      console.error("Lỗi lấy danh sách khóa học cá nhân:", err);
      setError(err.message || "Không thể tải danh sách khóa học. Vui lòng đăng nhập lại.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchMyCourses());
  }, []);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 500);
    return () => clearTimeout(handler);
  }, [searchInput]);

  

  const handleDeleteOrder = async (orderId) => {
    if (!window.confirm("Bạn có chắc chắn muốn hủy đăng ký khóa học này không?")) return;
    try {
      await deleteOrder(orderId);
      toast.success("Hủy đăng ký khóa học thành công.");
      fetchMyCourses();
    } catch (err) {
      console.error("Lỗi xóa đơn hàng:", err);
      toast.error(err.message || "Đã xảy ra lỗi khi hủy đơn hàng.");
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('All');
    setLevel('All');
    setSortBy('newest');
    setPage(1);
  };

  const handleRemoveSearch = () => {
    setSearchInput('');
    setSearch('');
    setPage(1);
  };

  const handleRemoveCategory = () => {
    setCategory('All');
    setPage(1);
  };

  const handleRemoveLevel = () => {
    setLevel('All');
    setPage(1);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Client-side filtering & sorting logic
  const rawList = activeTab === 'paid' ? courses.paid : courses.pending;

  const filteredList = rawList.filter((item) => {
    // Search keyword filter
    if (search && !item.title?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    // Category filter
    if (category !== 'All' && item.category !== category) {
      return false;
    }
    // Level filter
    if (level !== 'All' && item.level !== level) {
      return false;
    }
    return true;
  });

  const sortedList = [...filteredList].sort((a, b) => {
    if (sortBy === 'newest') {
      const dateA = new Date(a.createdAt || 0);
      const dateB = new Date(b.createdAt || 0);
      return dateB - dateA;
    }
    if (sortBy === 'titleAsc') {
      return (a.title || '').localeCompare(b.title || '');
    }
    if (sortBy === 'titleDesc') {
      return (b.title || '').localeCompare(a.title || '');
    }
    if (sortBy === 'progressDesc') {
      const progA = a.progressPercent !== undefined ? a.progressPercent : ((a.lessonsCompleted || 0) / (a.totalLessons || 12)) * 100;
      const progB = b.progressPercent !== undefined ? b.progressPercent : ((b.lessonsCompleted || 0) / (b.totalLessons || 12)) * 100;
      return progB - progA;
    }
    if (sortBy === 'progressAsc') {
      const progA = a.progressPercent !== undefined ? a.progressPercent : ((a.lessonsCompleted || 0) / (a.totalLessons || 12)) * 100;
      const progB = b.progressPercent !== undefined ? b.progressPercent : ((b.lessonsCompleted || 0) / (b.totalLessons || 12)) * 100;
      return progA - progB;
    }
    if (sortBy === 'priceDesc') {
      return (b.finalPrice || 0) - (a.finalPrice || 0);
    }
    if (sortBy === 'priceAsc') {
      return (a.finalPrice || 0) - (b.finalPrice || 0);
    }
    return 0;
  });

  // Pagination calculations
  const totalItems = sortedList.length;
  const totalPages = Math.ceil(totalItems / limit);
  const paginatedItems = sortedList.slice((page - 1) * limit, page * limit);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center pt-20">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-[#1f3f2d] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 mt-4 font-semibold">Đang tải khóa học của bạn...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center pt-20">
        <div className="bg-white rounded-3xl border border-red-100 shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Đã xảy ra lỗi</h3>
          <p className="text-sm text-gray-500 mb-6">{error}</p>
          <Link to="/login" className="px-6 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-xl shadow-lg transition-all inline-block">
            Đăng nhập ngay
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 pt-20 md:pt-28 pb-16 md:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Section with Search Box */}
        <div className="bg-gradient-to-tr from-[#1f3f2d] to-[#3a7551] rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-12 shadow-xl shadow-green-950/10 mb-6 sm:mb-12 relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 w-64 h-64 bg-white/5 rounded-full blur-3xl pointer-events-none" />
          <div className="max-w-2xl relative z-10">
            <span className="inline-block px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full bg-white/10 text-white text-[11px] sm:text-xs font-bold uppercase tracking-wider backdrop-blur-md border border-white/5">
              Hành trình học tập của bạn
            </span>
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-black text-white leading-tight mt-3 sm:mt-4 mb-3 sm:mb-4">
              Khóa Học Của Tôi
            </h1>
            <p className="text-green-100 text-xs sm:text-sm md:text-base mb-5 sm:mb-8">
              Theo dõi lộ trình, tiếp tục các bài học còn dang dở hoặc hoàn tất thanh toán để nhận quyền truy cập vào các bài giảng chất lượng cao.
            </p>

            {/* Search Input Box (matching CourseList.jsx) */}
            <div className="relative max-w-lg bg-white p-1.5 sm:p-2 rounded-2xl shadow-lg border border-gray-100 flex items-center">
              <svg className="w-5 h-5 text-gray-400 ml-2.5 sm:ml-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Tìm khóa học của bạn: IELTS, giao tiếp..."
                className="flex-1 min-w-0 px-2.5 sm:px-3 py-2 text-sm text-gray-800 focus:outline-none placeholder-gray-400"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput('')}
                  className="p-1.5 hover:bg-gray-100 rounded-full transition-colors mr-1 shrink-0"
                >
                  <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tab Selection Controls */}
        <div className="border-b border-gray-200 flex space-x-5 sm:space-x-8 mb-6 sm:mb-10 overflow-x-auto scrollbar-none pb-1">
          <button 
            onClick={() => { setActiveTab('paid'); setPage(1); }}
            className={`pb-4 text-base font-bold transition-all relative whitespace-nowrap flex items-center gap-2.5 ${
              activeTab === 'paid' ? 'text-[#1f3f2d]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            Khóa học đang học ({courses.paid.length})
            {activeTab === 'paid' && (
              <span className="absolute bottom-0 left-0 w-full h-1 bg-[#2f6345] rounded-full" />
            )}
          </button>
          <button 
            onClick={() => { setActiveTab('pending'); setPage(1); }}
            className={`pb-4 text-base font-bold transition-all relative whitespace-nowrap flex items-center gap-2.5 ${
              activeTab === 'pending' ? 'text-[#1f3f2d]' : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Chờ thanh toán ({courses.pending.length})
            {activeTab === 'pending' && (
              <span className="absolute bottom-0 left-0 w-full h-1 bg-[#2f6345] rounded-full" />
            )}
          </button>
        </div>

        {/* Layout Grid (Filters on Left, Items on Right) */}
        <div className="lg:grid lg:grid-cols-12 lg:gap-8">

          {/* Left Column: Filter Sidebar */}
          <aside className="lg:col-span-3 mb-8 lg:mb-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sticky top-28">
              <div className="flex justify-between items-center pb-4 border-b border-gray-100 mb-6">
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 8.293A1 1 0 013 7.586V4z" />
                  </svg>
                  Bộ lọc tìm kiếm
                </h3>
                <button
                  onClick={handleResetFilters}
                  className="text-xs text-red-600 hover:text-red-800 font-bold transition-colors animate-pulse"
                >
                  Xóa tất cả
                </button>
              </div>

              {/* Category Filter */}
              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Danh mục khóa học</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin">
                  {categories.map((cat) => (
                    <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name="category"
                        checked={category === cat}
                        onChange={() => { setCategory(cat); setPage(1); }}
                        className="w-4 h-4 text-[#2f6345] border-gray-300 focus:ring-[#2f6345] accent-[#2f6345]"
                      />
                      <span className={`text-sm transition-colors ${category === cat ? 'text-gray-900 font-bold' : 'text-gray-600 group-hover:text-gray-900'}`}>
                        {cat === 'All' ? 'Tất cả danh mục' : cat}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Level Filter */}
              <div className="mb-2 pt-6 border-t border-gray-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Trình độ</h4>
                <div className="space-y-2">
                  {levels.map((lvl) => (
                    <label key={lvl.value} className="flex items-center gap-3 cursor-pointer group">
                      <input
                        type="radio"
                        name="level"
                        checked={level === lvl.value}
                        onChange={() => { setLevel(lvl.value); setPage(1); }}
                        className="w-4 h-4 text-[#2f6345] border-gray-300 focus:ring-[#2f6345] accent-[#2f6345]"
                      />
                      <span className={`text-sm transition-colors ${level === lvl.value ? 'text-gray-900 font-bold' : 'text-gray-600 group-hover:text-gray-900'}`}>
                        {lvl.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: Listing Items */}
          <main className="lg:col-span-9">

            {/* Header Control Panel */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 flex flex-wrap justify-between items-center gap-4">
              <div className="text-sm font-semibold text-gray-700">
                Hiển thị <span className="text-gray-900 font-bold">{paginatedItems.length}</span> trên <span className="text-gray-900 font-bold">{totalItems}</span> kết quả
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                  className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 font-semibold focus:outline-none focus:ring-2 focus:ring-[#2f6345]/20 focus:border-[#2f6345]"
                >
                  {sortOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Filter Badges */}
            {(category !== 'All' || level !== 'All' || search) && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-xs text-gray-400 font-semibold mr-1">Lọc theo:</span>
                {search && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#1f3f2d] bg-green-50 rounded-full border border-green-100">
                    Từ khóa: "{search}"
                    <button onClick={handleRemoveSearch} className="hover:text-red-500 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </span>
                )}
                {category !== 'All' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#1f3f2d] bg-green-50 rounded-full border border-green-100">
                    Danh mục: {category}
                    <button onClick={handleRemoveCategory} className="hover:text-red-500 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </span>
                )}
                {level !== 'All' && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#1f3f2d] bg-green-50 rounded-full border border-green-100">
                    Trình độ: {levels.find(l => l.value === level)?.label.split(' ')[0]}
                    <button onClick={handleRemoveLevel} className="hover:text-red-500 transition-colors">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* List/Grid View Rendering */}
            {paginatedItems.length === 0 ? (
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-12 text-center max-w-xl mx-auto mt-8">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 text-gray-400">
                  <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Không tìm thấy khóa học nào phù hợp</h3>
                <p className="text-sm text-gray-500 mb-6">Hãy thử thay đổi điều kiện tìm kiếm hoặc thiết lập lại bộ lọc để tìm thấy các khóa học thú vị.</p>
                <button
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-xl shadow-lg transition-all"
                >
                  Xóa toàn bộ bộ lọc
                </button>
              </div>
            ) : activeTab === 'paid' ? (
              /* Paid grid */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12 animate-fadeIn">
                {paginatedItems.map((course) => {
                  const completed = course.lessonsCompleted || 0;
                  const total = course.totalLessons || 12;
                  const progress = course.progressPercent !== undefined ? Math.round(course.progressPercent) : Math.round((completed / total) * 100);

                  return (
                    <div key={course._id || course.enrollmentId} className="bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col h-full group">
                      <Link to={`/courses/${course._id}`} className="relative h-48 overflow-hidden bg-gray-900 block">
                        <img 
                          src={course.thumbnailUrl || "https://images.unsplash.com/photo-1513258496099-481620d4ce8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"} 
                          alt={course.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-80" 
                        />
                        <div className="absolute top-4 left-4">
                          <span className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50/90 backdrop-blur-sm rounded-full border border-blue-100">
                            {course.category || 'Ngoại ngữ'}
                          </span>
                        </div>
                        <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-1 rounded-md">
                          Cấp độ: {course.level === 'beginner' ? 'Cơ bản' : course.level === 'intermediate' ? 'Trung cấp' : course.level === 'advanced' ? 'Nâng cao' : 'Mọi cấp độ'}
                        </div>
                      </Link>

                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <Link to={`/courses/${course._id}`}>
                            <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-[#2f6345] transition-colors line-clamp-2">
                              {course.title}
                            </h3>
                          </Link>
                          <p className="text-xs text-gray-400 mb-6 font-medium">
                            Giảng viên: {course.teacherId?.username || "Chuyên gia EduLingo"}
                          </p>
                          
                          {/* Progress Tracker */}
                          <div className="space-y-2 mb-6">
                            <div className="flex justify-between items-center text-xs font-bold text-gray-500">
                              <span>Tiến độ học tập</span>
                              <span className="text-[#2f6345]">{progress}%</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-[#1f3f2d] to-[#3a7551] rounded-full transition-all duration-500"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <div className="text-[11px] text-gray-400 flex items-center gap-1.5">
                              <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              Đã hoàn thành {completed}/{total} bài học
                            </div>
                          </div>
                        </div>

                        <Link 
                          to={`/courses/${course._id}`}
                          className="w-full text-center py-3 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-2xl shadow-md transition-colors flex items-center justify-center gap-2 hover:scale-[1.01]"
                        >
                          Vào học ngay
                          <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Pending list */
              <div className="space-y-6 max-w-4xl mx-auto mb-12 animate-fadeIn">
                {paginatedItems.map((order) => (
                  <div key={order._id || order.orderId} className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 md:p-8 flex flex-col md:flex-row gap-6 md:items-center justify-between hover:shadow-md transition-shadow">
                    <div className="flex gap-4 sm:gap-6 items-start">
                      <Link to={`/courses/${order._id}`}>
                        <img 
                          src={order.thumbnailUrl || "https://images.unsplash.com/photo-1513258496099-481620d4ce8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"} 
                          alt={order.title} 
                          className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover bg-gray-100 flex-shrink-0 hover:opacity-90 transition-opacity"
                        />
                      </Link>
                      <div className="space-y-1">
                        <div className="flex flex-wrap gap-2 items-center">
                          <span className="px-2.5 py-0.5 text-[9px] font-black uppercase text-orange-700 bg-orange-50 rounded-full border border-orange-100">
                            Chờ thanh toán
                          </span>
                          <span className="text-[10px] font-semibold text-gray-400">
                            Đăng ký: {formatDate(order.createdAt)}
                          </span>
                        </div>
                        <Link to={`/courses/${order._id}`}>
                          <h3 className="text-base sm:text-lg font-bold text-gray-900 line-clamp-1 hover:text-[#2f6345] transition-colors">
                            {order.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-500">
                          Giảng viên: {order.teacherId?.username || "EduLingo Expert"}
                        </p>
                        <div className="pt-2 text-xs font-semibold text-gray-400 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                          Hình thức đề xuất: {order.paymentMethod ? order.paymentMethod.toUpperCase() : 'VNPay'}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-4 pt-4 md:pt-0 border-t md:border-t-0 border-gray-50">
                      <div className="text-left md:text-right">
                        <span className="text-xs text-gray-400 block font-semibold uppercase tracking-wider">Học phí cần trả</span>
                        <span className="text-xl sm:text-2xl font-black text-[#2f6345]">
                          {order.finalPrice?.toLocaleString()}đ
                        </span>
                        {order.discountPrice > 0 && (
                          <span className="text-xs text-gray-400 line-through block">
                            {order.originalPrice?.toLocaleString()}đ
                          </span>
                        )}
                      </div>
                      
                      <div className="flex gap-3">
                        <button
                          onClick={() => handleDeleteOrder(order.orderId)}
                          className="px-4 py-3 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-bold rounded-2xl border border-red-100 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Hủy đăng ký
                        </button>
                        <Link
                          to={`/checkout/${order._id}`}
                          className="px-6 py-3 bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-sm font-bold rounded-2xl shadow-md transition-colors whitespace-nowrap text-center inline-block cursor-pointer"
                        >
                          Thanh toán ngay
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination Controls (matching CourseList.jsx) */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <button
                  onClick={() => setPage(prev => Math.max(1, prev - 1))}
                  disabled={page === 1}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ←
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-10 h-10 flex items-center justify-center rounded-xl font-bold transition-all ${page === p
                        ? 'bg-[#1f3f2d] text-white shadow-md'
                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={page === totalPages}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-white border border-gray-200 text-gray-600 font-bold hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  →
                </button>
              </div>
            )}

          </main>

        </div>

      </div>
    </div>
  );
};

export default MyCourses;
