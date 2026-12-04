import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  BookOpen, PlusCircle, Edit2, Trash2, ChevronDown, ChevronRight,
  FileText, CheckSquare, ListChecks, Search, Settings, Video, LayoutList
} from 'lucide-react';
import { getCourseById, getLessonsByCourse, createLesson, deleteLesson } from '../../services/api';
import { toast } from '../../components/common/Toast';

const TeacherCourseContent = () => {
  const { id: courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('lesson');
  const [expandedChapters, setExpandedChapters] = useState([0]);
  const [showNewLesson, setShowNewLesson] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonType, setNewLessonType] = useState('video');
  const [saving, setSaving] = useState(false);
  const [lessonFilter, setLessonFilter] = useState('');

  // Mock exercises data
  const exercises = [
    { id: 1, title: 'Greeting Protocols Quiz', module: 'Học phần: Quy tắc ứng xử Doanh nghiệp', type: 'quiz', submissions: 42, total: 48 },
    { id: 2, title: 'Client Negotiation Task', module: 'Học phần: Kỹ năng Đàm phán', type: 'task', submissions: 15, total: 48 },
    { id: 3, title: 'Annual Report Summary', module: 'Học phần: Báo cáo Tài chính', type: 'task', submissions: 0, total: 48 },
  ];

  // Group lessons into chapters (every 4 lessons = 1 chapter)
  const groupIntoChapters = (lessonsArr) => {
    if (!lessonsArr || lessonsArr.length === 0) {
      return [
        { title: 'Chương 1: Quy tắc ứng xử Doanh nghiệp', items: [] },
        { title: 'Chương 2: Kỹ năng Đàm phán', items: [] },
      ];
    }
    const chapters = [];
    const chapterSize = 4;
    for (let i = 0; i < lessonsArr.length; i += chapterSize) {
      const chapterNum = Math.floor(i / chapterSize) + 1;
      chapters.push({
        title: `Chương ${chapterNum}`,
        items: lessonsArr.slice(i, i + chapterSize),
      });
    }
    return chapters;
  };

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const [courseData, lessonsData] = await Promise.all([
          getCourseById(courseId),
          getLessonsByCourse(courseId),
        ]);
        setCourse(courseData);
        setLessons(Array.isArray(lessonsData) ? lessonsData : []);
      } catch (err) {
        console.error('Error fetching course content:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [courseId]);

  const chapters = groupIntoChapters(lessons);

  const toggleChapter = (idx) => {
    setExpandedChapters(prev =>
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  };

  const handleAddLesson = async () => {
    if (!newLessonTitle.trim()) return;
    setSaving(true);
    try {
      const created = await createLesson(courseId, {
        title: newLessonTitle,
        type: newLessonType,
        content: '',
      });
      setLessons(prev => [...prev, created]);
      setNewLessonTitle('');
      setShowNewLesson(false);
    } catch (err) {
      toast.error(err.message || 'Không thể thêm bài học');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    if (!window.confirm('Bạn có chắc muốn xóa bài học này không?')) return;
    try {
      await deleteLesson(lessonId);
      setLessons(prev => prev.filter(l => l._id !== lessonId));
    } catch (err) {
      toast.error(err.message || 'Không thể xóa bài học');
    }
  };

  const LESSON_ICON = { video: Video, flashcard: LayoutList, quiz: CheckSquare, default: FileText };

  const TypeBadge = ({ type }) => {
    const colors = {
      quiz: 'bg-blue-50 text-blue-600 border-blue-200',
      task: 'bg-orange-50 text-orange-600 border-orange-200',
      video: 'bg-green-50 text-green-700 border-green-200',
      flashcard: 'bg-purple-50 text-purple-600 border-purple-200',
    };
    const labels = { quiz: 'Bài kiểm tra', task: 'Nhiệm vụ', video: 'Video', flashcard: 'Flashcard' };
    return (
      <span className={`text-[11px] font-bold px-2 py-0.5 rounded border ${colors[type] || 'bg-gray-50 text-gray-500 border-gray-200'}`}>
        {labels[type] || type}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7f5] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin" />
          <p className="text-gray-500 font-semibold">Đang tải nội dung khóa học...</p>
        </div>
      </div>
    );
  }

  const filteredLessons = lessons.filter(l =>
    !lessonFilter || l.title.toLowerCase().includes(lessonFilter.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      {/* Page Header */}
      <div className="bg-white border-b border-gray-100 px-6 py-5">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-start gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
              <Link to="/teacher/courses" className="hover:text-[#2f6345] transition-colors font-semibold">Khóa học</Link>
              <span>/</span>
              <span className="text-gray-700 font-bold truncate max-w-[300px]">{course?.title || 'Đang tải...'}</span>
            </div>
            <h1 className="text-xl font-extrabold text-gray-900">Quản lý Nội dung & Bài tập</h1>
            <p className="text-sm text-gray-500 mt-0.5">Quản lý các học phần, bài kiểm tra tương tác và theo dõi tiến độ của học viên.</p>
          </div>
          <button className="flex items-center gap-2 px-4 py-2 border border-gray-200 text-gray-700 font-bold text-sm rounded-xl hover:bg-gray-50 transition-all">
            <Settings size={15} /> Cài đặt khóa học
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: Course Structure Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
                <h2 className="font-bold text-gray-900 text-sm">Cấu trúc chương trình</h2>
                <button className="text-gray-400 hover:text-gray-600 transition-colors">
                  <ChevronDown size={16} />
                </button>
              </div>
              <div className="p-3 space-y-1">
                {chapters.map((ch, chIdx) => (
                  <div key={chIdx} className="rounded-xl overflow-hidden">
                    <button
                      onClick={() => toggleChapter(chIdx)}
                      className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-gray-50 transition-colors text-left rounded-xl"
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-5 h-5 rounded flex items-center justify-center ${
                          expandedChapters.includes(chIdx) ? 'bg-[#1f3f2d] text-white' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {expandedChapters.includes(chIdx) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                        </div>
                        <span className="text-sm font-bold text-gray-700">{ch.title}</span>
                      </div>
                      <span className="text-xs text-gray-400">{ch.items.length} mục</span>
                    </button>

                    {expandedChapters.includes(chIdx) && ch.items.length > 0 && (
                      <div className="pl-4 pb-2 space-y-0.5">
                        {ch.items.map((item, itemIdx) => {
                          const Icon = LESSON_ICON[item.type] || LESSON_ICON.default;
                          return (
                            <div
                              key={item._id || itemIdx}
                              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg transition-colors group"
                            >
                              <Icon size={13} className="text-gray-400 shrink-0" />
                              <span className="truncate flex-1 font-medium">{item.title}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {expandedChapters.includes(chIdx) && ch.items.length === 0 && (
                      <p className="pl-10 pb-2 text-xs text-gray-400 italic">Chưa có bài học nào</p>
                    )}
                  </div>
                ))}

                <button
                  onClick={() => setShowNewLesson(true)}
                  className="w-full flex items-center justify-center gap-2 mt-2 px-3 py-2.5 text-sm font-bold text-[#2f6345] border-2 border-dashed border-green-200 hover:border-green-400 hover:bg-green-50 rounded-xl transition-all"
                >
                  <PlusCircle size={15} /> Tạo chương mới
                </button>
              </div>
            </div>

            {/* Course Stats Card */}
            <div className="bg-gradient-to-br from-[#1f3f2d] to-[#2f6345] rounded-2xl p-5 text-white">
              <h3 className="font-bold mb-3 text-sm">Mật độ nội dung khóa học</h3>
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-green-200">Tổng số bài học:</span>
                <span className="font-bold">{lessons.length}</span>
              </div>
              <div className="w-full bg-white/20 rounded-full h-2 mb-3">
                <div
                  className="h-full bg-white rounded-full"
                  style={{ width: `${Math.min((lessons.length / 24) * 100, 100)}%` }}
                />
              </div>
              <p className="text-green-200 text-xs leading-relaxed">
                {lessons.length < 10
                  ? 'Hãy thêm thêm bài học để khóa học phong phú hơn.'
                  : `Khóa học này đã hoàn thiện ${Math.round((lessons.length / 24) * 100)}% đủ dưới thương chương trình mục tiêu.`
                }
              </p>
            </div>
          </div>

          {/* Right: Content Panel */}
          <div className="lg:col-span-2 space-y-4">

            {/* Action Tabs */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'lesson', icon: Video, label: 'Thêm bài học' },
                { key: 'quiz', icon: CheckSquare, label: 'Thêm bài kiểm tra' },
                { key: 'exercise', icon: ListChecks, label: 'Thêm bài tập' },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => { setActiveTab(tab.key); setShowNewLesson(tab.key === 'lesson'); }}
                  className={`flex flex-col items-center gap-2 py-4 rounded-2xl text-sm font-bold border-2 transition-all ${
                    activeTab === tab.key
                      ? 'bg-[#1f3f2d] text-white border-[#1f3f2d] shadow-lg shadow-green-900/20'
                      : 'bg-white text-gray-600 border-gray-100 hover:border-gray-200 shadow-sm'
                  }`}
                >
                  <tab.icon size={20} />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Add Lesson Form */}
            {showNewLesson && activeTab === 'lesson' && (
              <div className="bg-white rounded-2xl shadow-sm border border-green-100 p-5">
                <h3 className="font-bold text-gray-900 mb-4">Tạo bài học mới</h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="Tên bài học..."
                    value={newLessonTitle}
                    onChange={e => setNewLessonTitle(e.target.value)}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#2f6345]/20 focus:border-[#2f6345]"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    {['video', 'flashcard', 'quiz'].map(t => (
                      <button
                        key={t}
                        onClick={() => setNewLessonType(t)}
                        className={`flex-1 py-2 text-sm font-bold rounded-xl border transition-all ${
                          newLessonType === t
                            ? 'bg-[#1f3f2d] text-white border-[#1f3f2d]'
                            : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        {t === 'video' ? '🎬 Video' : t === 'flashcard' ? '🃏 Flashcard' : '📝 Quiz'}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button
                      onClick={handleAddLesson}
                      disabled={saving || !newLessonTitle.trim()}
                      className="flex-1 py-2.5 bg-[#1f3f2d] hover:bg-[#152a1e] text-white font-bold text-sm rounded-xl disabled:opacity-50 transition-all"
                    >
                      {saving ? 'Đang lưu...' : 'Tạo bài học'}
                    </button>
                    <button
                      onClick={() => setShowNewLesson(false)}
                      className="px-4 py-2.5 border border-gray-200 text-gray-600 font-bold text-sm rounded-xl hover:bg-gray-50 transition-all"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Exercises Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
                <h2 className="font-bold text-gray-900 text-sm">Bài tập hiện có</h2>
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5">
                  <Search size={13} className="text-gray-400" />
                  <input
                    type="text"
                    placeholder="Lọc bài tập..."
                    className="text-xs bg-transparent focus:outline-none text-gray-600 placeholder-gray-400 w-28"
                    value={lessonFilter}
                    onChange={e => setLessonFilter(e.target.value)}
                  />
                </div>
              </div>

              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="text-left px-5 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Tên bài tập</th>
                    <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Loại</th>
                    <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Số lượt nộp</th>
                    <th className="text-left px-4 py-3 font-bold text-xs uppercase tracking-wide text-gray-400">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {exercises.map((ex) => (
                    <tr key={ex.id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900 text-sm">{ex.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{ex.module}</p>
                      </td>
                      <td className="px-4 py-4"><TypeBadge type={ex.type} /></td>
                      <td className="px-4 py-4">
                        <span className="text-gray-700 font-semibold">{ex.submissions} / {ex.total}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button className="p-1.5 text-gray-400 hover:text-[#2f6345] hover:bg-green-50 rounded-lg transition-all">
                            <Edit2 size={14} />
                          </button>
                          <button className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredLessons.filter(l => l.type !== 'video').map(lesson => (
                    <tr key={lesson._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900 text-sm">{lesson.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">Khóa học này</p>
                      </td>
                      <td className="px-4 py-4"><TypeBadge type={lesson.type} /></td>
                      <td className="px-4 py-4"><span className="text-gray-400 font-semibold">—</span></td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button className="p-1.5 text-gray-400 hover:text-[#2f6345] hover:bg-green-50 rounded-lg transition-all">
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteLesson(lesson._id)}
                            className="p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-5 py-3 border-t border-gray-50">
                <button className="text-sm font-bold text-[#2f6345] hover:underline transition-colors">
                  Xem tất cả {exercises.length + filteredLessons.filter(l => l.type !== 'video').length} bài tập →
                </button>
              </div>
            </div>

            {/* AI Promo Card */}
            <div className="bg-gradient-to-r from-[#1f3f2d] to-[#2f6345] rounded-2xl p-6 flex items-center gap-6 text-white overflow-hidden relative">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/5 rounded-full" />
              <div className="absolute -right-2 -bottom-6 w-20 h-20 bg-white/5 rounded-full" />
              <div className="flex-1 relative z-10">
                <h3 className="font-extrabold text-lg mb-1">Hướng dẫn giáo viên</h3>
                <h4 className="font-bold text-base mb-2">Tính năng tự động chấm điểm đã kích hoạt.</h4>
                <p className="text-green-200 text-sm leading-relaxed mb-4">
                  Kích hoạt phản hồi hỗ trợ bởi AI cho các bài luận để giảm thời gian chấm điểm len đến 60%.
                </p>
                <button className="px-4 py-2 bg-white text-[#1f3f2d] font-bold text-sm rounded-xl hover:bg-green-50 transition-all">
                  Tìm hiểu thêm
                </button>
              </div>
              <div className="hidden md:block w-28 h-20 bg-white/10 rounded-xl relative z-10 shrink-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-3xl mb-1">🤖</div>
                  <div className="text-xs font-bold text-green-200">AI Grading</div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherCourseContent;
