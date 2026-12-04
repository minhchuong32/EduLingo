import React, { useState } from 'react';
import { X, MessageSquare, Send } from 'lucide-react';
import { replyToReview } from '../../../services/api';
import { toast } from '../../../components/common/Toast';

const ReplyReviewModal = ({ review, onClose, onSuccess }) => {
  const [replyText, setReplyText] = useState(review?.teacherReply || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!review) return null;

  const handleSubmitReply = async () => {
    if (!replyText.trim()) {
      return toast.warning('Vui lòng nhập nội dung trả lời');
    }
    try {
      setIsSubmitting(true);
      await replyToReview(review.id || review._id, replyText);
      toast.success('Trả lời đánh giá thành công!');
      onSuccess(review.id || review._id, replyText);
    } catch (err) {
      toast.error(err.message || 'Lỗi khi gửi câu trả lời');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare size={18} className="text-[#2f6345]" />
              Trả lời đánh giá
            </h3>
            <p className="text-sm text-gray-500 mt-1">Khóa học: <span className="font-semibold text-gray-800">{review.courseTitle}</span></p>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="bg-gray-50 rounded-xl p-5 border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <img src={review.avatar} alt={review.name} className="w-10 h-10 rounded-full object-cover border border-gray-200" />
              <div>
                <p className="font-bold text-gray-900">{review.name}</p>
                <div className="flex text-yellow-400 text-xs mt-0.5">
                  {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                </div>
              </div>
            </div>
            <p className="text-sm text-gray-700 italic">"{review.comment}"</p>
          </div>

          <div className="bg-green-50 border border-green-100 p-5 rounded-xl space-y-3">
            <label className="block text-sm font-bold text-green-900">Câu trả lời của giảng viên</label>
            <textarea 
              className="w-full px-4 py-3 rounded-xl border border-green-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all resize-none min-h-[120px] text-sm"
              placeholder="Nhập nội dung trả lời học viên..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
          </div>
        </div>

        <div className="p-5 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50/50 rounded-b-2xl">
          <button 
            onClick={onClose}
            className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
            disabled={isSubmitting}
          >
            Hủy bỏ
          </button>
          <button 
            onClick={handleSubmitReply}
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold rounded-xl transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            <Send size={16} />
            {isSubmitting ? 'Đang gửi...' : 'Gửi câu trả lời'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReplyReviewModal;
