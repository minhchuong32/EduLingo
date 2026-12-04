import React, { useState } from 'react';
import { Trash2, Copy, Plus, Settings, Clock, Star, RotateCcw } from 'lucide-react';

import { createLesson, updateLesson, uploadDocumentAPI } from '../../../services/api';
import { toast } from '../../../components/common/Toast';

const AddQuizForm = ({ courseId, sections = [], initialData, onCancel, onSave }) => {
  const initialDesc = initialData?.description ? (() => { try { return JSON.parse(initialData.description); } catch(e) { return {}; } })() : {};
  const [title, setTitle] = useState(initialData?.title || '');
  const [targetSectionId, setTargetSectionId] = useState('');
  const [prerequisiteLessonId, setPrerequisiteLessonId] = useState(initialDesc.settings?.prerequisiteLessonId || '');
  const [questions, setQuestions] = useState(initialDesc.questions || [{ questionText: '', options: ['Option A', 'Option B', 'Option C', 'Option D'], correctAnswer: 0, explanation: '' }]);
  const [timeLimit, setTimeLimit] = useState(initialDesc.settings?.timeLimit?.toString() || '60');
  const [passScore, setPassScore] = useState(initialDesc.settings?.passScore?.toString() || '50');
  const [maxRetries, setMaxRetries] = useState(initialDesc.settings?.maxRetries?.toString() || '1');
  const [shuffleQuestions, setShuffleQuestions] = useState(initialDesc.settings?.shuffleQuestions ?? false);
  const [showAnswers, setShowAnswers] = useState(initialDesc.settings?.showAnswers ?? true);
  const [deadline, setDeadline] = useState(initialDesc.settings?.deadline || '');
  const [attachmentUrl, setAttachmentUrl] = useState(initialDesc.settings?.attachmentUrl || '');
  const [isUploading, setIsUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = React.useRef(null);

  const handleFileUpload = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploading(true);
      try {
        const res = await uploadDocumentAPI(file);
        setAttachmentUrl(res.url);
      } catch (err) {
        toast.error(err.message || 'Lỗi khi tải tài liệu');
      } finally {
        setIsUploading(false);
      }
    }
  };

  const handleSave = async () => {
    if (!title.trim()) return toast.warning('Vui lòng nhập tên bài kiểm tra!');
    setSaving(true);
    
    try {
      const payload = {
        title,
        type: 'quiz', // Save as quiz type
        description: JSON.stringify({
          isExercise: false,
          subType: 'quiz',
          settings: {
            timeLimit: parseInt(timeLimit) || 60,
            passScore: parseInt(passScore) || 50,
            maxRetries: parseInt(maxRetries) || 1,
            shuffleQuestions,
            showAnswers,
            deadline,
            attachmentUrl,
            prerequisiteLessonId: prerequisiteLessonId || null
          },
          questions
        }),
        isFree: false,
        targetSectionId: targetSectionId || undefined
      };

      if (initialData?._id) {
        await updateLesson(initialData._id, payload);
      } else {
        await createLesson(courseId, payload);
      }
      onSave(); // this will refresh and switch tab in TeacherCourseDetail
    } catch (err) {
      toast.error(err.message || 'Lỗi khi lưu bài kiểm tra');
    } finally {
      setSaving(false);
    }
  };

  const addQuestion = () => {
    setQuestions([...questions, { questionText: '', options: ['Option A', 'Option B', 'Option C', 'Option D'], correctAnswer: 0, explanation: '' }]);
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <div className="mb-6">
        <button onClick={onCancel} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-bold transition-colors">
          <span className="text-xl">←</span> {initialData ? 'Chỉnh sửa bài kiểm tra' : 'Thêm bài kiểm tra mới'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Tiêu đề bài kiểm tra</label>
            <input 
              type="text" 
              placeholder="Ví dụ: Final Mock Test - Reading Skills" 
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] outline-none transition-all text-sm"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            
            {!initialData && sections.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Thuộc chương (Tùy chọn)</label>
                <select 
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] outline-none transition-all text-sm appearance-none bg-gray-50"
                  value={targetSectionId}
                  onChange={(e) => setTargetSectionId(e.target.value)}
                >
                  <option value="">-- Đặt ở cuối khóa học (Không chọn chương) --</option>
                  {sections.map(sec => (
                    <option key={sec.id} value={sec.id}>{sec.title}</option>
                  ))}
                </select>
              </div>
            )}

            {sections.length > 0 && (
              <div className="mt-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Điều kiện mở khóa (Tùy chọn)</label>
                <select 
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] outline-none transition-all text-sm appearance-none bg-gray-50"
                  value={prerequisiteLessonId}
                  onChange={(e) => setPrerequisiteLessonId(e.target.value)}
                >
                  <option value="">-- Không yêu cầu (Luôn mở khóa) --</option>
                  {sections.map(sec => {
                    const validLessons = (sec.lessons || []).filter(l => l.type !== 'quiz');
                    if (validLessons.length === 0) return null;
                    return (
                      <optgroup key={`opt-${sec.id}`} label={sec.title}>
                        {validLessons.map(l => (
                          <option key={l.id} value={l.id}>Sau khi hoàn thành: {l.title}</option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          {questions.map((q, index) => (
            <div key={index} className="bg-white rounded-2xl shadow-sm border border-[#10B981] overflow-hidden">
              <div className="flex items-center justify-between p-3 bg-[#e8f5ec] border-b border-[#10B981]">
                <span className="text-xs font-bold text-[#10B981]">CÂU HỎI {index + 1}</span>
                <div className="flex gap-2 text-[#ef4444]">
                  <button onClick={() => setQuestions(questions.filter((_, i) => i !== index))} className="hover:text-red-700"><Trash2 size={16}/></button>
                </div>
              </div>
              <div className="p-5 space-y-5">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">NỘI DUNG CÂU HỎI</label>
                  <textarea 
                    placeholder="Nhập câu hỏi trắc nghiệm tại đây..." 
                    rows={3} 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-[#10B981] outline-none resize-none text-sm"
                    value={q.questionText}
                    onChange={(e) => {
                      const newQ = [...questions];
                      newQ[index].questionText = e.target.value;
                      setQuestions(newQ);
                    }}
                  />
                </div>
                
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">CÁC PHƯƠNG ÁN TRẢ LỜI</label>
                  <div className="space-y-3">
                    {q.options.map((opt, optIndex) => (
                      <div key={optIndex} className="flex items-center gap-3">
                        <div 
                          className={`w-5 h-5 rounded-full border-2 cursor-pointer ${q.correctAnswer === optIndex ? 'border-4 border-[#10B981] bg-white' : 'border-gray-300'}`}
                          onClick={() => {
                            const newQ = [...questions];
                            newQ[index].correctAnswer = optIndex;
                            setQuestions(newQ);
                          }}
                        ></div>
                        <div className="w-10 text-center font-bold text-gray-500">{String.fromCharCode(65 + optIndex)}.</div>
                        <input 
                          type="text" 
                          placeholder={`Lựa chọn ${String.fromCharCode(65 + optIndex)}`} 
                          className={`flex-1 px-4 py-2 border rounded-lg text-sm outline-none ${q.correctAnswer === optIndex ? 'border-[#10B981] bg-[#e8f5ec] text-[#10B981] font-medium' : 'border-gray-200 bg-gray-50'}`}
                          value={opt}
                          onChange={(e) => {
                            const newQ = [...questions];
                            newQ[index].options[optIndex] = e.target.value;
                            setQuestions(newQ);
                          }}
                        />
                        <button onClick={() => {
                            const newQ = [...questions];
                            newQ[index].options.splice(optIndex, 1);
                            setQuestions(newQ);
                          }} className="text-gray-400 hover:text-red-500 shrink-0">
                          <Trash2 size={16}/>
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={() => {
                        const newQ = [...questions];
                        newQ[index].options.push(`Lựa chọn mới`);
                        setQuestions(newQ);
                      }}
                      className="w-full py-2.5 border border-dashed border-gray-300 text-gray-500 text-sm rounded-lg hover:border-[#10B981] hover:text-[#10B981] transition-colors"
                    >
                      + Thêm phương án
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">GIẢI THÍCH ĐÁP ÁN</label>
                  <textarea 
                    placeholder="Giải thích tại sao đáp án này đúng..." 
                    rows={2} 
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none resize-none text-sm text-gray-600 italic"
                    value={q.explanation}
                    onChange={(e) => {
                      const newQ = [...questions];
                      newQ[index].explanation = e.target.value;
                      setQuestions(newQ);
                    }}
                  />
                </div>
              </div>
            </div>
          ))}

          <button onClick={addQuestion} className="w-full py-5 border-2 border-dashed border-gray-200 text-gray-600 text-sm font-bold rounded-2xl hover:border-[#10B981] hover:text-[#10B981] hover:bg-green-50 transition-colors flex flex-col items-center justify-center gap-2">
            <Plus size={24}/> Thêm câu hỏi mới
          </button>
        </div>

        {/* Right Column (Aside) */}
        <div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h3 className="flex items-center gap-2 font-bold text-gray-900 mb-5">
              <Settings size={18} className="text-[#10B981]"/> Cấu hình
            </h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">Thời gian làm bài (phút)</label>
                <div className="relative">
                  <input type="text" value={timeLimit} onChange={e => setTimeLimit(e.target.value)} className="w-full px-3 py-2.5 bg-[#f5f7f5] border border-gray-100 rounded-lg text-sm font-semibold outline-none" />
                  <Clock size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">Điểm đạt (%)</label>
                <div className="relative">
                  <input type="text" value={passScore} onChange={e => setPassScore(e.target.value)} className="w-full px-3 py-2.5 bg-[#f5f7f5] border border-gray-100 rounded-lg text-sm font-semibold outline-none" />
                  <Star size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">Hạn chót làm bài</label>
                <div className="relative">
                  <input type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full px-3 py-2.5 bg-[#f5f7f5] border border-gray-100 rounded-lg text-sm font-semibold outline-none text-gray-600" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">Số lần làm lại tối đa</label>
                <div className="relative">
                  <input type="text" value={maxRetries} onChange={e => setMaxRetries(e.target.value)} className="w-full px-3 py-2.5 bg-[#f5f7f5] border border-gray-100 rounded-lg text-sm font-semibold outline-none" />
                  <RotateCcw size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-700 mb-0.5">Trộn câu hỏi</p>
                    <p className="text-[10px] text-gray-400">Xáo trộn thứ tự các câu</p>
                  </div>
                  <div onClick={() => setShuffleQuestions(!shuffleQuestions)} className={`w-10 h-5 rounded-full relative cursor-pointer ${shuffleQuestions ? 'bg-[#10B981]' : 'bg-gray-200'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${shuffleQuestions ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-700 mb-0.5">Xem kết quả ngay</p>
                    <p className="text-[10px] text-gray-400">Hiện thi đáp án sau khi nộp</p>
                  </div>
                  <div onClick={() => setShowAnswers(!showAnswers)} className={`w-10 h-5 rounded-full relative cursor-pointer ${showAnswers ? 'bg-[#10B981]' : 'bg-gray-200'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${showAnswers ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 mt-4">
                <label className="block text-xs font-semibold text-gray-700 mb-2">Tài liệu đính kèm (PDF/DOC)</label>
                <div 
                  className="border-2 border-dashed border-gray-200 bg-[#f5f7f5] rounded-xl p-4 flex flex-col items-center justify-center text-center hover:bg-gray-100 cursor-pointer transition-colors relative"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input 
                    type="file" 
                    className="hidden" 
                    ref={fileInputRef}
                    accept=".pdf,.doc,.docx"
                    onChange={handleFileUpload}
                  />
                  {isUploading ? (
                    <div className="text-xs text-green-600 font-bold">Đang tải lên...</div>
                  ) : attachmentUrl ? (
                    <div className="text-xs text-green-600 font-bold break-all">
                      <a href={attachmentUrl} target="_blank" rel="noreferrer" className="underline block mb-1">
                        {(() => {
                          const fName = attachmentUrl.split('/').pop();
                          try { return decodeURIComponent(fName); } catch(e) { return fName || 'Tài liệu đã tải lên'; }
                        })()}
                      </a>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-gray-500 mb-1 font-semibold">Tải lên tài liệu</p>
                    </>
                  )}
                </div>
                {attachmentUrl && (
                  <button 
                    type="button"
                    onClick={() => setAttachmentUrl('')} 
                    className="mt-2 text-xs text-red-500 hover:underline font-semibold"
                  >
                    Xóa tài liệu
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 z-50">
        <div className="max-w-6xl mx-auto flex justify-end gap-3">
          <button onClick={onCancel} className="px-6 py-2.5 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-50 underline">Hủy bỏ</button>
          <button 
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-2.5 bg-[#1f3f2d] text-white rounded-xl text-sm font-bold hover:bg-[#152a1e] shadow-lg shadow-green-900/20 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : (initialData ? 'Cập nhật bài kiểm tra' : 'Xuất bản bài kiểm tra')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddQuizForm;
