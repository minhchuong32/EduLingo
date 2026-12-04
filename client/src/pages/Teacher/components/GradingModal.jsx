import React, { useState } from 'react';
import { X, FileText, Edit } from 'lucide-react';
import { gradeAttempt } from '../../../services/api';
import { toast } from '../../../components/common/Toast';

const GradingModal = ({ submission, onClose, onSuccess }) => {
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!submission) return null;

  const handleSubmitGrade = async () => {
    if (!score || isNaN(score) || Number(score) < 0) {
      return toast.warning('Vui lòng nhập điểm hợp lệ');
    }
    try {
      setIsSubmitting(true);
      const passed = Number(score) >= 5; // Tạm giả định điểm qua môn là >= 5
      await gradeAttempt(submission.id || submission._id, {
        score: Number(score),
        passed,
        feedback
      });
      toast.success('Chấm điểm thành công!');
      
      onSuccess(submission.id || submission._id, Number(score), feedback);
    } catch (err) {
      toast.error(err.message || 'Lỗi khi lưu điểm');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 rounded-t-2xl">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Chấm bài: {submission.lessonTitle}</h3>
            <p className="text-sm text-gray-500 mt-1">Học viên: <span className="font-semibold text-gray-800">{submission.name}</span></p>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 space-y-8">
          <div>
            <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
              <FileText size={18} className="text-blue-500"/> Nội dung tự luận:
            </h4>
            <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 whitespace-pre-wrap text-sm text-gray-700 min-h-[150px]">
              {submission.answers?.[0]?.textAnswer || <span className="text-gray-400 italic">Không có nội dung bài nộp (hoặc đây không phải bài tự luận).</span>}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 p-6 rounded-xl space-y-4">
            <h4 className="font-bold text-blue-900 flex items-center gap-2">
              <Edit size={18} /> Đánh giá của giảng viên
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-1">
                <label className="block text-sm font-bold text-blue-800 mb-1">Điểm số (/10)</label>
                <input 
                  type="number"
                  className="w-full px-4 py-2 rounded-lg border border-blue-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all font-bold"
                  placeholder="VD: 8"
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  min="0"
                  max="10"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-sm font-bold text-blue-800 mb-1">Nhận xét (Tùy chọn)</label>
                <textarea 
                  className="w-full px-4 py-2 rounded-lg border border-blue-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all resize-none min-h-[80px]"
                  placeholder="Nhập nhận xét của bạn..."
                  rows={4}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </div>
            </div>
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
            onClick={handleSubmitGrade}
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors disabled:opacity-50"
          >
            {isSubmitting ? 'Đang lưu...' : 'Lưu điểm & Nhận xét'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GradingModal;
