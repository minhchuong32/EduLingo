import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowLeft, Filter, MessageSquare } from 'lucide-react';
import { getTeacherReviewsList } from '../../services/api';
import ReplyReviewModal from './components/ReplyReviewModal';

const TeacherReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReview, setSelectedReview] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const res = await getTeacherReviewsList();
        setReviews(res.reviews || []);
      } catch (err) {
        console.error('Lỗi khi tải danh sách đánh giá:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, []);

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

  const filteredReviews = reviews.filter(r => 
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    r.courseTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.comment.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f5f7f5] pb-20">
      <div className="bg-gradient-to-r from-[#e8f5ec] to-[#d1ead9] border-b border-green-100 px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 text-[#1a2e21] mb-2 cursor-pointer hover:underline w-fit" onClick={() => navigate('/teacher/dashboard')}>
            <ArrowLeft size={20} />
            <span className="font-bold">Quay lại Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a2e21] mt-3 sm:mt-4">
            Đánh giá của học viên
          </h1>
          <p className="text-sm text-green-700 mt-2 font-semibold">
            Tất cả phản hồi từ học viên dành cho các khóa học của bạn.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          
          <div className="p-4 sm:p-6 border-b border-gray-100 flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 justify-between items-stretch sm:items-center bg-gray-50/50">
            <div className="relative flex-1 min-w-0 sm:min-w-[240px]">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm theo tên học viên, khóa học, nội dung..." 
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-all font-semibold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="px-5 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 flex items-center gap-2 hover:bg-gray-50 transition-colors">
              <Filter size={16} /> Bộ lọc
            </button>
          </div>

          <div className="p-4 sm:p-6">
            {loading ? (
              <div className="p-12 text-center text-gray-400 font-bold flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
                Đang tải dữ liệu...
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="p-16 text-center text-gray-400 font-bold flex flex-col items-center justify-center gap-4">
                <MessageSquare size={48} className="text-gray-300" />
                <p className="text-lg text-gray-500">Chưa có đánh giá nào.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredReviews.map((r, index) => (
                  <div key={r.id || index} className="p-5 border border-gray-100 rounded-2xl hover:shadow-md transition-shadow bg-white flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <img src={r.avatar} alt={r.name} className="w-12 h-12 rounded-full object-cover border border-gray-100 bg-white" />
                        <div>
                          <p className="font-bold text-gray-900">{r.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <div className="flex text-yellow-400 text-sm">
                              {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                            </div>
                            <span className="text-xs text-gray-400">• {formatTimeAgo(r.time)}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mb-4">
                      <span className="inline-block px-2.5 py-1 bg-gray-100 text-gray-600 text-xs font-bold rounded-md mb-2">
                        Khóa: {r.courseTitle}
                      </span>
                      <p className="text-sm text-gray-700 italic">"{r.comment}"</p>
                    </div>

                    <div className="mt-auto pt-4 border-t border-gray-50 flex flex-col items-start gap-3">
                      {r.teacherReply ? (
                        <div className="bg-green-50 p-3 rounded-xl border border-green-100 w-full">
                          <p className="text-xs font-bold text-green-800 mb-1">Phản hồi của bạn:</p>
                          <p className="text-sm text-green-700 italic">"{r.teacherReply}"</p>
                        </div>
                      ) : (
                        <button 
                          className="text-sm font-bold text-[#2f6345] hover:underline flex items-center gap-1.5"
                          onClick={() => setSelectedReview(r)}
                        >
                          <MessageSquare size={16} /> Trả lời đánh giá này
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedReview && (
        <ReplyReviewModal
          review={selectedReview}
          onClose={() => setSelectedReview(null)}
          onSuccess={(id, replyText) => {
            setReviews(prev => prev.map(r => r.id === id ? { ...r, teacherReply: replyText } : r));
            setSelectedReview(null);
          }}
        />
      )}
    </div>
  );
};

export default TeacherReviews;
