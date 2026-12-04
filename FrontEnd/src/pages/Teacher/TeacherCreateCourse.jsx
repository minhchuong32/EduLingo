import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Check, ChevronRight, ChevronDown, Upload, Image as ImageIcon, Video,
  Plus, Edit2, Trash2, Settings, BookOpen, AlertCircle, FileText, CheckCircle,
  Star, Clock, TrendingUp
} from 'lucide-react';
import { createCourse, createLesson, submitCourse, uploadImageAPI } from '../../services/api';
import { toast } from '../../components/common/Toast';

const STEPS = [
  { id: 1, title: 'Thông tin cơ bản' },
  { id: 2, title: 'Nội dung & Bài học' },
  { id: 3, title: 'Giá & Cài đặt' },
  { id: 4, title: 'Xem trước & Xuất bản' }
];

const TeacherCreateCourse = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    shortDescription: '',
    detailedDescription: '',
    category: '',
    level: '',
    thumbnailUrl: '',
    targetLanguage: 'Tiếng Anh (English)',
    teachingLanguage: 'Tiếng Việt',
    tags: ['IELTS Writing', 'Academic'],
    newTag: '',
    // Step 2
    sections: [
      {
        id: 1, title: 'Phần 1: Giới thiệu khóa học & Phương pháp học', expanded: true, lessons: [
          { id: 1, title: 'Welcome to LingoCorp English - Introductory Video', type: 'video', duration: '05:20', preview: true },
          { id: 2, title: 'Learning Roadmap & Goal Setting', type: 'reading', duration: '10:00', preview: false }
        ]
      },
      {
        id: 2, title: 'Phần 2: Nền tảng Ngữ âm cơ bản', expanded: false, lessons: [
          { id: 3, title: 'IPA Chart Mastery Quiz', type: 'quiz', questions: 15 },
          { id: 4, title: 'Pronunciation Recording Challenge', type: 'assignment' }
        ]
      }
    ],
    // Step 3
    pricingType: 'paid',
    originalPrice: '500000',
    discountPrice: '299000',
    discountStart: '',
    discountEnd: '',
    objectives: ['Hiểu và sử dụng 500 từ vựng chuyên ngành kinh tế', 'Giao tiếp tự tin trong các buổi họp bằng tiếng Anh'],
    prerequisites: ['Trình độ tiếng Anh cơ bản (A2 trở lên)'],
    certificate: true
  });
  const [isPublishing, setIsPublishing] = useState(false);
  const [modalState, setModalState] = useState({ isOpen: false, type: null, sectionId: null, lessonId: null, value: '', subValue: 'video' });
  const [newObjective, setNewObjective] = useState('');
  const [newPrerequisite, setNewPrerequisite] = useState('');
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);

  const handleThumbnailUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploadingThumbnail(true);
    try {
      const res = await uploadImageAPI(file);
      setFormData(prev => ({ ...prev, thumbnailUrl: res.url }));
      toast.success("Tải lên thumbnail thành công!");
    } catch (err) {
      toast.error(err.message || "Tải lên thumbnail thất bại!");
    } finally {
      setIsUploadingThumbnail(false);
    }
  };

  const addObjective = () => {
    if (!newObjective.trim()) return;
    setFormData(f => ({ ...f, objectives: [...f.objectives, newObjective.trim()] }));
    setNewObjective('');
  };
  const removeObjective = (i) => setFormData(f => ({ ...f, objectives: f.objectives.filter((_, idx) => idx !== i) }));

  const addPrerequisite = () => {
    if (!newPrerequisite.trim()) return;
    setFormData(f => ({ ...f, prerequisites: [...f.prerequisites, newPrerequisite.trim()] }));
    setNewPrerequisite('');
  };
  const removePrerequisite = (i) => setFormData(f => ({ ...f, prerequisites: f.prerequisites.filter((_, idx) => idx !== i) }));

  const handleNext = () => setCurrentStep(p => Math.min(4, p + 1));
  const handlePrev = () => setCurrentStep(p => Math.max(1, p - 1));

  const openModal = (type, sectionId = null, lessonId = null, initialValue = '', subValue = 'video') => {
    setModalState({ isOpen: true, type, sectionId, lessonId, value: initialValue, subValue });
  };

  const closeModal = () => {
    setModalState({ isOpen: false, type: null, sectionId: null, lessonId: null, value: '', subValue: 'video' });
  };

  const handleModalSubmit = () => {
    const { type, sectionId, lessonId, value, subValue } = modalState;
    if (!value.trim()) return toast.warning("Vui lòng nhập tiêu đề!");

    if (type === 'addSection') {
      const newSection = { id: Date.now(), title: value, expanded: true, lessons: [] };
      setFormData({ ...formData, sections: [...formData.sections, newSection] });
    } 
    else if (type === 'addLesson') {
      const newLesson = { id: Date.now(), title: value, type: subValue, preview: false };
      setFormData({
        ...formData,
        sections: formData.sections.map(sec => 
          sec.id === sectionId ? { ...sec, lessons: [...sec.lessons, newLesson] } : sec
        )
      });
    }
    else if (type === 'editSection') {
      setFormData({
        ...formData,
        sections: formData.sections.map(sec => 
          sec.id === sectionId ? { ...sec, title: value } : sec
        )
      });
    }
    else if (type === 'editLesson') {
      setFormData({
        ...formData,
        sections: formData.sections.map(sec => 
          sec.id === sectionId ? {
            ...sec,
            lessons: sec.lessons.map(l => l.id === lessonId ? { ...l, title: value } : l)
          } : sec
        )
      });
    }
    closeModal();
  };

  const handleDeleteSection = (sectionId) => {
    if(!window.confirm("Bạn có chắc muốn xóa phần này?")) return;
    setFormData({ ...formData, sections: formData.sections.filter(s => s.id !== sectionId) });
  };

  const handleDeleteLesson = (sectionId, lessonId) => {
    if(!window.confirm("Bạn có chắc muốn xóa bài học này?")) return;
    setFormData({
      ...formData,
      sections: formData.sections.map(sec => 
        sec.id === sectionId ? { ...sec, lessons: sec.lessons.filter(l => l.id !== lessonId) } : sec
      )
    });
  };

  const toggleSection = (sectionId) => {
    setFormData({
      ...formData,
      sections: formData.sections.map(sec => 
        sec.id === sectionId ? { ...sec, expanded: !sec.expanded } : sec
      )
    });
  };

  const togglePreview = (sectionId, lessonId) => {
    setFormData({
      ...formData,
      sections: formData.sections.map(sec => 
        sec.id === sectionId ? {
          ...sec,
          lessons: sec.lessons.map(l => l.id === lessonId ? { ...l, preview: !l.preview } : l)
        } : sec
      )
    });
  };

  const handlePublish = async (action) => {
    if (!formData.title) return toast.warning('Vui lòng nhập tiêu đề khóa học!');
    if (formData.pricingType === 'paid' && !formData.originalPrice) return toast.warning('Vui lòng nhập giá khóa học!');

    setIsPublishing(true);
    try {
      // 1. Tạo khóa học
      const coursePayload = {
        title: formData.title,
        price: formData.pricingType === 'paid' ? Number(formData.originalPrice.replace(/[^0-9]/g, '')) : 0,
        discountPrice: formData.pricingType === 'paid' ? Number(formData.discountPrice.replace(/[^0-9]/g, '')) : 0,
        description: formData.detailedDescription || formData.shortDescription,
        category: formData.category,
        level: formData.level || 'beginner',
        thumbnailUrl: formData.thumbnailUrl,
        tags: formData.tags
      };

      const newCourse = await createCourse(coursePayload);
      const courseId = newCourse._id;

      // 2. Tạo các bài học
      let orderIdx = 0;
      for (const section of formData.sections) {
        // Ta có thể tạo section title bằng một lesson "reading" để đánh dấu
        await createLesson(courseId, {
          title: `[SECTION] ${section.title}`,
          type: 'reading',
          orderIndex: orderIdx++
        });

        for (const lesson of section.lessons) {
          let lessonType = lesson.type;
          // Map các type không có trong schema về mixed hoặc type hợp lệ
          if (lessonType === 'assignment') lessonType = 'mixed';
          if (!['video', 'flashcard', 'quiz', 'reading', 'mixed'].includes(lessonType)) lessonType = 'reading';

          await createLesson(courseId, {
            title: lesson.title,
            type: lessonType,
            orderIndex: orderIdx++,
            isFree: lesson.preview || false
          });
        }
      }

      // 3. Xử lý xuất bản hoặc lưu nháp
      if (action === 'submit') {
        await submitCourse(courseId);
        toast.success('Khóa học đã được tạo và gửi yêu cầu phê duyệt thành công!');
      } else {
        toast.warning('Đã lưu khóa học vào bản nháp!');
      }

      navigate(`/teacher/courses/${courseId}`); // Điều hướng về trang quản lý nội dung

    } catch (err) {
      console.error('Error publishing course:', err);
      toast.error(err.message || 'Có lỗi xảy ra khi tạo khóa học.');
    } finally {
      setIsPublishing(false);
    }
  };

  const renderStepper = () => (
    <div className="flex items-center justify-between max-w-3xl mx-auto mb-8 relative">
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-0.5 bg-gray-200 -z-10"></div>
      <div className="absolute left-0 top-1/2 -translate-y-1/2 h-0.5 bg-[#1f3f2d] -z-10 transition-all duration-500" style={{ width: `${((currentStep - 1) / 3) * 100}%` }}></div>
      
      {STEPS.map((step) => {
        const isActive = step.id === currentStep;
        const isCompleted = step.id < currentStep;
        
        return (
          <div key={step.id} className="flex flex-col items-center gap-2 bg-white px-2">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors border-2 ${
              isActive ? 'bg-[#1f3f2d] text-white border-[#1f3f2d]' :
              isCompleted ? 'bg-green-50 text-[#1f3f2d] border-[#1f3f2d]' :
              'bg-white text-gray-400 border-gray-200'
            }`}>
              {isCompleted ? <Check size={18} /> : step.id}
            </div>
            <span className={`text-xs font-semibold ${isActive ? 'text-[#1f3f2d]' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>
              {step.title}
            </span>
          </div>
        );
      })}
    </div>
  );

  const renderStep1 = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Tiêu đề khóa học</label>
          <input type="text" placeholder="Nhập tên khóa học chuyên nghiệp..." className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
          <div className="flex justify-between mt-1 text-xs text-gray-500">
            <span>🔗 URL Preview: edulingo.vn/khoa-hoc/<b>tieu-de-khoa-hoc-cua-ban</b></span>
            <span>{formData.title.length}/100</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Mô tả ngắn (Hiển thị ở trang tìm kiếm)</label>
          <textarea placeholder="Tóm tắt ngắn gọn giá trị cốt lõi của khóa học..." rows={3} className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none resize-none" value={formData.shortDescription} onChange={e => setFormData({...formData, shortDescription: e.target.value})} />
          <div className="text-right mt-1 text-xs text-gray-500">{formData.shortDescription.length}/200 ký tự</div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Mô tả chi tiết</label>
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 p-2 flex gap-2">
              <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 font-bold">B</button>
              <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 italic">I</button>
              <button className="p-1.5 hover:bg-gray-200 rounded text-gray-600 underline">U</button>
            </div>
            <textarea placeholder="Giới thiệu lộ trình học, kiến thức đạt được và đối tượng phù hợp..." rows={6} className="w-full px-4 py-3 outline-none resize-none" value={formData.detailedDescription} onChange={e => setFormData({...formData, detailedDescription: e.target.value})} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Danh mục (Chọn hoặc Tự nhập)</label>
            <input 
              type="text" 
              list="category-options" 
              placeholder="Chọn hoặc tự nhập danh mục..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d]" 
              value={formData.category} 
              onChange={e => setFormData({...formData, category: e.target.value})} 
            />
            <datalist id="category-options">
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
            <label className="block text-sm font-semibold text-gray-700 mb-2">Cấp độ</label>
            <select className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none" value={formData.level} onChange={e => setFormData({...formData, level: e.target.value})}>
              <option value="">Chọn cấp độ</option>
              <option value="beginner">Cơ bản (Beginner)</option>
              <option value="intermediate">Trung cấp (Intermediate)</option>
              <option value="advanced">Nâng cao (Advanced)</option>
            </select>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Ngôn ngữ mục tiêu</label>
            <div className="px-4 py-3 bg-green-50 border border-green-100 rounded-xl text-green-800 font-medium flex items-center gap-2">
               🌐 {formData.targetLanguage}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Ngôn ngữ giảng dạy</label>
            <select className="w-full px-4 py-3 border border-gray-200 rounded-xl outline-none" value={formData.teachingLanguage} onChange={e => setFormData({...formData, teachingLanguage: e.target.value})}>
              <option value="Tiếng Việt">Tiếng Việt</option>
              <option value="Tiếng Anh">Tiếng Anh</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Từ khóa (Tags)</label>
          <div className="flex flex-wrap gap-2 p-2 border border-gray-200 rounded-xl">
            {formData.tags.map((tag, idx) => (
              <span key={idx} className="px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full flex items-center gap-1">
                {tag} <button type="button" onClick={() => setFormData({...formData, tags: formData.tags.filter((_, i) => i !== idx)})} className="hover:text-red-500 font-bold ml-1">×</button>
              </span>
            ))}
            <input type="text" placeholder="Thêm từ khóa..." className="outline-none text-sm px-2 py-1 flex-1 min-w-[100px]" value={formData.newTag || ''} onChange={e => setFormData({...formData, newTag: e.target.value})} onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (formData.newTag && formData.newTag.trim()) {
                  setFormData({...formData, tags: [...formData.tags, formData.newTag.trim()], newTag: ''});
                }
              }
            }}/>
          </div>
          <p className="text-xs text-gray-500 mt-1">Nhấn Enter để thêm từ khóa mới.</p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Hình ảnh thu nhỏ (Thumbnail)</label>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            id="thumbnail-upload-input"
            onChange={handleThumbnailUpload}
            disabled={isUploadingThumbnail}
          />
          {formData.thumbnailUrl ? (
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 group aspect-video bg-gray-100 flex items-center justify-center">
              <img src={formData.thumbnailUrl} className="w-full h-full object-cover" alt="Course Thumbnail" />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <label htmlFor="thumbnail-upload-input" className="px-4 py-2 bg-white/90 backdrop-blur hover:bg-white text-[#1f3f2d] text-xs font-bold rounded-xl cursor-pointer transition-colors shadow-md">
                  Thay đổi ảnh
                </label>
                <button
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, thumbnailUrl: '' }))}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition-colors shadow-md"
                >
                  Xóa ảnh
                </button>
              </div>
            </div>
          ) : (
            <label
              htmlFor="thumbnail-upload-input"
              className={`border-2 border-dashed border-green-200 bg-green-50/50 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:bg-green-50 cursor-pointer transition-colors block ${
                isUploadingThumbnail ? 'opacity-50 pointer-events-none' : ''
              }`}
            >
              <ImageIcon size={32} className={`text-green-600 mb-3 ${isUploadingThumbnail ? 'animate-bounce' : ''}`} />
              <p className="text-sm font-semibold text-gray-700">
                {isUploadingThumbnail ? 'Đang tải lên...' : 'Kéo thả hoặc tải lên từ máy'}
              </p>
              <p className="text-xs text-gray-500 mt-1">Khuyên dùng 16:9, tối thiểu 1280x720px</p>
            </label>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Video giới thiệu (Intro Video)</label>
          <div className="border-2 border-dashed border-gray-200 bg-gray-50 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:bg-gray-100 cursor-pointer transition-colors">
            <Video size={32} className="text-gray-400 mb-3" />
            <p className="text-sm font-semibold text-gray-700 mb-2">Tải lên video ngắn giới thiệu khóa học</p>
            <button className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 shadow-sm">Chọn Video</button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Học viên sẽ thấy thế này</label>
          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="h-40 bg-[#1f3f2d] relative flex items-center justify-center overflow-hidden">
               {formData.thumbnailUrl ? (
                 <img src={formData.thumbnailUrl} className="w-full h-full object-cover" alt="Course Preview" />
               ) : (
                 <span className="text-white/50 font-bold text-xl">Course Preview Image</span>
               )}
               <div className="absolute top-3 left-3 flex gap-2">
                 <span className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded uppercase">{formData.level || 'Cơ bản'}</span>
                 <span className="px-2 py-1 bg-white text-gray-800 text-xs font-bold rounded shadow-sm">{formData.category || 'Danh mục'}</span>
               </div>
            </div>
            <div className="p-4 space-y-3">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-3 bg-gray-100 rounded w-full"></div>
              <div className="h-3 bg-gray-100 rounded w-5/6"></div>
              <div className="flex justify-between items-center pt-2">
                <div className="h-6 bg-gray-200 rounded w-1/3"></div>
                <div className="h-6 bg-green-100 rounded w-1/4"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep2 = () => (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm text-gray-500">Design your course structure by adding sections and lessons.</p>
          <button onClick={() => openModal('addSection')} className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 font-bold text-sm rounded-lg hover:bg-green-100 transition-colors">
            <Plus size={16} /> Thêm Section
          </button>
        </div>

        {formData.sections.map((section, idx) => (
          <div key={section.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="flex items-center justify-between p-4 bg-gray-50 border-b border-gray-100">
              <div className="flex items-center gap-3">
                <div className="cursor-grab text-gray-400 hover:text-gray-600">⋮⋮</div>
                <h3 className="font-bold text-gray-900">{section.title}</h3>
                <button onClick={() => openModal('editSection', section.id, null, section.title)} className="text-gray-300 hover:text-green-600 ml-1 opacity-0 group-hover:opacity-100 transition-opacity"><Edit2 size={14}/></button>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleSection(section.id)} className="p-1.5 text-gray-400 hover:text-gray-700 rounded">
                  <ChevronDown size={18} className={`transition-transform ${section.expanded ? 'rotate-180' : ''}`} />
                </button>
                <button onClick={() => handleDeleteSection(section.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded"><Trash2 size={16}/></button>
              </div>
            </div>
            
            {section.expanded && (
              <div className="p-4 space-y-3">
                {section.lessons.map((lesson, lessonIdx) => (
                  <div key={lesson.id} className="flex items-center justify-between p-3 border border-gray-100 rounded-lg hover:border-green-200 transition-colors group">
                    <div className="flex items-start gap-3">
                       <div className="cursor-grab text-gray-300 mt-1 hover:text-gray-500">⋮⋮</div>
                       <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                         lesson.type === 'video' ? 'bg-green-50 text-green-600' :
                         lesson.type === 'reading' ? 'bg-blue-50 text-blue-600' :
                         lesson.type === 'quiz' ? 'bg-purple-50 text-purple-600' : 'bg-orange-50 text-orange-600'
                       }`}>
                         {lesson.type === 'video' ? <Video size={16}/> : lesson.type === 'reading' ? <FileText size={16}/> : <CheckCircle size={16}/>}
                       </div>
                       <div>
                         <p className="text-sm font-bold text-gray-900 leading-tight">{lessonIdx + 1}. {lesson.title}</p>
                         <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                           {lesson.type === 'video' ? '🎥 Video Lesson' : lesson.type === 'reading' ? '📄 Bài đọc' : lesson.type === 'quiz' ? '📝 Quiz' : '📋 Assignment'}
                           {lesson.duration && <span>• {lesson.duration}</span>}
                           {lesson.questions && <span>• {lesson.questions} Questions</span>}
                         </p>
                       </div>
                    </div>
                    <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      {lesson.preview !== undefined && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-500">Xem trước miễn phí</span>
                          <button onClick={() => togglePreview(section.id, lesson.id)} className={`w-8 h-4 rounded-full flex items-center p-0.5 transition-colors ${lesson.preview ? 'bg-green-500 justify-end' : 'bg-gray-200 justify-start'}`}>
                            <div className="w-3 h-3 bg-white rounded-full shadow-sm"></div>
                          </button>
                        </div>
                      )}
                      <button className="text-gray-400 hover:text-[#1f3f2d]" onClick={() => openModal('editLesson', section.id, lesson.id, lesson.title)}><Edit2 size={14}/></button>
                      <button onClick={() => handleDeleteLesson(section.id, lesson.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={14}/></button>
                    </div>
                  </div>
                ))}
                <button onClick={() => openModal('addLesson', section.id)} className="w-full py-2.5 border-2 border-dashed border-gray-200 text-gray-500 text-sm font-bold rounded-lg hover:border-green-300 hover:text-green-700 transition-colors flex items-center justify-center gap-1">
                  <Plus size={16}/> Thêm bài học
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h3 className="font-bold text-gray-900 mb-4">Course Statistics</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center"><span className="text-gray-500">Sections</span><span className="font-bold text-gray-900">{formData.sections.length.toString().padStart(2, '0')}</span></div>
            <div className="flex justify-between items-center"><span className="text-gray-500">Total Lessons</span><span className="font-bold text-gray-900">{formData.sections.reduce((acc, sec) => acc + sec.lessons.length, 0).toString().padStart(2, '0')}</span></div>
            <div className="flex justify-between items-center"><span className="text-gray-500">Est. Duration</span><span className="font-bold text-gray-900">35 mins</span></div>
          </div>
          
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-xs font-bold text-gray-400 uppercase mb-2">STRUCTURE TIP</p>
            <p className="text-sm text-gray-600 italic leading-relaxed">"We recommend at least 5 sections for a comprehensive learning experience."</p>
          </div>
        </div>

        <div className="bg-[#1f3f2d] rounded-2xl p-5 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="relative z-10">
             <div className="flex items-center gap-2 mb-2">
               <BookOpen size={18} className="text-green-300" />
               <span className="font-bold text-sm text-green-100">Curriculum Guide</span>
             </div>
             <p className="text-xs text-green-50 mb-3">Learn how to structure for engagement</p>
             <button className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold backdrop-blur-sm transition-colors">Xem hướng dẫn</button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep3 = () => (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Giá & Cài đặt</h2>
        <p className="text-sm text-gray-500">Finalize your course pricing, certifications, and entry requirements.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          {/* Pricing */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="flex items-center gap-2 font-bold text-gray-900 mb-5">
              <span className="w-6 h-6 rounded-full bg-green-50 text-green-700 flex items-center justify-center"><AlertCircle size={14}/></span>
              Thiết lập giá (Pricing)
            </h3>
            
            <div className="flex p-1 bg-gray-100 rounded-xl mb-5 w-fit">
              <button className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${formData.pricingType === 'free' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setFormData({...formData, pricingType: 'free'})}>Miễn phí</button>
              <button className={`px-6 py-2 rounded-lg text-sm font-bold transition-all ${formData.pricingType === 'paid' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setFormData({...formData, pricingType: 'paid'})}>Có phí</button>
            </div>

            {formData.pricingType === 'paid' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">GIÁ GỐC (VNĐ)</label>
                    <div className="relative">
                      <input type="text" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1f3f2d] pr-12 font-semibold" value={formData.originalPrice} onChange={e => setFormData({...formData, originalPrice: e.target.value})} />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-semibold">VND</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">GIÁ ƯU ĐÃI (VNĐ)</label>
                    <div className="relative">
                      <input type="text" className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#1f3f2d] pr-12 font-semibold" value={formData.discountPrice} onChange={e => setFormData({...formData, discountPrice: e.target.value})} />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-gray-400 font-semibold">VND</span>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">THỜI HẠN ƯU ĐÃI</label>
                  <div className="flex items-center gap-3">
                    <input type="date" className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none text-sm text-gray-600" />
                    <span className="text-gray-400 text-sm">đến</span>
                    <input type="date" className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none text-sm text-gray-600" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="flex items-center gap-2 font-bold text-gray-900 mb-5">
              <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center"><BookOpen size={14}/></span>
              Nội dung chi tiết
            </h3>
            
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Mục tiêu khóa học</h4>
                  <p className="text-[10px] text-gray-400">Học viên sẽ đạt được gì?</p>
                </div>
              </div>
              <div className="space-y-2">
                {formData.objectives.map((obj, i) => (
                  <div key={i} className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm text-gray-700">
                    <span className="flex-1">{obj}</span>
                    <button onClick={() => removeObjective(i)} className="text-gray-300 hover:text-red-500 shrink-0"><Trash2 size={14}/></button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text" value={newObjective}
                    onChange={e => setNewObjective(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addObjective()}
                    placeholder="Thêm mục tiêu mới, nhấn Enter..."
                    className="flex-1 p-3 bg-white border border-dashed border-gray-300 rounded-xl text-sm outline-none focus:border-green-400"
                  />
                  <button onClick={addObjective} className="px-3 py-2 bg-green-50 text-green-700 rounded-xl font-bold text-sm hover:bg-green-100"><Plus size={16}/></button>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h4 className="font-bold text-sm text-gray-900">Yêu cầu tham gia</h4>
                  <p className="text-[10px] text-gray-400">Điều kiện học viên cần có</p>
                </div>
              </div>
              <div className="space-y-2">
                {formData.prerequisites.map((req, i) => (
                  <div key={i} className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-100 rounded-xl text-sm text-gray-700">
                    <span className="flex-1">{req}</span>
                    <button onClick={() => removePrerequisite(i)} className="text-gray-300 hover:text-red-500 shrink-0"><Trash2 size={14}/></button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text" value={newPrerequisite}
                    onChange={e => setNewPrerequisite(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addPrerequisite()}
                    placeholder="Thêm yêu cầu mới, nhấn Enter..."
                    className="flex-1 p-3 bg-white border border-dashed border-gray-300 rounded-xl text-sm outline-none focus:border-green-400"
                  />
                  <button onClick={addPrerequisite} className="px-3 py-2 bg-green-50 text-green-700 rounded-xl font-bold text-sm hover:bg-green-100"><Plus size={16}/></button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Certificate */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
             <div className="flex items-center justify-between mb-4">
               <div className="flex items-center gap-2">
                 <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center"><CheckCircle size={16}/></div>
                 <div>
                   <h4 className="font-bold text-gray-900 text-sm">Cấp chứng chỉ</h4>
                   <p className="text-[10px] text-gray-400">Course Completion Certificate</p>
                 </div>
               </div>
               <div className={`w-10 h-5 rounded-full flex items-center p-0.5 cursor-pointer transition-colors ${formData.certificate ? 'bg-[#1f3f2d] justify-end' : 'bg-gray-200 justify-start'}`} onClick={() => setFormData({...formData, certificate: !formData.certificate})}>
                 <div className="w-4 h-4 bg-white rounded-full shadow-sm"></div>
               </div>
             </div>
             
             {formData.certificate && (
               <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 relative overflow-hidden group">
                 <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-10">
                   <button className="px-4 py-2 bg-white text-gray-900 font-bold text-xs rounded-lg">Tùy chỉnh mẫu chứng chỉ</button>
                 </div>
                 <div className="aspect-[1.4] bg-gradient-to-br from-[#1f3f2d] to-[#10B981] rounded-lg p-4 text-center flex flex-col items-center justify-center text-white relative shadow-inner">
                    <h5 className="font-serif text-lg tracking-widest text-green-100 opacity-60 mb-2">CERTIFICATE</h5>
                    <div className="w-10 h-10 bg-yellow-400 rounded-full flex items-center justify-center mb-2 shadow-lg">
                      <Star size={20} className="text-yellow-600" fill="currentColor"/>
                    </div>
                    <p className="text-[10px] uppercase tracking-widest text-green-200 font-bold">PREVIEW TEMPLATE</p>
                 </div>
               </div>
             )}
          </div>

          {/* Preview Card Mini */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="bg-[#10B981] px-5 py-3 text-white">
              <h4 className="font-bold text-sm">Xem trước thẻ khóa học</h4>
            </div>
            <div className="p-6 bg-gray-50 flex justify-center">
               <div className="w-64 bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
                 <div className="h-32 bg-gray-200 relative">
                   <img src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80" alt="Preview" className="w-full h-full object-cover"/>
                   <span className="absolute top-2 left-2 bg-[#10B981] text-white text-[10px] font-bold px-2 py-0.5 rounded">BUSINESS</span>
                 </div>
                 <div className="p-4">
                   <h5 className="font-bold text-gray-900 text-sm leading-tight mb-2">English for Global Business: Master Negotiations</h5>
                   <div className="flex items-center gap-1 mb-3">
                     <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className="w-0 h-full bg-[#10B981]"></div></div>
                     <span className="text-[10px] text-gray-400 font-bold">0%</span>
                   </div>
                   <div className="flex items-end justify-between mt-4 pt-4 border-t border-gray-50">
                     <div>
                       <p className="text-base font-black text-[#1f3f2d]">{parseInt(formData.discountPrice).toLocaleString('vi-VN')} VND</p>
                       <p className="text-[10px] text-gray-400 line-through">{parseInt(formData.originalPrice).toLocaleString('vi-VN')} VND</p>
                     </div>
                     <BookOpen size={16} className="text-gray-300"/>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Xem trước & Xuất bản</h2>
        <p className="text-sm text-gray-500">Kiểm tra lại tất cả thông tin khóa học của bạn trước khi đưa lên hệ thống chính thức.</p>
      </div>

      {/* Quick Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
          <p className="text-2xl font-black text-[#1f3f2d]">{formData.sections.length}</p>
          <p className="text-xs text-gray-500 font-semibold mt-1">Chương học</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
          <p className="text-2xl font-black text-blue-600">{formData.sections.reduce((a,s)=>a+s.lessons.length,0)}</p>
          <p className="text-xs text-gray-500 font-semibold mt-1">Bài học</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
          <p className="text-2xl font-black text-orange-600">{formData.pricingType === 'free' ? 'Miễn phí' : `${parseInt(formData.discountPrice||formData.originalPrice||0).toLocaleString('vi-VN')}đ`}</p>
          <p className="text-xs text-gray-500 font-semibold mt-1">Giá bán</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm text-center">
          <p className="text-2xl font-black text-purple-600">{formData.certificate ? '✓' : '✗'}</p>
          <p className="text-xs text-gray-500 font-semibold mt-1">Chứng chỉ</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Left: Course info */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-3">Thông tin khóa học</h3>
          <div>
            <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Tiêu đề</p>
            <p className="font-bold text-gray-900">{formData.title || <span className="text-red-400 font-normal italic">Chưa nhập</span>}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Mô tả ngắn</p>
            <p className="text-sm text-gray-600">{formData.shortDescription || <span className="text-gray-300 italic">Chưa nhập</span>}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Danh mục</p>
              <p className="text-sm font-semibold text-gray-700">{formData.category || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 font-semibold uppercase mb-1">Cấp độ</p>
              <p className="text-sm font-semibold text-gray-700 capitalize">{formData.level || '—'}</p>
            </div>
          </div>
          {formData.tags.length > 0 && (
            <div>
              <p className="text-xs text-gray-400 font-semibold uppercase mb-2">Tags</p>
              <div className="flex flex-wrap gap-1">{formData.tags.map((t,i)=><span key={i} className="px-2 py-0.5 bg-green-50 text-green-700 text-xs font-bold rounded-full">{t}</span>)}</div>
            </div>
          )}
        </div>

        {/* Right: Objectives & Prerequisites */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-3">Mục tiêu ({formData.objectives.length})</h3>
            {formData.objectives.length === 0
              ? <p className="text-sm text-gray-400 italic">Chưa có mục tiêu nào.</p>
              : <ul className="space-y-2">{formData.objectives.map((o,i)=><li key={i} className="flex items-start gap-2 text-sm text-gray-700"><CheckCircle size={14} className="text-green-500 shrink-0 mt-0.5"/>{o}</li>)}</ul>
            }
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="font-bold text-gray-900 mb-3">Yêu cầu ({formData.prerequisites.length})</h3>
            {formData.prerequisites.length === 0
              ? <p className="text-sm text-gray-400 italic">Chưa có yêu cầu nào.</p>
              : <ul className="space-y-2">{formData.prerequisites.map((r,i)=><li key={i} className="flex items-start gap-2 text-sm text-gray-700"><AlertCircle size={14} className="text-orange-400 shrink-0 mt-0.5"/>{r}</li>)}</ul>
            }
          </div>
        </div>
      </div>

      {/* Completion checklist */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
        <h3 className="font-bold text-gray-900 mb-4">Trạng thái hoàn thiện</h3>
        <div className="space-y-3">
          {[
            { label: 'Tiêu đề khóa học', ok: !!formData.title },
            { label: 'Mô tả ngắn', ok: !!formData.shortDescription },
            { label: 'Danh mục & Cấp độ', ok: !!(formData.category && formData.level) },
            { label: `Cấu trúc bài học (${formData.sections.length} chương, ${formData.sections.reduce((a,s)=>a+s.lessons.length,0)} bài)`, ok: formData.sections.length > 0 },
            { label: 'Giá khóa học', ok: formData.pricingType === 'free' || !!formData.originalPrice },
            { label: `Mục tiêu (${formData.objectives.length})`, ok: formData.objectives.length > 0 },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between text-sm">
              <div className={`flex items-center gap-2 font-semibold ${item.ok ? 'text-green-600' : 'text-red-400'}`}>
                {item.ok ? <CheckCircle size={16}/> : <AlertCircle size={16}/>} {item.label}
              </div>
              <span className={`text-xs font-bold ${item.ok ? 'text-green-500' : 'text-red-400'}`}>{item.ok ? 'Hoàn tất' : 'Cần bổ sung'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex gap-3 items-start">
        <AlertCircle size={20} className="text-green-600 shrink-0 mt-0.5"/>
        <div>
          <p className="font-bold text-green-800 text-sm mb-1">Ghi chú quan trọng</p>
          <p className="text-xs text-green-700 leading-relaxed">Khi nhấn "Gửi duyệt", đội ngũ EduLingo sẽ kiểm tra nội dung trong 24-48 giờ. "Lưu nháp" giúp bạn tiếp tục chỉnh sửa sau.</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f7f5] pb-20">
      <div className="bg-white border-b border-gray-100 px-6 py-5 sticky top-16 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-[#1f3f2d]">Tạo khóa học mới</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Custom Modal */}
        {modalState.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 w-[400px] max-w-[90%]">
              <h3 className="text-lg font-bold text-gray-900 mb-4">
                {modalState.type === 'addSection' ? 'Thêm phần học mới' : 
                 modalState.type === 'addLesson' ? 'Thêm bài học mới' : 
                 modalState.type === 'editSection' ? 'Đổi tên phần học' : 'Đổi tên bài học'}
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tiêu đề</label>
                  <input 
                    type="text" autoFocus
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#1f3f2d]/20 focus:border-[#1f3f2d] outline-none"
                    placeholder="Nhập tiêu đề tại đây..."
                    value={modalState.value}
                    onChange={(e) => setModalState({...modalState, value: e.target.value})}
                    onKeyDown={(e) => { if(e.key === 'Enter') handleModalSubmit(); }}
                  />
                </div>

                {modalState.type === 'addLesson' && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">Loại bài học</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button onClick={() => setModalState({...modalState, subValue: 'video'})} className={`flex items-center gap-2 p-2 border rounded-xl text-sm font-medium transition-colors ${modalState.subValue === 'video' ? 'bg-green-50 border-green-500 text-green-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}><Video size={16}/> Video</button>
                      <button onClick={() => setModalState({...modalState, subValue: 'reading'})} className={`flex items-center gap-2 p-2 border rounded-xl text-sm font-medium transition-colors ${modalState.subValue === 'reading' ? 'bg-blue-50 border-blue-500 text-blue-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}><FileText size={16}/> Bài đọc</button>
                      <button onClick={() => setModalState({...modalState, subValue: 'quiz'})} className={`flex items-center gap-2 p-2 border rounded-xl text-sm font-medium transition-colors ${modalState.subValue === 'quiz' ? 'bg-purple-50 border-purple-500 text-purple-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}><CheckCircle size={16}/> Quiz</button>
                      <button onClick={() => setModalState({...modalState, subValue: 'assignment'})} className={`flex items-center gap-2 p-2 border rounded-xl text-sm font-medium transition-colors ${modalState.subValue === 'assignment' ? 'bg-orange-50 border-orange-500 text-orange-700' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}><BookOpen size={16}/> Assignment</button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 mt-6">
                <button onClick={closeModal} className="px-4 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100 rounded-xl transition-colors">Hủy</button>
                <button onClick={handleModalSubmit} className="px-5 py-2 text-sm font-bold text-white bg-[#1f3f2d] hover:bg-[#152a1e] rounded-xl transition-colors shadow-sm">Xác nhận</button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-6">
          {renderStepper()}
          
          <div className="mt-8">
            {currentStep === 1 && renderStep1()}
            {currentStep === 2 && renderStep2()}
            {currentStep === 3 && renderStep3()}
            {currentStep === 4 && renderStep4()}
          </div>
        </div>

        {/* Navigation Bar */}
        <div className="flex items-center justify-between bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
          <button
            onClick={() => currentStep === 1 ? navigate('/teacher/courses') : handlePrev()}
            disabled={isPublishing}
            className="px-6 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {currentStep === 1 ? 'Hủy bỏ' : '← Quay lại Bước ' + (currentStep - 1)}
          </button>
          
          {currentStep === 4 ? (
            <div className="flex gap-2">
              <button
                onClick={() => handlePublish('draft')}
                disabled={isPublishing}
                className="px-6 py-2.5 bg-gray-100 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                {isPublishing ? 'Đang lưu...' : 'Lưu nháp'}
              </button>
              <button
                onClick={() => handlePublish('submit')}
                disabled={isPublishing}
                className="px-8 py-2.5 bg-[#1f3f2d] text-white text-sm font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-lg shadow-green-900/20 flex items-center gap-2 disabled:opacity-50"
              >
                {isPublishing ? 'Đang xử lý...' : '🚀 Xuất bản ngay (Gửi duyệt)'}
              </button>
            </div>
          ) : (
            <button
              onClick={handleNext}
              className="px-8 py-2.5 bg-[#1f3f2d] text-white text-sm font-bold rounded-xl hover:bg-[#152a1e] transition-colors shadow-lg shadow-green-900/20 flex items-center gap-2"
            >
              Tiếp tục →
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherCreateCourse;
