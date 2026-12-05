import { useState, useEffect } from 'react';
import { getCourseReviews, submitCourseReview } from '../../../services/api';
import { toast } from '../../../utils/toast';
import { Star } from 'lucide-react';

const CourseReviews = ({ courseId, isEnrolled, onReviewSubmitted }) => {
  const [reviews, setReviews] = useState([]);
  const [pagination, setPagination] = useState({ currentPage: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Form states
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchReviews = async (page = 1) => {
    setLoading(true);
    try {
      const data = await getCourseReviews(courseId, page, 5);
      setReviews(data.reviews || []);
      setPagination(data.pagination || { currentPage: 1, totalPages: 1 });
    } catch (error) {
      console.error("Lỗi khi lấy đánh giá:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (courseId) {
      Promise.resolve().then(() => fetchReviews(1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      toast.warning("Vui lòng chọn số sao hợp lệ (1-5)");
      return;
    }
    
    setSubmitting(true);
    try {
      await submitCourseReview(courseId, rating, comment);
      toast.success("Đánh giá của bạn đã được gửi thành công!");
      setComment('');
      setRating(5);
      fetchReviews(1); // Reload reviews
      if (onReviewSubmitted) onReviewSubmitted();
    } catch (error) {
      toast.error(error.message || "Có lỗi xảy ra khi gửi đánh giá.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('vi-VN', { year: 'numeric', month: '2-digit', day: '2-digit' });
  };

  return (
    <div className="space-y-8">
      {/* Review Form - Only show if enrolled */}
      {isEnrolled ? (
        <div className="bg-[#F4FBF4] p-6 rounded-2xl border border-emerald-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Gửi đánh giá của bạn</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Đánh giá sao</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className={`focus:outline-none transition-transform hover:scale-110 ${rating >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                  >
                    <Star size={28} fill="currentColor" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Nhận xét chi tiết (tùy chọn)</label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Khóa học này đã giúp ích cho bạn như thế nào?"
                rows={3}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#10B981] focus:ring-2 focus:ring-[#10B981]/20 outline-none transition-all resize-none text-sm"
              ></textarea>
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#10B981] hover:bg-[#0ea5e9] text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50"
            >
              {submitting ? 'Đang gửi...' : 'Gửi Đánh Giá'}
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-gray-50 p-4 rounded-xl text-center border border-gray-100">
          <p className="text-sm text-gray-500 font-medium">Bạn cần đăng ký khóa học này để có thể gửi đánh giá.</p>
        </div>
      )}

      {/* Review List */}
      <div className="space-y-6">
        <h3 className="text-xl font-bold text-gray-800 border-b border-gray-100 pb-2">Nhận xét từ học viên</h3>
        
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="w-8 h-8 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100">
            <p className="text-gray-500 font-medium">Chưa có đánh giá nào cho khóa học này. Hãy là người đầu tiên!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map(review => (
              <div key={review._id} className="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#10B981] to-emerald-300 flex items-center justify-center text-white font-bold text-lg shadow-inner">
                      {review.userId?.username?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">{review.userId?.username || 'Học viên'}</h4>
                      <p className="text-xs text-gray-400 font-medium">{formatDate(review.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={14} fill={i < review.rating ? 'currentColor' : 'none'} className={i < review.rating ? 'text-yellow-400' : 'text-gray-200'} />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed pl-13">
                  {review.comment || <span className="italic text-gray-400">Người dùng không để lại nhận xét.</span>}
                </p>
              </div>
            ))}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                <button
                  onClick={() => fetchReviews(pagination.currentPage - 1)}
                  disabled={pagination.currentPage === 1}
                  className="px-3 py-1 rounded bg-gray-100 text-gray-600 font-semibold disabled:opacity-50 hover:bg-gray-200 transition-colors text-sm"
                >
                  Trang trước
                </button>
                <span className="px-3 py-1 text-sm font-bold text-gray-700">
                  {pagination.currentPage} / {pagination.totalPages}
                </span>
                <button
                  onClick={() => fetchReviews(pagination.currentPage + 1)}
                  disabled={pagination.currentPage === pagination.totalPages}
                  className="px-3 py-1 rounded bg-gray-100 text-gray-600 font-semibold disabled:opacity-50 hover:bg-gray-200 transition-colors text-sm"
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseReviews;
