import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { flashcardSetService } from '../../services/flashcardSet.service';
import { toast } from '../../utils/toast';

const FlashcardList = () => {
  const [activeTab, setActiveTab] = useState('public');
  const [sets, setSets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSetData, setNewSetData] = useState({ title: '', description: '', isPublic: true });
  const [creating, setCreating] = useState(false);

  // Edit/Delete State
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSetData, setEditingSetData] = useState(null);

  const fetchSets = async () => {
    setLoading(true);
    try {
      const params = activeTab === 'private' ? { mine: true } : activeTab === 'learning' ? { learning: true } : {};
      const res = await flashcardSetService.getFlashcardSets(params);
      setSets(res.sets || []);
    } catch (error) {
      console.error('Lỗi khi lấy danh sách bộ thẻ:', error);
      setSets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchSets();
      setActiveDropdown(null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleCreateSet = async (e) => {
    e.preventDefault();
    if (!newSetData.title.trim()) return;
    setCreating(true);
    try {
      await flashcardSetService.createFlashcardSet(newSetData);
      setShowCreateModal(false);
      setNewSetData({ title: '', description: '', isPublic: true });
      fetchSets();
    } catch (error) {
      toast.error("Lỗi khi tạo bộ thẻ: " + error.message);
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateSet = async (e) => {
    e.preventDefault();
    if (!editingSetData.title.trim()) return;
    setCreating(true);
    try {
      await flashcardSetService.updateFlashcardSet(editingSetData._id, {
        title: editingSetData.title,
        description: editingSetData.description,
        isPublic: editingSetData.isPublic
      });
      setShowEditModal(false);
      setEditingSetData(null);
      fetchSets();
    } catch (error) {
      toast.error("Lỗi khi cập nhật bộ thẻ: " + error.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteSet = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa bộ thẻ này? Tất cả từ vựng bên trong sẽ bị xóa vĩnh viễn.")) return;
    try {
      await flashcardSetService.deleteFlashcardSet(id);
      fetchSets();
    } catch (error) {
      toast.error("Lỗi khi xóa bộ thẻ: " + error.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-20 md:pt-24 pb-12" onClick={() => setActiveDropdown(null)}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1f3f2d] tracking-tight">Thư viện Flashcard</h1>
            <p className="mt-1 sm:mt-2 text-sm sm:text-base text-gray-600">Khám phá và học từ vựng hiệu quả qua các bộ flashcard.</p>
          </div>
          {activeTab === 'private' && (
            <button 
              onClick={() => setShowCreateModal(true)}
              className="w-full sm:w-auto justify-center px-5 py-2.5 bg-[#1f3f2d] text-white rounded-xl font-semibold hover:bg-[#152a1e] transition-all shadow-lg shadow-green-900/20 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Tạo bộ thẻ
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6 sm:mb-8 overflow-x-auto scrollbar-none">
          <nav className="-mb-px flex space-x-5 sm:space-x-8 min-w-max">
            <button
              onClick={() => setActiveTab('public')}
              className={`whitespace-nowrap py-3 sm:py-4 px-1 border-b-2 font-bold text-sm sm:text-base transition-colors ${
                activeTab === 'public'
                  ? 'border-[#1f3f2d] text-[#1f3f2d]'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Khám phá bộ thẻ
            </button>
            {localStorage.getItem('isLoggedIn') === 'true' && (
              <>
                <button
                  onClick={() => setActiveTab('learning')}
                  className={`whitespace-nowrap py-3 sm:py-4 px-1 border-b-2 font-bold text-sm sm:text-base transition-colors ${
                    activeTab === 'learning'
                      ? 'border-[#1f3f2d] text-[#1f3f2d]'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Đang học
                </button>
                <button
                  onClick={() => setActiveTab('private')}
                  className={`whitespace-nowrap py-3 sm:py-4 px-1 border-b-2 font-bold text-sm sm:text-base transition-colors ${
                    activeTab === 'private'
                      ? 'border-[#1f3f2d] text-[#1f3f2d]'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  Bộ thẻ của tôi
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Content */}
        <div key={activeTab} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-content-switch">
          {loading ? (
            <div className="col-span-full py-16 flex flex-col items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1f3f2d]"></div>
              <p className="mt-4 text-gray-500 font-medium">Đang tải dữ liệu...</p>
            </div>
          ) : sets.length > 0 ? (
            sets.map((set) => (
              <div key={set._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
                <div className="h-40 bg-gray-200 overflow-hidden relative">
                  {set.thumbnailUrl ? (
                    <img src={set.thumbnailUrl} alt={set.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-[#1f3f2d]/10 flex items-center justify-center">
                      <svg className="w-12 h-12 text-[#1f3f2d]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  {set.isPublic ? (
                    <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-[#1f3f2d] text-xs font-bold px-2 py-1 rounded-md">
                      Công khai
                    </span>
                  ) : (
                    <span className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-amber-600 text-xs font-bold px-2 py-1 rounded-md border border-amber-200">
                      Riêng tư
                    </span>
                  )}
                </div>
                <div className="p-5 flex flex-col flex-grow relative">
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <h3 className="text-lg font-bold text-gray-900 line-clamp-1">{set.title}</h3>
                    {activeTab === 'private' && (
                      <div className="relative">
                        <button 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            setActiveDropdown(activeDropdown === set._id ? null : set._id); 
                          }}
                          className="p-1 -mr-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                          </svg>
                        </button>
                        {activeDropdown === set._id && (
                          <div className="absolute right-0 top-8 w-36 bg-white rounded-xl shadow-lg border border-gray-100 py-1 z-10 animate-fade-in-up">
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                setActiveDropdown(null); 
                                setEditingSetData(set); 
                                setShowEditModal(true); 
                              }}
                              className="w-full text-left px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                            >
                              <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                              </svg>
                              Chỉnh sửa
                            </button>
                            <button 
                              onClick={(e) => { 
                                e.stopPropagation(); 
                                setActiveDropdown(null); 
                                handleDeleteSet(set._id); 
                              }}
                              className="w-full text-left px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 flex items-center gap-2"
                            >
                              <svg className="w-4 h-4 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              Xóa bộ thẻ
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-4 line-clamp-2">{set.description || "Không có mô tả"}</p>
                  
                  <div className="mt-auto pt-4 border-t border-gray-50 flex justify-between items-center">
                    <span className="text-sm font-semibold text-[#1f3f2d] bg-green-50 px-2 py-1 rounded-md">
                      {set.totalCards || 0} thuật ngữ
                    </span>
                    <Link to={`/flashcards/${set._id}`} className="text-[#1f3f2d] hover:bg-[#1f3f2d]/5 px-3 py-1.5 rounded-full text-sm font-bold transition-colors flex items-center gap-1">
                      Chi tiết
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full py-16 flex flex-col items-center justify-center bg-white rounded-2xl border border-gray-100 shadow-sm">
              <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                <svg className="w-10 h-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {activeTab === 'public' ? 'Chưa có bộ thẻ công khai' : activeTab === 'learning' ? 'Bạn chưa học bộ thẻ nào' : 'Bạn chưa có bộ thẻ nào'}
              </h3>
              <p className="text-gray-500 mb-6">
                {activeTab === 'public' ? 'Vui lòng quay lại sau.' : activeTab === 'learning' ? 'Hãy khám phá và bắt đầu học một bộ thẻ mới.' : 'Hãy tạo bộ thẻ đầu tiên của bạn để bắt đầu ôn tập.'}
              </p>
              {activeTab === 'private' && (
                <button 
                  onClick={() => setShowCreateModal(true)}
                  className="px-6 py-2.5 bg-[#1f3f2d] text-white rounded-xl font-semibold hover:bg-[#152a1e] transition-all shadow-lg shadow-green-900/20"
                >
                  Tạo bộ thẻ mới
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal Tạo Bộ Thẻ */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden transform transition-all">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-xl font-bold text-gray-900">Tạo bộ thẻ mới</h3>
              <button 
                onClick={() => setShowCreateModal(false)} 
                className="text-gray-400 hover:text-gray-600 transition-colors bg-white hover:bg-gray-100 p-1 rounded-full"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreateSet} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Tên bộ thẻ <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={newSetData.title}
                    onChange={(e) => setNewSetData({ ...newSetData, title: e.target.value })}
                    required
                    placeholder="VD: Tiếng Anh giao tiếp cơ bản"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#1f3f2d] focus:border-[#1f3f2d] transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Mô tả (không bắt buộc)</label>
                  <textarea
                    value={newSetData.description}
                    onChange={(e) => setNewSetData({ ...newSetData, description: e.target.value })}
                    rows={3}
                    placeholder="Mô tả ngắn gọn về bộ thẻ này..."
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#1f3f2d] focus:border-[#1f3f2d] transition-all outline-none resize-none"
                  ></textarea>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isPublicCreate"
                    checked={newSetData.isPublic}
                    onChange={(e) => setNewSetData({ ...newSetData, isPublic: e.target.checked })}
                    className="w-5 h-5 rounded text-[#1f3f2d] focus:ring-[#1f3f2d] border-gray-300"
                  />
                  <label htmlFor="isPublicCreate" className="text-sm font-medium text-gray-700 cursor-pointer">
                    Cho phép mọi người khám phá bộ thẻ này
                  </label>
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-white bg-[#1f3f2d] hover:bg-[#152a1e] transition-colors shadow-lg shadow-green-900/20 disabled:opacity-70 flex justify-center items-center"
                >
                  {creating ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : 'Tạo mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chỉnh Sửa Bộ Thẻ */}
      {showEditModal && editingSetData && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden transform transition-all">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h3 className="text-xl font-bold text-gray-900">Chỉnh sửa bộ thẻ</h3>
              <button 
                onClick={() => setShowEditModal(false)} 
                className="text-gray-400 hover:text-gray-600 transition-colors bg-white hover:bg-gray-100 p-1 rounded-full"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleUpdateSet} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Tên bộ thẻ <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={editingSetData.title}
                    onChange={(e) => setEditingSetData({ ...editingSetData, title: e.target.value })}
                    required
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#1f3f2d] focus:border-[#1f3f2d] transition-all outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Mô tả (không bắt buộc)</label>
                  <textarea
                    value={editingSetData.description || ''}
                    onChange={(e) => setEditingSetData({ ...editingSetData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#1f3f2d] focus:border-[#1f3f2d] transition-all outline-none resize-none"
                  ></textarea>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="checkbox"
                    id="isPublicEdit"
                    checked={editingSetData.isPublic}
                    onChange={(e) => setEditingSetData({ ...editingSetData, isPublic: e.target.checked })}
                    className="w-5 h-5 rounded text-[#1f3f2d] focus:ring-[#1f3f2d] border-gray-300"
                  />
                  <label htmlFor="isPublicEdit" className="text-sm font-medium text-gray-700 cursor-pointer">
                    Cho phép mọi người khám phá bộ thẻ này
                  </label>
                </div>
              </div>
              <div className="mt-8 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-white bg-[#1f3f2d] hover:bg-[#152a1e] transition-colors shadow-lg shadow-green-900/20 disabled:opacity-70 flex justify-center items-center"
                >
                  {creating ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FlashcardList;
