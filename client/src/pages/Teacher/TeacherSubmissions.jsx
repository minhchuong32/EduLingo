import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Clock, CheckCircle, FileText, ArrowLeft, Filter } from 'lucide-react';
import { getTeacherPendingSubmissions } from '../../services/api';
import GradingModal from './components/GradingModal';

const TeacherSubmissions = () => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchSubmissions = async () => {
      try {
        setLoading(true);
        const res = await getTeacherPendingSubmissions();
        setSubmissions(res.submissions || []);
      } catch (err) {
        console.error('Lỗi khi tải danh sách bài nộp:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubmissions();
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

  const filteredSubmissions = submissions.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.courseTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.lessonTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleOpenGradeModal = (submission) => {
    setSelectedSubmission(submission);
  };

  const handleGradeSuccess = (id) => {
    setSubmissions(prev => prev.filter(s => s.id !== id));
    setSelectedSubmission(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f7f5] pb-20">
      <div className="bg-gradient-to-r from-[#e8f5ec] to-[#d1ead9] border-b border-green-100 px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 text-[#1a2e21] mb-2 cursor-pointer hover:underline w-fit" onClick={() => navigate('/teacher/dashboard')}>
            <ArrowLeft size={20} />
            <span className="font-bold">Quay lại Dashboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1a2e21] mt-3 sm:mt-4">
            Bài tập chờ chấm
          </h1>
          <p className="text-sm text-green-700 mt-2 font-semibold">
            Có <span className="font-bold text-red-600">{submissions.length}</span> bài tập đang chờ bạn đánh giá.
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
                placeholder="Tìm theo tên học viên, khóa học, tên bài tập..." 
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-green-400 focus:ring-2 focus:ring-green-100 transition-all font-semibold"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <button className="px-5 py-3 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 flex items-center gap-2 hover:bg-gray-50 transition-colors">
              <Filter size={16} /> Bộ lọc
            </button>
          </div>

          <div className="overflow-x-auto">
            {loading ? (
              <div className="p-12 text-center text-gray-400 font-bold flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
                Đang tải dữ liệu...
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="p-16 text-center text-gray-400 font-bold flex flex-col items-center justify-center gap-4">
                <CheckCircle size={48} className="text-green-300" />
                <p className="text-lg text-gray-500">Tuyệt vời! Không có bài tập nào chờ chấm.</p>
              </div>
            ) : (
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left border-b border-gray-100">
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-gray-500">Học viên</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-gray-500">Bài tập</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-gray-500">Khóa học</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-gray-500">Thời gian nộp</th>
                    <th className="px-6 py-4 font-bold text-xs uppercase tracking-wider text-gray-500 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredSubmissions.map((s, index) => (
                    <tr key={s.id || index} className="hover:bg-green-50/30 transition-colors group">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <img src={s.avatar} alt={s.name} className="w-10 h-10 rounded-full object-cover shadow-sm border border-gray-100 bg-white" />
                          <div>
                            <p className="font-bold text-gray-900 group-hover:text-[#2f6345] transition-colors">{s.name}</p>
                            <p className="text-xs text-gray-500 font-semibold mt-0.5">{s.email || 'Không có email'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2.5">
                          <div className="p-2 bg-orange-50 text-orange-600 rounded-lg shrink-0 group-hover:bg-orange-100 transition-colors">
                            <FileText size={16} />
                          </div>
                          <span className="font-bold text-gray-800 line-clamp-2 max-w-[250px] leading-tight">{s.lessonTitle}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="inline-flex px-3 py-1.5 bg-gray-100 text-gray-700 text-xs font-bold rounded-lg truncate max-w-[200px] border border-gray-200">
                          {s.courseTitle}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-1">
                          <span className="font-bold text-gray-800 flex items-center gap-1.5"><Clock size={14} className="text-gray-400"/> {formatTimeAgo(s.time)}</span>
                          <span className="text-[11px] text-gray-400 font-semibold uppercase tracking-wide">{new Date(s.time).toLocaleDateString('vi-VN')}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button 
                          className="px-5 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-xs font-bold rounded-xl shadow-md hover:shadow-lg transition-all whitespace-nowrap active:scale-95"
                          onClick={() => handleOpenGradeModal(s)}
                        >
                          Chấm điểm
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Grading Modal */}
      {selectedSubmission && (
        <GradingModal 
          submission={selectedSubmission} 
          onClose={() => setSelectedSubmission(null)} 
          onSuccess={handleGradeSuccess} 
        />
      )}
    </div>
  );
};

export default TeacherSubmissions;
