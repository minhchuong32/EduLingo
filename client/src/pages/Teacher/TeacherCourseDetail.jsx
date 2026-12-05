import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  Star, Users, Settings, Plus, Edit2, ChevronDown, ChevronRight,
  Video, FileText, CheckCircle, Trash2, Image as ImageIcon
} from 'lucide-react';
import AddLessonForm from './components/AddLessonForm';
import AddAssignmentForm from './components/AddAssignmentForm';
import AddQuizForm from './components/AddQuizForm';
import LessonAttempts from './components/LessonAttempts';
import { getCourseById, getLessonsByCourse, createLesson, deleteLesson, updateCourse, getCourseStudents, uploadImageAPI } from '../../services/api';
import { toast } from '../../utils/toast';

const TeacherCourseDetail = () => {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('lessons');
  const [editingLesson, setEditingLesson] = useState(null);
  const [selectedLessonForAttempts, setSelectedLessonForAttempts] = useState(null);
  const [expandedSections, setExpandedSections] = useState([]);
  const [view, setView] = useState('list');
  const [course, setCourse] = useState(null);
  const [sections, setSections] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalState, setModalState] = useState({ isOpen: false, value: '' });
  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, id: null });

  // Settings State
  const [settingsForm, setSettingsForm] = useState({
    title: '',
    description: '',
    category: '',
    level: '',
    thumbnailUrl: '',
    tags: []
  });
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [newTag, setNewTag] = useState('');

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploadingThumbnail(true);
    try {
      const res = await uploadImageAPI(file);
      setSettingsForm(prev => ({ ...prev, thumbnailUrl: res.url }));
      toast.success("Tải lên thumbnail thành công!");
    } catch (err) {
      toast.error(err.message || "Tải lên thumbnail thất bại!");
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const courseData = await getCourseById(id);
      setCourse(courseData);
      setSettingsForm({
        title: courseData.title || '',
        description: courseData.description || '',
        category: courseData.category || '',
        level: courseData.level || '',
        thumbnailUrl: courseData.thumbnailUrl || '',
        tags: courseData.tags || []
      });

      const lessonsRes = await getLessonsByCourse(id);
      const rawLessons = Array.isArray(lessonsRes) ? lessonsRes : (lessonsRes.data || []);
      
      // Parse flat lessons into sections based on `[SECTION]` prefix
      const parsedSections = [];
      const parsedExercises = [];
      const parsedQuizzes = [];
      let currentSection = null;
      
      rawLessons.forEach((lesson) => {
        if (lesson.type === 'quiz') {
          let desc = {};
          try { desc = JSON.parse(lesson.description || '{}'); } catch { /* ignore parse error */ }
          
          if (desc.isExercise !== false && desc.subType) {
            parsedExercises.push(lesson);
          } else {
            parsedQuizzes.push(lesson);
          }
        }
        
        if (lesson.title.startsWith('[SECTION] ')) {
          if (currentSection) parsedSections.push(currentSection);
          currentSection = {
            id: lesson._id,
            title: lesson.title.replace('[SECTION] ', ''),
            lessons: []
          };
        } else {
          if (!currentSection) {
            currentSection = { id: 'default', title: 'Chương 1', lessons: [] };
          }
          currentSection.lessons.push({
            ...lesson,
            id: lesson._id,
            title: lesson.title,
            type: lesson.type,
            duration: lesson.duration || '0:00'
          });
        }
      });
      if (currentSection) parsedSections.push(currentSection);
      
      setSections(parsedSections);
      setExercises(parsedExercises);
      setQuizzes(parsedQuizzes);
      setExpandedSections([
        ...parsedSections.map(s => s.id),
        ...parsedSections.map(s => `ex-${s.id}`),
        ...parsedSections.map(s => `qz-${s.id}`)
      ]);

      const studentsRes = await getCourseStudents(id);
      setStudents(studentsRes.students || []);
    } catch (error) {
      console.error('Error fetching course data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    setDeleteConfirm({ isOpen: true, id: lessonId });
  };

  const confirmDelete = async () => {
    if (!deleteConfirm.id) return;
    try {
      setLoading(true);
      setDeleteConfirm({ isOpen: false, id: null });
      await deleteLesson(deleteConfirm.id);
      toast.success('Xóa mục thành công!');
      await fetchData();
    } catch (err) {
      toast.error(err.message || 'Lỗi khi xóa');
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      setIsSavingSettings(true);
      await updateCourse(id, settingsForm);
      toast.success('Cập nhật khóa học thành công!');
      fetchData();
    } catch (err) {
      toast.error(err.message || 'Lỗi khi cập nhật khóa học');
    } finally {
      setIsSavingSettings(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, view]); // Reload when view changes to list

  const toggleSection = (sectionId) => {
    setExpandedSections(prev => 
      prev.includes(sectionId) ? prev.filter(sId => sId !== sectionId) : [...prev, sectionId]
    );
  };

  const handleAddSection = async () => {
    if (!modalState.value.trim()) return;
    try {
      setLoading(true);
      await createLesson(id, {
        title: `[SECTION] ${modalState.value}`,
        type: 'reading' // Used as a marker for sections
      });
      setModalState({ isOpen: false, value: '' });
      fetchData();
    } catch (err) {
      toast.error(err.message || 'Lỗi khi thêm chương mới');
      setLoading(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-[#f5f7f5] flex items-center justify-center text-gray-500 font-semibold">Đang tải dữ liệu khóa học...</div>;
  if (!course) return <div className="min-h-screen bg-[#f5f7f5] flex items-center justify-center text-red-500 font-semibold">Không tìm thấy khóa học</div>;
  return (
    <div className="min-h-screen bg-[#f5f7f5]">
      {/* Add Section Modal */}
      {modalState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-[400px] max-w-[90%]">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Thêm chương mới</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tiêu đề chương</label>
                <input 
                  type="text" autoFocus
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none"
                  placeholder="Nhập tiêu đề tại đây..."
                  value={modalState.value}
                  onChange={(e) => setModalState({...modalState, value: e.target.value})}
                  onKeyDown={(e) => { if(e.key === 'Enter') handleAddSection(); }}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => setModalState({isOpen: false, value: ''})} className="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors">Hủy</button>
                <button onClick={handleAddSection} className="px-5 py-2 text-sm font-bold text-white bg-[#1f3f2d] hover:bg-[#152a1e] rounded-xl transition-colors shadow-sm">Thêm mới</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-[400px] max-w-[90%] text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-500 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={24} />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Xác nhận xóa</h3>
            <p className="text-sm text-gray-500 mb-6">
              Bạn có chắc chắn muốn xóa mục này không? Hành động này không thể hoàn tác.
            </p>
            <div className="flex justify-center gap-3">
              <button 
                onClick={() => setDeleteConfirm({ isOpen: false, id: null })} 
                className="px-5 py-2.5 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={confirmDelete} 
                className="px-5 py-2.5 text-sm font-bold text-white bg-red-500 hover:bg-red-600 rounded-xl transition-colors shadow-sm"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-[#e8f5ec] to-[#d1ead9] px-6 py-8 border-b border-green-100">
        <div className="max-w-7xl mx-auto">
          <div className="text-sm text-green-700 mb-2 font-semibold">
            <Link to="/teacher/courses" className="hover:underline">Khóa học của tôi</Link> <span>›</span> {course.title}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-[#1a2e21] mb-3">Chi tiết khóa học - {course.title}</h1>
              <div className="flex items-center gap-4 text-sm font-semibold">
                <span className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg text-yellow-600 shadow-sm border border-yellow-100">
                  <Star size={14} fill="currentColor" /> {course.averageRating || 0} <span className="text-gray-400 font-normal">({course.totalRatings || 0} đánh giá)</span>
                </span>
                <span className="flex items-center gap-1 text-gray-600">
                  <Users size={16} /> {students?.length || course.totalEnrollments || 0} Học viên
                </span>
                <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide shadow-sm ${
                  course.status === 'published' ? 'bg-[#10B981] text-white shadow-green-500/20' : 
                  course.status === 'pending' ? 'bg-orange-500 text-white shadow-orange-500/20' : 
                  'bg-gray-400 text-white shadow-gray-500/20'
                }`}>
                  {course.status === 'published' ? 'Đang bán' : course.status === 'pending' ? 'Chờ duyệt' : 'Bản nháp'}
                </span>
              </div>
            </div>
            <button onClick={() => setActiveTab('settings')} className="flex items-center gap-2 px-5 py-2.5 bg-[#1f3f2d] text-white font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-md">
              <Settings size={16} /> Cài đặt khóa học
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Tabs */}
        <div className="flex items-center gap-6 border-b border-gray-200 mb-6">
          {[
            { id: 'lessons', label: 'Bài giảng' },
            { id: 'exercises', label: 'Bài tập' },
            { id: 'quizzes', label: 'Bài kiểm tra' },
            { id: 'users', label: 'Học viên' },
            { id: 'stats', label: 'Thống kê' },
            { id: 'settings', label: 'Cài đặt' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                if (view !== 'list') setView('list');
              }}
              className={`pb-3 text-sm font-bold transition-all relative ${
                activeTab === tab.id ? 'text-[#1f3f2d]' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#1f3f2d] rounded-t-full"></div>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {view === 'add_lesson' && <AddLessonForm courseId={id} sections={sections} initialData={editingLesson} onCancel={() => { setView('list'); setEditingLesson(null); }} onSave={() => { setView('list'); setEditingLesson(null); fetchData(); }} />}
        {view === 'add_assignment' && <AddAssignmentForm courseId={id} sections={sections} initialData={editingLesson} onCancel={() => { setView('list'); setEditingLesson(null); }} onSave={(tabStr) => { setView('list'); setEditingLesson(null); if(tabStr) setActiveTab(tabStr); fetchData(); }} />}
        {view === 'add_quiz' && <AddQuizForm courseId={id} sections={sections} initialData={editingLesson} onCancel={() => { setView('list'); setEditingLesson(null); }} onSave={() => { setView('list'); setEditingLesson(null); setActiveTab('quizzes'); fetchData(); }} />}
        
        {view === 'lesson_attempts' && selectedLessonForAttempts && (
          <LessonAttempts 
            courseId={id} 
            lesson={selectedLessonForAttempts} 
            onBack={() => { setView('list'); setSelectedLessonForAttempts(null); }} 
          />
        )}

        {view === 'list' && activeTab === 'lessons' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-gray-900">Cấu trúc nội dung</h2>
              <button onClick={() => setModalState({ isOpen: true, value: '' })} className="flex items-center gap-1.5 px-4 py-2 bg-[#1f3f2d] text-white text-sm font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-sm">
                <Plus size={16} /> Thêm chương mới
              </button>
            </div>

            <div className="space-y-4">
              {sections.map(section => (
                <div key={section.id} className="border border-gray-200 rounded-xl overflow-hidden transition-all hover:border-gray-300">
                  <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="cursor-grab text-gray-400 hover:text-gray-600">⋮⋮</div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-sm">{section.title}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">{section.lessons.filter(l => l.type !== 'quiz').length} bài học</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-1.5 text-gray-400 hover:text-[#1f3f2d] rounded transition-colors"><Edit2 size={16}/></button>
                      <button 
                        onClick={() => toggleSection(section.id)}
                        className="p-1.5 text-gray-400 hover:text-[#1f3f2d] rounded transition-colors"
                      >
                        {expandedSections.includes(section.id) ? <ChevronDown size={18}/> : <ChevronRight size={18}/>}
                      </button>
                    </div>
                  </div>
                  
                  {expandedSections.includes(section.id) && (
                    <div className="divide-y divide-gray-50">
                      {section.lessons.filter(l => l.type !== 'quiz').map(lesson => (
                        <div key={lesson.id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors group">
                          <div className="flex items-start gap-3">
                            <div className={`mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              lesson.type === 'video' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'
                            }`}>
                              {lesson.type === 'video' ? <Video size={16} /> : <FileText size={16} />}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900 text-sm leading-tight">{lesson.title}</p>
                              <p className="text-xs text-gray-500 mt-0.5">
                                {lesson.type === 'video' ? 'Video' : 'PDF'} • {lesson.duration}
                              </p>
                            </div>
                          </div>
                          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                            <button 
                              onClick={() => {
                                setEditingLesson(lesson);
                                setView('add_lesson');
                              }}
                              className="p-1.5 text-gray-400 hover:text-[#1f3f2d] rounded"
                            >
                              <Edit2 size={14}/>
                            </button>
                            <button 
                              onClick={() => handleDeleteLesson(lesson._id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 rounded"
                            >
                              <Trash2 size={14}/>
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="p-3 bg-white">
                        <button onClick={() => setView('add_lesson')} className="flex items-center gap-2 text-sm font-bold text-[#10B981] hover:text-[#059669] transition-colors ml-12">
                          <Plus size={14}/> Thêm bài giảng mới
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'list' && activeTab === 'exercises' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-gray-900">Quản lý bài tập</h2>
              <button onClick={() => setView('add_assignment')} className="flex items-center gap-1.5 px-4 py-2 bg-[#1f3f2d] text-white text-sm font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-sm">
                <Plus size={16} /> Thêm bài tập
              </button>
            </div>
            {exercises.length === 0 ? (
              <div className="text-center py-12 text-gray-500">Chưa có bài tập nào. Hãy bắt đầu tạo bài tập cho học viên.</div>
            ) : (
              <div className="space-y-4">
                {sections.map(section => {
                  const sectionExercises = section.lessons.filter(l => exercises.some(ex => ex._id === l._id));
                  if (sectionExercises.length === 0) return null;

                  return (
                    <div key={`ex-sec-${section.id}`} className="border border-gray-200 rounded-xl overflow-hidden transition-all hover:border-gray-300">
                      <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div>
                            <h3 className="font-bold text-gray-900 text-sm">{section.title}</h3>
                            <p className="text-xs text-gray-500 mt-0.5">{sectionExercises.length} bài tập</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => toggleSection(`ex-${section.id}`)}
                          className="p-1.5 text-gray-400 hover:text-[#1f3f2d] rounded transition-colors"
                        >
                          {expandedSections.includes(`ex-${section.id}`) ? <ChevronDown size={18}/> : <ChevronRight size={18}/>}
                        </button>
                      </div>
                      
                      {expandedSections.includes(`ex-${section.id}`) && (
                        <div className="divide-y divide-gray-50">
                          {sectionExercises.map((ex) => (
                            <div key={ex._id} className="flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center">
                                  <FileText size={20} />
                                </div>
                                <div>
                                  <h3 className="font-bold text-gray-900 text-sm">{ex.title}</h3>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    {(() => {
                                      let desc = {};
                                      try { desc = JSON.parse(ex.description || '{}'); } catch { /* ignore parse error */ }
                                      return desc.subType === 'quiz' ? 'Bài tập trắc nghiệm' : 'Bài tập tự luận';
                                    })()}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <button 
                                  onClick={() => {
                                    setSelectedLessonForAttempts(ex);
                                    setView('lesson_attempts');
                                  }}
                                  className="text-blue-500 font-bold text-sm hover:underline"
                                >
                                  Xem bài nộp
                                </button>
                                <button 
                                  onClick={() => {
                                    setEditingLesson(ex);
                                    setView('add_assignment');
                                  }}
                                  className="text-[#10B981] font-bold text-sm hover:underline"
                                >
                                  Chỉnh sửa
                                </button>
                                <button 
                                  onClick={() => handleDeleteLesson(ex._id)}
                                  className="text-red-500 font-bold text-sm hover:underline"
                                >
                                  Xóa
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        
        {view === 'list' && activeTab === 'quizzes' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-gray-900">Quản lý bài kiểm tra</h2>
              <button onClick={() => setView('add_quiz')} className="flex items-center gap-1.5 px-4 py-2 bg-[#1f3f2d] text-white text-sm font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-sm">
                <Plus size={16} /> Thêm bài kiểm tra
              </button>
            </div>
            {quizzes.length === 0 ? (
              <div className="text-center py-12 text-gray-500">Chưa có bài kiểm tra nào. Xây dựng đề thi thử ngay.</div>
            ) : (
              <div className="space-y-4">
                {sections.map(section => {
                  const sectionQuizzes = section.lessons.filter(l => quizzes.some(q => q._id === l._id));
                  if (sectionQuizzes.length === 0) return null;

                  return (
                    <div key={`qz-sec-${section.id}`} className="border border-gray-200 rounded-xl overflow-hidden transition-all hover:border-gray-300">
                      <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div>
                            <h3 className="font-bold text-gray-900 text-sm">{section.title}</h3>
                            <p className="text-xs text-gray-500 mt-0.5">{sectionQuizzes.length} bài kiểm tra</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => toggleSection(`qz-${section.id}`)}
                          className="p-1.5 text-gray-400 hover:text-[#1f3f2d] rounded transition-colors"
                        >
                          {expandedSections.includes(`qz-${section.id}`) ? <ChevronDown size={18}/> : <ChevronRight size={18}/>}
                        </button>
                      </div>
                      
                      {expandedSections.includes(`qz-${section.id}`) && (
                        <div className="divide-y divide-gray-50">
                          {sectionQuizzes.map((quiz) => (
                            <div key={quiz._id} className="flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center">
                                  <CheckCircle size={20} />
                                </div>
                                <div>
                                  <h3 className="font-bold text-gray-900 text-sm">{quiz.title}</h3>
                                  <p className="text-xs text-gray-500 mt-0.5">Trắc nghiệm</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <button 
                                  onClick={() => {
                                    setSelectedLessonForAttempts(quiz);
                                    setView('lesson_attempts');
                                  }}
                                  className="text-blue-500 font-bold text-sm hover:underline"
                                >
                                  Xem bài nộp
                                </button>
                                <button 
                                  onClick={() => {
                                    setEditingLesson(quiz);
                                    setView('add_quiz');
                                  }}
                                  className="text-[#10B981] font-bold text-sm hover:underline"
                                >
                                  Chỉnh sửa
                                </button>
                                <button 
                                  onClick={() => handleDeleteLesson(quiz._id)}
                                  className="text-red-500 font-bold text-sm hover:underline"
                                >
                                  Xóa
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {view === 'list' && activeTab === 'users' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-base font-bold text-gray-900">Danh sách học viên</h2>
              <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-bold">
                {students.length} học viên
              </span>
            </div>
            
            {students.length === 0 ? (
              <div className="text-center py-12 text-gray-500">Chưa có học viên nào đăng ký khóa học này.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 uppercase tracking-wider text-xs">
                      <th className="text-left px-4 py-3 font-bold rounded-l-xl">Học viên</th>
                      <th className="text-left px-4 py-3 font-bold">Email</th>
                      <th className="text-left px-4 py-3 font-bold">Ngày đăng ký</th>
                      <th className="text-left px-4 py-3 font-bold">Tiến độ</th>
                      <th className="text-left px-4 py-3 font-bold rounded-r-xl">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {students.map(student => (
                      <tr key={student._id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-gray-100 border border-gray-200 shrink-0">
                              {student.avatarUrl ? (
                                <img src={student.avatarUrl} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50">
                                  <Users size={14} />
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="font-bold text-gray-900">{student.fullName || student.username}</p>
                              <p className="text-xs text-gray-500">@{student.username}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-gray-600">{student.email}</td>
                        <td className="px-4 py-4 text-gray-600">
                          {student.enrolledAt ? new Date(student.enrolledAt).toLocaleDateString('vi-VN') : '—'}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-green-500 rounded-full"
                                style={{ width: `${student.progressPercent || 0}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-gray-700">{student.progressPercent || 0}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            student.status === 'active' ? 'bg-green-100 text-green-800' : 
                            student.status === 'expired' ? 'bg-orange-100 text-orange-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {student.status === 'active' ? 'Đang học' : 
                             student.status === 'expired' ? 'Hết hạn' : 'Đã hủy'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
        
        {view === 'list' && activeTab === 'stats' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">
            Tính năng thống kê chi tiết khóa học đang được phát triển.
          </div>
        )}

        {view === 'list' && activeTab === 'settings' && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 max-w-3xl">
            <h2 className="text-base font-bold text-gray-900 mb-6">Cài đặt khóa học</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên khóa học</label>
                <input 
                  type="text" 
                  value={settingsForm.title}
                  onChange={(e) => setSettingsForm({...settingsForm, title: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Mô tả khóa học</label>
                <textarea 
                  rows={4}
                  value={settingsForm.description}
                  onChange={(e) => setSettingsForm({...settingsForm, description: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Hình ảnh thu nhỏ (Thumbnail)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  id="settings-thumbnail-upload"
                  onChange={handleThumbnailUpload}
                  disabled={isUploadingThumbnail}
                />
                <div className="flex gap-4 items-center">
                  <div className="w-36 h-20 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0">
                    {settingsForm.thumbnailUrl ? (
                      <img src={settingsForm.thumbnailUrl} className="w-full h-full object-cover" alt="Thumbnail Preview" />
                    ) : (
                      <ImageIcon className="text-gray-300 w-8 h-8" />
                    )}
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="settings-thumbnail-upload" className={`px-4 py-2 text-xs font-bold text-[#1f3f2d] bg-green-50 border border-green-100 hover:bg-green-100 rounded-xl cursor-pointer transition-colors shadow-sm inline-block ${isUploadingThumbnail ? 'opacity-50 pointer-events-none' : ''}`}>
                      {isUploadingThumbnail ? 'Đang tải lên...' : 'Tải lên hình ảnh mới'}
                    </label>
                    <p className="text-[10px] text-gray-500">Khuyên dùng tỷ lệ 16:9, dung lượng dưới 5MB</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Danh mục (Chọn hoặc Tự nhập)</label>
                  <input 
                    type="text" 
                    list="detail-category-options"
                    value={settingsForm.category}
                    onChange={(e) => setSettingsForm({...settingsForm, category: e.target.value})}
                    placeholder="Chọn hoặc tự nhập danh mục..."
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none"
                  />
                  <datalist id="detail-category-options">
                    <option value="IELTS" />
                    <option value="TOEIC" />
                    <option value="Giao tiếp" />
                    <option value="Tiếng Anh Trẻ Em" />
                    <option value="Ngữ Pháp" />
                    <option value="Từ Vựng" />
                    <option value="Phát Âm" />
                    <option value="Tiếng Anh Công Việc" />
                    <option value="Tiếng Anh Du Lịch" />
                    <option value="Luyện Viết" />
                  </datalist>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Cấp độ</label>
                  <select 
                    value={settingsForm.level}
                    onChange={(e) => setSettingsForm({...settingsForm, level: e.target.value})}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none"
                  >
                    <option value="beginner">Cơ bản (Beginner)</option>
                    <option value="intermediate">Trung bình (Intermediate)</option>
                    <option value="advanced">Nâng cao (Advanced)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Từ khóa (Tags)</label>
                <div className="flex flex-wrap gap-2 p-2 border border-gray-200 rounded-xl">
                  {(settingsForm.tags || []).map((tag, idx) => (
                    <span key={idx} className="px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                      {tag} <button type="button" onClick={() => setSettingsForm({...settingsForm, tags: settingsForm.tags.filter((_, i) => i !== idx)})} className="hover:text-red-500 font-bold ml-1">×</button>
                    </span>
                  ))}
                  <input 
                    type="text" 
                    placeholder="Thêm từ khóa..." 
                    className="outline-none text-sm px-2 py-1 flex-1 min-w-[100px]" 
                    value={newTag} 
                    onChange={e => setNewTag(e.target.value)} 
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newTag && newTag.trim()) {
                          setSettingsForm({...settingsForm, tags: [...(settingsForm.tags || []), newTag.trim()]});
                          setNewTag('');
                        }
                      }
                    }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">Nhấn Enter để thêm từ khóa mới.</p>
              </div>
              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button 
                  onClick={handleSaveSettings}
                  disabled={isSavingSettings}
                  className="px-6 py-2.5 bg-[#1f3f2d] text-white font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-md disabled:opacity-50"
                >
                  {isSavingSettings ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeacherCourseDetail;
