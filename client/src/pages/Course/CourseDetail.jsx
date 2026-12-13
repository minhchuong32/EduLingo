import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getCourseById, getCourses, createOrder, getLessonsByCourse, completeLesson } from '../../services/api';
import CourseCard from '../../components/common/CourseCard';
import { toast } from '../../utils/toast';
import CourseReviews from './components/CourseReviews';
import {
  ChevronDown,
  ChevronUp,
  PlayCircle,
  CheckCircle2,
  Lock,
  Star,
  Users,
  FileText,
  Award,
  Smartphone,
  HelpCircle,
  MessageSquare,
  BookOpen
} from 'lucide-react';

const CourseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [relatedCourses, setRelatedCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Marketplace Specific States
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [activeTabMarket, setActiveTabMarket] = useState('description');
  const [seatsLeft] = useState(() => Math.floor(Math.random() * 15) + 3);
  const [images, setImages] = useState([]);

  // Student Specific States
  const [activeTabStudent, setActiveTabStudent] = useState('Nội dung');
  const [expandedSections, setExpandedSections] = useState([1]);
  const [playingVideo, setPlayingVideo] = useState(null);
  const [lessonScores, setLessonScores] = useState({});

  useEffect(() => {
    const fetchDetail = async () => {
      setLoading(true);
      try {
        const data = await getCourseById(id);
        setCourse(data);
        if (data.lessonScores) {
          setLessonScores(data.lessonScores);
        }

        const courseImages = data.images && data.images.length > 0
          ? data.images
          : [data.thumbnailUrl || "https://images.unsplash.com/photo-1513258496099-481620d4ce8d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80"];

        setImages(courseImages);
        setActiveImageIndex(0);

        // Fetch related courses
        if (data.category) {
          const res = await getCourses({ category: data.category });
          if (res && res.courses) {
            const filtered = res.courses.filter(c => c._id !== id).slice(0, 4);
            setRelatedCourses(filtered);
          }
        }

        // Fetch lessons
        try {
          const lessonsData = await getLessonsByCourse(id);
          if (lessonsData) {
            setLessons(lessonsData);
          }
        } catch (lErr) {
          console.error("Error fetching course lessons:", lErr);
        }
      } catch (err) {
        console.error("Error fetching course details:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetail();
  }, [id]);

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrevImage = () => {
    setActiveImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleAddToCart = async () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn');
    if (isLoggedIn !== 'true') {
      navigate('/login');
      return;
    }
    try {
      await createOrder(course._id, 'vnpay');
      // Redirect to pending orders tab
      navigate('/my-courses');
    } catch (err) {
      console.error("Lỗi thêm vào giỏ hàng:", err);
      toast.error(err.message || "Không thể thêm vào giỏ hàng");
    }
  };

  const toggleSection = (sectionId) => {
    setExpandedSections(prev =>
      prev.includes(sectionId) ? prev.filter(s => s !== sectionId) : [...prev, sectionId]
    );
  };

  const groupLessonsToSections = () => {
    if (!lessons || lessons.length === 0) return [];

    const parsedSections = [];
    let currentSection = null;
    let actualLessonIndex = 0; // index of actual lessons (ignoring section headers)

    const lessonIndices = {};
    let tempIndex = 0;
    lessons.forEach(l => {
      if (!l.title.startsWith('[SECTION] ')) {
        lessonIndices[l._id] = tempIndex;
        tempIndex++;
      }
    });

    lessons.forEach((lesson) => {
      if (lesson.title.startsWith('[SECTION] ')) {
        if (currentSection) parsedSections.push(currentSection);
        currentSection = {
          id: lesson._id,
          title: lesson.title.replace('[SECTION] ', ''),
          items: [],
          exercises: [],
          quizzes: []
        };
      } else {
        if (!currentSection) {
          currentSection = { id: 'default', title: 'Chương 1', items: [], exercises: [], quizzes: [] };
        }
        
        let desc = {};
        try { desc = JSON.parse(lesson.description || '{}'); } catch { /* ignore parse error */ }
        
        let status = 'locked';
        
        if (course.isEnrolled) {
          const completedLessons = course.enrollment?.lessonsCompleted || 0;
          const completedQuizzes = course.enrollment?.completedQuizzes || [];
          
          if (lesson.type === 'quiz') {
            // Logic mở khóa bài tập/kiểm tra
            const reqId = desc.settings?.prerequisiteLessonId;
            let isUnlocked = false;

            if (reqId) {
              const prereqIndex = lessonIndices[reqId];
              if (prereqIndex !== undefined && prereqIndex < completedLessons) {
                isUnlocked = true;
              }
            } else {
              isUnlocked = true; // Không yêu cầu -> luôn mở
            }
            
            if (isUnlocked) {
              if (completedQuizzes.includes(lesson._id.toString())) {
                status = 'completed';
              } else if (course.pendingGradingLessons?.includes(lesson._id.toString())) {
                status = 'pending_grading';
              } else {
                status = 'active';
              }
            } else {
              status = 'locked';
            }
          } else {
            // Logic học tuần tự cho bài giảng
            if (actualLessonIndex < completedLessons) {
              status = 'completed';
            } else if (actualLessonIndex === completedLessons) {
              status = 'active';
            }
          }
        } else {
          // Preview mode
          if (actualLessonIndex === 0) status = 'active';
        }

        const mappedLesson = {
          id: lesson._id,
          title: lesson.title,
          type: lesson.type || 'video',
          status: status,
          flashcardSetId: lesson.flashcardSetId,
          videoUrl: lesson.videoUrl,
          description: lesson.description,
          duration: lesson.duration || ''
        };

        if (lesson.type === 'quiz') {
          if (desc.isExercise !== false && desc.subType) {
            currentSection.exercises.push(mappedLesson);
          } else {
            currentSection.quizzes.push(mappedLesson);
          }
        } else {
          currentSection.items.push(mappedLesson);
        }
        
        actualLessonIndex++;
      }
    });

    if (currentSection) parsedSections.push(currentSection);

    parsedSections.forEach(sec => {
      sec.lessons = sec.items.length;
      
      let totalSeconds = 0;
      sec.items.forEach(item => {
        if (item.duration) {
          const parts = item.duration.split(':');
          if (parts.length === 2) {
            totalSeconds += parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
          } else if (parts.length === 3) {
            totalSeconds += parseInt(parts[0], 10) * 3600 + parseInt(parts[1], 10) * 60 + parseInt(parts[2], 10);
          }
        }
      });

      if (totalSeconds > 0) {
        const h = Math.floor(totalSeconds / 3600);
        const m = Math.floor((totalSeconds % 3600) / 60);
        const s = totalSeconds % 60;
        if (h > 0) {
          sec.duration = `${h} giờ ${m} phút`;
        } else {
          sec.duration = `${m} phút ${s > 0 ? s + ' giây' : ''}`.trim();
        }
      } else {
        sec.duration = '';
      }
    });

    return parsedSections;
  };

  const studentSections = groupLessonsToSections();

  const handleLessonClick = (item) => {
    if (item.status === 'locked') {
      toast.info("Bài học này đang được khóa. Hãy hoàn thành các bài học trước để mở khóa.");
      return;
    }

    if (item.type === 'flashcard' && item.flashcardSetId) {
      navigate(`/flashcards/${item.flashcardSetId}/study`);
    } else if (item.type === 'video') {
      if (item.videoUrl) {
        setPlayingVideo(item);
      } else {
        toast.info(`Bài giảng "${item.title}" chưa có video.`);
      }
    } else if (item.type === 'quiz') {
      navigate(`/courses/${course._id}/quiz/${item.id}`);
    } else {
      toast.info(`Bắt đầu bài học: ${item.title}`);
    }
  };

  const handleCompleteLesson = async () => {
    try {
      const res = await completeLesson(course._id);
      toast.success(res.message || "Đã đánh dấu hoàn thành bài học!");
      
      // Update local state
      setCourse(prev => {
        if (!prev) return prev;
        const currentLessonsCompleted = prev.enrollment?.lessonsCompleted || 0;
        return {
          ...prev,
          enrollment: {
            ...prev.enrollment,
            progressPercent: res.progressPercent,
            lessonsCompleted: currentLessonsCompleted + 1
          }
        };
      });
      setPlayingVideo(null);
    } catch (error) {
      toast.error(error.message || "Lỗi khi cập nhật tiến độ.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-green-200 border-t-green-600 rounded-full animate-spin"></div>
          <p className="text-gray-500 mt-4 font-semibold">Đang tải chi tiết khóa học...</p>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Không tìm thấy khóa học</h2>
          <p className="text-gray-500 mb-6">Đường dẫn không hợp lệ hoặc khóa học đã bị gỡ.</p>
          <Link to="/" className="px-6 py-2.5 rounded-full bg-[#1f3f2d] text-white text-sm font-semibold">
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 1. STUDENT VIEW (IF COURSE IS ENROLLED/PAID)
  // =========================================================================
  if (course.isEnrolled) {
    const progressPercent = course.enrollment?.progressPercent || 0;

    // Find current active lesson to display on "Tiếp tục học"
    let activeLesson = null;
    for (const sec of studentSections) {
      const found = sec.items.find(item => item.status === 'active');
      if (found) {
        activeLesson = found;
        break;
      }
    }
    if (!activeLesson && studentSections.length > 0 && studentSections[0].items.length > 0) {
      activeLesson = studentSections[0].items[0];
    }

    return (
      <div className="min-h-screen bg-white font-sans text-[#1C1D1C] pt-20">
        {/* Hero Section */}
        <section className="bg-[#064E3B] text-white py-12 px-8 relative overflow-hidden">
          <div className="max-w-6xl mx-auto relative z-10">
            <div className="flex items-center gap-2 text-sm text-emerald-200/80 mb-4">
              <Link to="/my-courses" className="hover:underline">Khóa học của tôi</Link>
              <span>&gt;</span>
              <span className="text-emerald-100">Học trực tuyến</span>
            </div>

            <h1 className="text-3xl md:text-4xl font-extrabold mb-6">{course.title}</h1>

            <div className="flex flex-wrap items-center gap-6 mb-8">
              <div className="flex items-center gap-1 text-emerald-300">
                <Star size={18} fill="currentColor" />
                <span className="font-bold text-white">{course.averageRating ? course.averageRating.toFixed(1) : '0.0'}</span>
                <span className="text-emerald-200/70">({course.totalRatings || 0} đánh giá)</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-200/70">
                <Users size={18} />
                <span>{course.totalEnrollments || 0} học viên</span>
              </div>
            </div>

            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-full border-2 border-emerald-400 bg-white/10 flex items-center justify-center font-bold text-white text-lg overflow-hidden">
                {course.teacherId?.username?.substring(0, 2).toUpperCase() || 'GV'}
              </div>
              <div>
                <p className="font-bold">{course.teacherId?.username || "Giảng viên EduLingo"}</p>
                <p className="text-xs text-emerald-200/70 uppercase tracking-wider font-semibold">Chuyên gia Anh ngữ</p>
              </div>
            </div>

            <div className="flex gap-3">
              {['Học viên', course.category, course.level === 'beginner' ? 'Cơ bản' : course.level === 'intermediate' ? 'Trung cấp' : 'Nâng cao', `${lessons.filter(l => !l.title.startsWith('[SECTION]')).length} bài học`].filter(Boolean).map(tag => (
                <span key={tag} className="px-3 py-1 bg-white/10 rounded-md text-xs font-medium border border-white/10">{tag}</span>
              ))}
            </div>
          </div>
          <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #fff 1px, transparent 1px)', backgroundSize: '32px 32px' }}></div>
        </section>

        {/* Content Grid */}
        <main className="max-w-6xl mx-auto px-8 py-10 grid grid-cols-1 lg:grid-cols-3 gap-12">

          {/* Left Column: Course Info */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="flex gap-8 border-b border-gray-200 mb-8 overflow-x-auto pb-1">
              {['Nội dung', 'Bài tập', 'Kiểm tra', 'Q&A', 'Đánh giá'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTabStudent(tab)}
                  className={`pb-4 text-sm font-bold transition-all ${activeTabStudent === tab ? 'text-[#10B981] border-b-2 border-[#10B981]' : 'text-gray-400 hover:text-gray-600'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab: Content */}
            {activeTabStudent === 'Nội dung' && (
              <section className="space-y-4">
                <h2 className="text-2xl font-bold mb-6">Nội dung khóa học</h2>
                {studentSections.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100 text-gray-500 font-medium">
                    Nội dung khóa học đang được giáo viên cập nhật.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentSections.map(section => (
                    <div key={section.id} className="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                      <button
                        onClick={() => toggleSection(section.id)}
                        className="w-full flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          {expandedSections.includes(section.id) ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
                          <span className="font-bold text-gray-800">{section.title}</span>
                        </div>
                        <span className="text-xs text-gray-500 font-medium">{section.duration}</span>
                      </button>

                      {expandedSections.includes(section.id) && (
                        <div className="divide-y divide-gray-50 bg-white">
                          {section.items.map(item => (
                            <div
                              key={item.id}
                              onClick={() => handleLessonClick(item)}
                              className="flex items-center justify-between p-4 pl-12 group hover:bg-[#F4FBF4] transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                {item.status === 'completed' && <CheckCircle2 size={18} className="text-[#10B981]" />}
                                {item.status === 'active' && <div className="w-[18px] h-[18px] rounded-full border-2 border-[#10B981] flex items-center justify-center"><div className="w-2 h-2 bg-[#10B981] rounded-full"></div></div>}
                                {item.status === 'locked' && <Lock size={18} className="text-gray-300" />}
                                <span className={`text-sm font-medium ${item.status === 'active' ? 'text-[#10B981] font-bold' : 'text-gray-700'}`}>
                                  {item.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                {item.status === 'active' && <span className="bg-[#10B981] text-white text-[10px] font-bold px-2 py-0.5 rounded">ĐANG HỌC</span>}
                                {item.duration && <span className="text-xs text-gray-400 font-bold bg-gray-100 px-2 py-0.5 rounded">{item.duration}</span>}
                                <PlayCircle size={18} className="text-gray-300 group-hover:text-[#10B981] transition-colors" />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                )}
              </section>
            )}

            {/* Tab: Reviews */}
            {activeTabStudent === 'Đánh giá' && (
              <section className="animate-fadeIn">
                <CourseReviews 
                  courseId={course._id} 
                  isEnrolled={course.isEnrolled} 
                />
              </section>
            )}

            {/* Tab: Exercises */}
            {activeTabStudent === 'Bài tập' && (
              <section className="space-y-4">
                <h2 className="text-2xl font-bold mb-6">Bài tập khóa học</h2>
                {studentSections.every(sec => sec.exercises.length === 0) ? (
                  <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100 text-gray-500 font-medium">
                    Khóa học này chưa có bài tập nào.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentSections.filter(sec => sec.exercises.length > 0).map(section => (
                      <div key={`ex-sec-${section.id}`} className="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
                          <span className="font-bold text-gray-800">{section.title}</span>
                          <span className="text-xs text-gray-500 font-medium">{section.exercises.length} bài tập</span>
                        </div>
                        <div className="divide-y divide-gray-50 bg-white">
                          {section.exercises.map(item => {
                            let desc = {};
                            try { desc = JSON.parse(item.description || '{}'); } catch { /* ignore parse error */ }
                            const typeLabel = desc.subType === 'quiz' ? 'Trắc nghiệm' : 'Tự luận';
                            return (
                              <div
                                key={item.id}
                                onClick={() => handleLessonClick(item)}
                                className="flex items-center justify-between p-4 pl-12 group hover:bg-[#F4FBF4] transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-3">
                                  {item.status === 'completed' && <CheckCircle2 size={18} className="text-[#10B981]" />}
                                  {item.status === 'active' && <div className="w-[18px] h-[18px] rounded-full border-2 border-[#10B981] flex items-center justify-center"><div className="w-2 h-2 bg-[#10B981] rounded-full"></div></div>}
                                  {item.status === 'pending_grading' && <div className="w-[18px] h-[18px] rounded-full border-2 border-blue-500 flex items-center justify-center"><div className="w-2 h-2 bg-blue-500 rounded-full"></div></div>}
                                  {item.status === 'locked' && <Lock size={18} className="text-gray-300" />}
                                  <div className="flex flex-col">
                                    <span className={`text-sm font-medium ${item.status === 'active' || item.status === 'pending_grading' ? 'text-gray-900 font-bold' : 'text-gray-700'}`}>
                                      {item.title}
                                    </span>
                                    <span className="text-[10px] text-gray-500">{typeLabel}</span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3">
                                  {item.status === 'completed' && lessonScores[item.id] !== undefined && (
                                    <span className="text-xs font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-1 rounded-lg">
                                      {lessonScores[item.id]}/{desc.settings?.maxScore || 10} điểm
                                    </span>
                                  )}
                                  {item.status === 'active' && <span className="bg-[#10B981] text-white text-[10px] font-bold px-2 py-0.5 rounded">LÀM BÀI</span>}
                                  {item.status === 'pending_grading' && <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded">CHỜ CHẤM</span>}
                                  <FileText size={18} className={`transition-colors ${item.status === 'pending_grading' ? 'text-blue-500' : 'text-gray-300 group-hover:text-[#10B981]'}`} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Tab: Quizzes */}
            {activeTabStudent === 'Kiểm tra' && (
              <section className="space-y-4">
                <h2 className="text-2xl font-bold mb-6">Bài kiểm tra</h2>
                {studentSections.every(sec => sec.quizzes.length === 0) ? (
                  <div className="text-center py-12 bg-gray-50 rounded-2xl border border-gray-100 text-gray-500 font-medium">
                    Khóa học này chưa có bài kiểm tra nào.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {studentSections.filter(sec => sec.quizzes.length > 0).map(section => (
                      <div key={`qz-sec-${section.id}`} className="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
                          <span className="font-bold text-gray-800">{section.title}</span>
                          <span className="text-xs text-gray-500 font-medium">{section.quizzes.length} bài kiểm tra</span>
                        </div>
                        <div className="divide-y divide-gray-50 bg-white">
                          {section.quizzes.map(item => (
                            <div
                              key={item.id}
                              onClick={() => handleLessonClick(item)}
                              className="flex items-center justify-between p-4 pl-12 group hover:bg-purple-50 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                {item.status === 'completed' && <CheckCircle2 size={18} className="text-purple-600" />}
                                {item.status === 'active' && <div className="w-[18px] h-[18px] rounded-full border-2 border-purple-600 flex items-center justify-center"><div className="w-2 h-2 bg-purple-600 rounded-full"></div></div>}
                                {item.status === 'pending_grading' && <div className="w-[18px] h-[18px] rounded-full border-2 border-blue-500 flex items-center justify-center"><div className="w-2 h-2 bg-blue-500 rounded-full"></div></div>}
                                {item.status === 'locked' && <Lock size={18} className="text-gray-300" />}
                                <span className={`text-sm font-medium ${item.status === 'active' || item.status === 'pending_grading' ? 'text-gray-900 font-bold' : 'text-gray-700'}`}>
                                  {item.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                {item.status === 'completed' && lessonScores[item.id] !== undefined && (
                                  <span className="text-xs font-bold text-purple-600 bg-purple-100 px-2 py-1 rounded-lg">
                                    {lessonScores[item.id] > 10 ? lessonScores[item.id]/10 : lessonScores[item.id]}/10 điểm
                                  </span>
                                )}
                                {item.status === 'active' && <span className="bg-purple-600 text-white text-[10px] font-bold px-2 py-0.5 rounded">LÀM BÀI</span>}
                                {item.status === 'pending_grading' && <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded">CHỜ CHẤM</span>}
                                <CheckCircle2 size={18} className={`transition-colors ${item.status === 'pending_grading' ? 'text-blue-500' : 'text-gray-300 group-hover:text-purple-600'}`} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Other tabs placeholder */}
            {activeTabStudent !== 'Nội dung' && activeTabStudent !== 'Đánh giá' && activeTabStudent !== 'Bài tập' && activeTabStudent !== 'Kiểm tra' && (
              <section className="bg-gray-50 rounded-2xl p-10 text-center text-gray-500 font-medium border border-gray-100">
                <HelpCircle size={36} className="mx-auto mb-4 text-[#10B981]/50" />
                Không có dữ liệu trong mục "{activeTabStudent}" tại thời điểm này.
              </section>
            )}

            {/* Course objectives */}
            <section className="mt-12 bg-[#F4FBF4] rounded-2xl p-8 border border-emerald-100">
              <h2 className="text-xl font-bold mb-6 text-[#064E3B]">Mục tiêu khóa học</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  "Nắm vững các kiến thức cốt lõi và phương pháp học tập",
                  "Thực hành với các bài tập flashcard từ vựng thông minh",
                  "Tự ôn luyện phát âm và giao tiếp chuẩn bản xứ",
                  "Xây dựng sự tự tin khi sử dụng ngôn ngữ thực tế"
                ].map(goal => (
                  <div key={goal} className="flex items-start gap-3">
                    <CheckCircle2 size={18} className="text-[#10B981] shrink-0 mt-0.5" />
                    <span className="text-sm font-medium text-gray-700">{goal}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Course Description */}
            <section className="mt-12">
              <h2 className="text-xl font-bold mb-4 font-bold text-gray-800">Mô tả khóa học</h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                {course.description || "Khóa học trực tuyến đặc biệt hỗ trợ học viên mọi trình độ. Toàn bộ giáo trình bài học được thiết kế tương tác kết hợp flashcard ghi nhớ thông minh giúp học viên củng cố bài nhanh chóng."}
              </p>
            </section>
          </div>

          {/* Right Column: Sidebar */}
          <aside className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl shadow-xl shadow-emerald-900/5 border border-gray-100 overflow-hidden sticky top-24">
              <div className="relative aspect-video group bg-gray-100">
                <img
                  src={course.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=600"}
                  className="w-full h-full object-cover"
                  alt="Preview"
                />
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                  <div className="w-16 h-16 bg-white/20 backdrop-blur-md border border-white/30 rounded-full flex items-center justify-center">
                    <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-lg">
                      <PlayCircle size={32} className="text-[#10B981] ml-1" fill="currentColor" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-xs font-bold text-[#10B981] uppercase tracking-wide mb-1">Đã sở hữu</p>
                    <p className="text-sm text-gray-600 font-medium">Bắt đầu học ngay hôm nay</p>
                  </div>
                  <div className="relative w-14 h-14">
                    <svg className="w-full h-full" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="16" fill="none" className="stroke-gray-100" strokeWidth="3"></circle>
                      <circle cx="18" cy="18" r="16" fill="none" className="stroke-[#10B981]" strokeWidth="3" strokeDasharray="100.5" strokeDashoffset={100.5 - (progressPercent * 100.5) / 100} strokeLinecap="round" transform="rotate(-90 18 18)"></circle>
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-xs font-bold">{progressPercent}%</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => activeLesson && handleLessonClick(activeLesson)}
                  className="w-full py-4 bg-[#10B981] hover:bg-[#0da271] text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <PlayCircle size={20} />
                  Tiếp tục học
                </button>

                <div className="mt-8 space-y-4">
                  <p className="text-sm font-bold">Khóa học bao gồm:</p>
                  {[
                    lessons.filter(l => l.type === 'video' && !l.title.startsWith('[SECTION]')).length > 0 && { icon: <PlayCircle size={16} />, text: `${lessons.filter(l => l.type === 'video' && !l.title.startsWith('[SECTION]')).length} video bài giảng chất lượng` },
                    lessons.filter(l => l.type === 'quiz').length > 0 && { icon: <FileText size={16} />, text: `${lessons.filter(l => l.type === 'quiz').length} bài tập & kiểm tra rèn luyện` },
                    lessons.filter(l => l.type === 'flashcard').length > 0 && { icon: <MessageSquare size={16} />, text: `${lessons.filter(l => l.type === 'flashcard').length} bộ Flashcard từ vựng thông minh` },
                    { icon: <BookOpen size={16} />, text: "Tài liệu học tập đi kèm" },
                    { icon: <Award size={16} />, text: "Chứng chỉ hoàn thành" },
                    { icon: <Smartphone size={16} />, text: "Truy cập trọn đời trên web & mobile" }
                  ].filter(Boolean).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-gray-600">
                      <span className="text-[#10B981]">{item.icon}</span>
                      <span className="text-xs font-medium">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 rounded-2xl p-6 border border-emerald-100 relative overflow-hidden">
              <div className="relative z-10">
                <h3 className="text-[#064E3B] font-bold mb-2">Học thông minh với EduLingo</h3>
                <p className="text-xs text-emerald-800/70 mb-4 leading-relaxed">
                  Luyện nói, ôn tập từ vựng ngắt quãng kết hợp bài giảng tối ưu hóa lộ trình cá nhân.
                </p>
              </div>
            </div>
          </aside>
        </main>

        {/* Video Player Modal */}
        {playingVideo && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm">
            <div className="w-full max-w-4xl bg-gray-900 rounded-2xl overflow-hidden relative shadow-2xl flex flex-col max-h-[95vh] h-auto">
              <div className="flex justify-between items-center p-4 bg-black text-white shrink-0 border-b border-gray-800">
                <h3 className="font-bold text-lg truncate pr-4">{playingVideo.title}</h3>
                <button 
                  onClick={() => setPlayingVideo(null)}
                  className="text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-all cursor-pointer shrink-0"
                >
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="w-full bg-black shrink-0 flex items-center justify-center" style={{ maxHeight: '55vh' }}>
                <div className="w-full aspect-video h-full max-h-[55vh]">
                  {playingVideo.videoUrl.includes('youtube.com') || playingVideo.videoUrl.includes('youtu.be') ? (
                    <iframe 
                      className="w-full h-full"
                      src={playingVideo.videoUrl.replace('watch?v=', 'embed/').replace('youtu.be/', 'youtube.com/embed/').split('&')[0]} 
                      title={playingVideo.title}
                      frameBorder="0" 
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                      allowFullScreen
                    ></iframe>
                  ) : (
                    <video 
                      className="w-full h-full object-contain bg-black"
                      controls 
                      autoPlay
                      controlsList="nodownload"
                    >
                      <source src={playingVideo.videoUrl} type="video/mp4" />
                      Trình duyệt của bạn không hỗ trợ thẻ video.
                    </video>
                  )}
                </div>
              </div>
              
              {playingVideo.description ? (
                <div className="p-5 bg-gray-900 text-gray-300 text-sm overflow-y-auto flex-1 min-h-[60px]">
                  <h4 className="font-bold text-white mb-2">Ghi chú bài học:</h4>
                  <p className="whitespace-pre-wrap leading-relaxed">{playingVideo.description}</p>
                </div>
              ) : (
                <div className="flex-1 bg-gray-900 min-h-0"></div>
              )}

              <div className="p-4 bg-gray-900 border-t border-gray-800 flex justify-end shrink-0">
                <button
                  onClick={handleCompleteLesson}
                  className="px-6 py-2.5 bg-[#10B981] hover:bg-[#0da271] text-white font-bold rounded-xl transition-all shadow-md flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <CheckCircle2 size={18} />
                  Hoàn thành bài học
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  // =========================================================================
  // 2. PUBLIC MARKETPLACE VIEW (IF NOT ENROLLED/NOT PAID YET)
  // =========================================================================
  const discountPercent = course.discountPrice > 0
    ? Math.round(((course.price - course.discountPrice) / course.price) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50/50 pt-28 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Breadcrumbs */}
        <nav className="flex text-sm font-medium text-gray-500 mb-8 items-center gap-2">
          <Link to="/" className="hover:text-gray-900 transition-colors">Trang chủ</Link>
          <span>/</span>
          <Link to="/courses" className="hover:text-gray-900 transition-colors">Khóa học</Link>
          <span>/</span>
          <span className="text-[#1f3f2d] font-bold bg-[#1f3f2d]/5 px-2 py-0.5 rounded-md truncate max-w-[200px]">
            {course.category || 'Ngoại ngữ'}
          </span>
          <span>/</span>
          <span className="text-gray-800 truncate max-w-[250px]">{course.title}</span>
        </nav>

        {/* Product Grid */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm overflow-hidden p-4 sm:p-6 md:p-8 lg:p-12 mb-10 sm:mb-16">
          <div className="lg:grid lg:grid-cols-12 lg:gap-12 xl:gap-16">

            {/* Left: Swiper Slider */}
            <div className="lg:col-span-6 mb-6 lg:mb-0">
              <div className="relative rounded-2xl overflow-hidden bg-gray-900 h-[220px] sm:h-[380px] md:h-[450px] shadow-lg group">
                <img
                  src={images[activeImageIndex]}
                  alt={`Slide ${activeImageIndex + 1}`}
                  className="w-full h-full object-cover transition-all duration-700 ease-in-out transform hover:scale-105"
                />

                {/* Arrow Navigation */}
                {images.length > 1 && (
                  <>
                    <button
                      onClick={handlePrevImage}
                      className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                    >
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <button
                      onClick={handleNextImage}
                      className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/90 hover:bg-white text-gray-800 flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                    >
                      <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                  </>
                )}

                {/* Badge Discount */}
                {discountPercent > 0 && (
                  <div className="absolute top-4 left-4 bg-red-500 text-white text-xs font-black uppercase tracking-wider px-3.5 py-1.5 rounded-full shadow-lg">
                    Tiết kiệm {discountPercent}%
                  </div>
                )}

                {/* Slides Dots Indicators */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-1.5 bg-black/30 backdrop-blur-md px-3 py-1.5 rounded-full">
                  {images.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`w-2 h-2 rounded-full transition-all duration-300 cursor-pointer ${activeImageIndex === idx ? 'w-5 bg-white' : 'bg-white/50'
                        }`}
                    />
                  ))}
                </div>
              </div>

              {/* Thumbnails Row */}
              {images.length > 1 && (
                <div className="grid grid-cols-4 gap-3 mt-4">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIndex(idx)}
                      className={`relative aspect-video rounded-xl overflow-hidden bg-gray-100 border-2 transition-all cursor-pointer ${activeImageIndex === idx ? 'border-[#2f6345] shadow-md ring-2 ring-green-100' : 'border-transparent hover:border-gray-200'
                        }`}
                    >
                      <img src={img} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Product Details Panel */}
            <div className="lg:col-span-6 flex flex-col justify-between">
              <div>
                {/* Category Badge & Level */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="px-3 py-1.5 rounded-full bg-green-50 text-[#1f3f2d] text-xs font-bold uppercase tracking-wider border border-green-100">
                    {course.category || 'Ngoại ngữ'}
                  </span>
                  <span className="text-sm font-medium text-gray-500 capitalize">
                    Cấp độ: {course.level || 'Cơ bản'}
                  </span>
                </div>

                {/* Title */}
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 leading-tight mb-4">
                  {course.title}
                </h1>

                {/* Ratings & Sold statistics */}
                <div className="flex flex-wrap items-center gap-6 pb-6 border-b border-gray-100">
                  <div className="flex items-center gap-1.5">
                    <div className="flex text-yellow-400">
                      {'★'.repeat(Math.round(course.averageRating || 0))}
                      {'☆'.repeat(5 - Math.round(course.averageRating || 0))}
                    </div>
                    <span className="text-sm font-bold text-gray-900">
                      {course.averageRating ? course.averageRating.toFixed(1) : '0.0'}
                    </span>
                    <span className="text-xs text-gray-400">
                      ({course.totalRatings || 0} đánh giá)
                    </span>
                  </div>

                  {/* Quantity Sold Indicator */}
                  <div className="flex items-center gap-1.5 text-gray-600">
                    <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                    </svg>
                    <span className="text-sm font-semibold text-gray-800">
                      Đã bán: <strong className="text-gray-900 font-bold">{course.totalEnrollments || 0}</strong> khóa học
                    </span>
                  </div>
                </div>

                {/* Seats indicator */}
                <div className="py-5 sm:py-6 border-b border-gray-100">
                  <div className="flex flex-wrap justify-between items-center gap-1 mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${seatsLeft <= 5 ? 'bg-red-500 animate-pulse' : 'bg-orange-500'}`} />
                      <span className="text-sm font-bold text-gray-800">
                        {seatsLeft <= 5
                          ? `Gấp! Chỉ còn lại ${seatsLeft} chỗ trống`
                          : `Tình trạng lớp học: Còn ${seatsLeft} chỗ`}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400">Giới hạn học viên tối đa: 30</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-1000 ${seatsLeft <= 5 ? 'bg-red-500' : 'bg-orange-500'}`}
                      style={{ width: `${(seatsLeft / 30) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Pricing section */}
                <div className="py-6">
                  {course.discountPrice > 0 ? (
                    <div className="flex items-baseline gap-4">
                      <span className="text-3xl font-extrabold text-[#2f6345]">
                        {course.discountPrice.toLocaleString()}đ
                      </span>
                      <span className="text-lg text-gray-400 line-through">
                        {course.price.toLocaleString()}đ
                      </span>
                    </div>
                  ) : (
                    <span className="text-3xl font-extrabold text-[#2f6345]">
                      {course.price === 0 ? 'Miễn phí' : `${course.price?.toLocaleString()}đ`}
                    </span>
                  )}
                  <p className="text-xs text-gray-400 mt-2">Đã bao gồm thuế GTGT & truy cập trọn đời tất cả cập nhật mới.</p>
                </div>

                {/* Quantity selector & Buying */}
                <div className="py-6 border-t border-gray-100 flex flex-wrap gap-4 items-center">
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Số lượng tài khoản</span>
                    <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden w-32 bg-white">
                      <button
                        onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                        className="w-10 h-10 flex items-center justify-center font-bold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        -
                      </button>
                      <span className="flex-1 text-center font-bold text-gray-800">{quantity}</span>
                      <button
                        onClick={() => setQuantity(prev => Math.min(seatsLeft, prev + 1))}
                        className="w-10 h-10 flex items-center justify-center font-bold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 w-full sm:w-auto sm:min-w-[200px] flex flex-col gap-2 pt-2 sm:pt-0">
                    <span className="text-xs text-left sm:text-right text-gray-400">Đăng ký lớp học theo nhóm nhận nhiều ưu đãi</span>
                    <div className="flex gap-3">
                      <Link
                        to={`/checkout/${course._id}`}
                        className="flex-1 py-3 px-6 bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-center font-bold rounded-xl shadow-lg shadow-green-950/20 active:scale-98 transition-all inline-block"
                      >
                        Đăng Ký Ngay
                      </Link>
                      <button
                        onClick={handleAddToCart}
                        className="p-3 bg-green-50 hover:bg-green-100 text-[#1f3f2d] rounded-xl border border-green-100 active:scale-98 transition-all"
                        title="Thêm vào giỏ hàng (Chờ thanh toán)"
                      >
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Tabbed Info Section */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm overflow-hidden mb-10 sm:mb-16 p-4 sm:p-6 md:p-8 lg:p-12">
          <div className="border-b border-gray-100 flex space-x-5 sm:space-x-6 mb-6 sm:mb-8 overflow-x-auto scrollbar-none pb-1">
            <button
              onClick={() => setActiveTabMarket('description')}
              className={`pb-4 text-base font-bold transition-all relative whitespace-nowrap cursor-pointer ${activeTabMarket === 'description' ? 'text-[#1f3f2d]' : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              Mô tả khóa học
              {activeTabMarket === 'description' && (
                <span className="absolute bottom-0 left-0 w-full h-1 bg-[#2f6345] rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTabMarket('curriculum')}
              className={`pb-4 text-base font-bold transition-all relative whitespace-nowrap cursor-pointer ${activeTabMarket === 'curriculum' ? 'text-[#1f3f2d]' : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              Lộ trình bài học ({lessons.filter(l => !l.title.startsWith('[SECTION]')).length || 0} bài)
              {activeTabMarket === 'curriculum' && (
                <span className="absolute bottom-0 left-0 w-full h-1 bg-[#2f6345] rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTabMarket('reviews')}
              className={`pb-4 text-base font-bold transition-all relative whitespace-nowrap cursor-pointer ${activeTabMarket === 'reviews' ? 'text-[#1f3f2d]' : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              Đánh giá ({course.totalRatings || 0})
              {activeTabMarket === 'reviews' && (
                <span className="absolute bottom-0 left-0 w-full h-1 bg-[#2f6345] rounded-full" />
              )}
            </button>
            <button
              onClick={() => setActiveTabMarket('teacher')}
              className={`pb-4 text-base font-bold transition-all relative whitespace-nowrap cursor-pointer ${activeTabMarket === 'teacher' ? 'text-[#1f3f2d]' : 'text-gray-400 hover:text-gray-600'
                }`}
            >
              Giảng viên phụ trách
              {activeTabMarket === 'teacher' && (
                <span className="absolute bottom-0 left-0 w-full h-1 bg-[#2f6345] rounded-full" />
              )}
            </button>
          </div>

          {/* Tab Content */}
          <div key={activeTabMarket} className="min-h-[200px] animate-content-switch">
            {activeTabMarket === 'description' && (
              <div className="prose max-w-none text-gray-600 leading-relaxed space-y-4">
                <p className="text-base">{course.description || "Khóa học này sẽ trang bị cho bạn toàn bộ kiến thức nền tảng và chuyên sâu nhất. Giáo trình biên soạn chi tiết, dễ hiểu, phù hợp với mọi học viên muốn bứt phá giới hạn ngôn ngữ."}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  <div className="p-4 bg-gray-50 rounded-2xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold">✓</div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Học mọi lúc mọi nơi</h4>
                      <p className="text-xs text-gray-500">Truy cập khóa học trọn đời trên mọi trình duyệt web hoặc di động.</p>
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-2xl flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold">✓</div>
                    <div>
                      <h4 className="font-bold text-gray-900 text-sm">Bài tập thực hành</h4>
                      <p className="text-xs text-gray-500">Hàng ngàn câu trắc nghiệm, bài tập flashcard thông minh nhớ từ vựng sâu.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTabMarket === 'curriculum' && (
              <div className="space-y-4">
                {studentSections.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">Khóa học này đang được giáo viên cập nhật nội dung.</div>
                ) : (
                  studentSections.map((section, secIdx) => (
                    <div key={section.id || secIdx} className="border border-gray-100 rounded-xl overflow-hidden">
                      <div className="bg-gray-50 p-4 font-bold text-gray-800 border-b border-gray-100">
                        {section.title}
                      </div>
                      <div className="divide-y divide-gray-50">
                        {section.items.map((lesson, idx) => (
                          <div key={lesson.id} className="p-4 bg-white hover:bg-gray-50 transition-colors flex justify-between items-center">
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-full bg-[#1f3f2d]/5 text-[#1f3f2d] flex items-center justify-center text-xs font-bold shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-sm font-semibold text-gray-700">{lesson.title}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              {lesson.duration && <span className="text-xs text-gray-400 font-bold bg-gray-100 px-2 py-0.5 rounded">{lesson.duration}</span>}
                              <span className="text-xs text-gray-400 uppercase font-bold">{lesson.type || 'video'}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTabMarket === 'reviews' && (
              <div className="animate-fadeIn">
                <CourseReviews 
                  courseId={course._id} 
                  isEnrolled={course.isEnrolled} 
                />
              </div>
            )}

            {activeTabMarket === 'teacher' && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-green-50 to-[#1f3f2d] p-0.5 shadow-md shrink-0">
                  <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center text-3xl font-bold text-[#1f3f2d]">
                    {course.teacherId?.username?.substring(0, 2).toUpperCase() || "GV"}
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">
                    {course.teacherId?.username || "Giảng Viên EduLingo"}
                  </h3>
                  <p className="text-xs text-green-700 font-bold mb-2">Giảng viên bản ngữ / Chuyên gia giảng dạy</p>
                  <p className="text-sm text-gray-500 max-w-xl">
                    Với nhiều năm kinh nghiệm giảng dạy và phát triển giáo trình tương tác, thầy luôn có phương pháp dạy sinh động, trực quan giúp học viên tiến bộ vượt bậc chỉ trong thời gian ngắn.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products Grid */}
        {relatedCourses.length > 0 && (
          <div>
            <div className="flex justify-between items-end mb-8">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900">Sản phẩm tương tự</h2>
                <p className="text-sm text-gray-500 mt-1">Các khóa học cùng thuộc danh mục {course.category}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedCourses.map((rc) => (
                <CourseCard key={rc._id} course={rc} />
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default CourseDetail;
