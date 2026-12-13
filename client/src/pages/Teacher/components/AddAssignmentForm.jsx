import React, { useState } from 'react';
import { Bold, Italic, List, Link as LinkIcon, UploadCloud, Plus, Trash2, Calendar } from 'lucide-react';

import { createLesson, updateLesson, uploadDocumentAPI } from '../../../services/api';
import { toast } from '../../../utils/toast';

const AddAssignmentForm = ({ courseId, sections = [], initialData, onCancel, onSave }) => {
  const initialDesc = initialData?.description ? (() => { try { return JSON.parse(initialData.description); } catch { return {}; } })() : {};
  const [activeTab, setActiveTab] = useState(initialDesc.subType || 'essay'); // 'quiz' or 'essay'
  const [title, setTitle] = useState(initialData?.title || '');
  const [targetSectionId, setTargetSectionId] = useState('');
  const [prerequisiteLessonId, setPrerequisiteLessonId] = useState(initialDesc.settings?.prerequisiteLessonId || '');
  const [instructions, setInstructions] = useState(initialDesc.instructions || '');
  const [questions, setQuestions] = useState(initialDesc.questions || [{ questionText: '', options: ['Option A', 'Option B'], correctAnswer: 0, explanation: '' }]);
  const [deadline, setDeadline] = useState(initialDesc.settings?.deadline || '');
  const [maxScore, setMaxScore] = useState(initialDesc.settings?.maxScore?.toString() || '10');
  const [timeLimit, setTimeLimit] = useState(initialDesc.settings?.timeLimit?.toString() || '60');
  const [maxRetries, setMaxRetries] = useState(initialDesc.settings?.maxRetries?.toString() || '1 lần');
  const [shuffleQuestions, setShuffleQuestions] = useState(initialDesc.settings?.shuffleQuestions ?? false);
  const [showAnswers, setShowAnswers] = useState(initialDesc.settings?.showAnswers ?? true);
  const [attachmentUrl, setAttachmentUrl] = useState(initialDesc.settings?.attachmentUrl || '');
  const [isUploading, setIsUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const fileInputRef = React.useRef(null);

  const handleSave = async () => {
    if (!title.trim()) return toast.warning('Vui lòng nhập tên bài tập!');
    setSaving(true);
    
    try {
      const payload = {
        title,
        type: 'quiz', // Save as quiz type
        description: JSON.stringify({
          isExercise: true,
          subType: activeTab,
          instructions: activeTab === 'essay' ? instructions : undefined,
          questions: activeTab === 'quiz' ? questions : undefined,
          settings: {
            deadline,
            maxScore: parseInt(maxScore) || 10,
            timeLimit: parseInt(timeLimit) || 60,
            maxRetries,
            shuffleQuestions,
            showAnswers,
            attachmentUrl,
            prerequisiteLessonId: prerequisiteLessonId || null
        }
      }),
        isFree: false,
        targetSectionId: targetSectionId || undefined
      };

      if (initialData?._id) {
        await updateLesson(initialData._id, payload);
      } else {
        await createLesson(courseId, payload);
      }
      onSave('exercises');
    } catch (err) {
      toast.error(err.message || 'Lỗi khi lưu bài tập');
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploading(true);
      const res = await uploadDocumentAPI(file);
      setAttachmentUrl(res.url);
      toast.success('Tải lên tài liệu thành công!');
    } catch (err) {
      toast.error(err.message || 'Lỗi khi tải tài liệu lên');
    } finally {
      setIsUploading(false);
    }
  };

  const addQuestion = () => {
    setQuestions([...questions, { questionText: '', options: ['Option A', 'Option B'], correctAnswer: 0, explanation: '' }]);
  };

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <div className="mb-6">
        <button type="button" onClick={onCancel} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 font-bold transition-colors">
          <span className="text-xl">←</span> {initialData ? 'Chỉnh sửa bài tập' : 'Thêm bài tập mới'}
        </button>
      </div>

      {/* Sub Tabs */}
      <div className="grid grid-cols-2 sm:flex gap-2 mb-6 sm:mb-8 bg-white p-1.5 rounded-xl border border-gray-200 w-full sm:w-fit mx-auto">
        <button 
          type="button"
          onClick={() => setActiveTab('quiz')}
          className={`px-4 sm:px-12 py-2.5 sm:py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'quiz' ? 'bg-[#e8f5ec] text-[#1f3f2d]' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <List size={16}/> Trắc nghiệm
        </button>
        <button 
          type="button"
          onClick={() => setActiveTab('essay')}
          className={`px-4 sm:px-12 py-2.5 sm:py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'essay' ? 'bg-[#e8f5ec] text-[#1f3f2d]' : 'text-gray-500 hover:text-gray-700'}`}
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg> 
          Tự luận
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Tên bài tập</label>
              <input 
                type="text" 
                placeholder={activeTab === 'essay' ? "Ví dụ: Essay Analysis - Unit 4" : "Ví dụ: Kiểm tra giữa kỳ 1 - Advanced Grammar"} 
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] outline-none transition-all text-sm font-semibold"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {!initialData && sections.length > 0 && (
              <div>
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
              <div>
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

          {activeTab === 'essay' ? (
            <>
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Hướng dẫn</label>
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <div className="bg-gray-50 border-b border-gray-200 p-2 flex gap-1">
                    <button type="button" className="p-1.5 hover:bg-gray-200 rounded text-gray-700"><Bold size={14}/></button>
                    <button type="button" className="p-1.5 hover:bg-gray-200 rounded text-gray-700"><Italic size={14}/></button>
                    <button type="button" className="p-1.5 hover:bg-gray-200 rounded text-gray-700"><List size={14}/></button>
                    <button type="button" className="p-1.5 hover:bg-gray-200 rounded text-gray-700"><LinkIcon size={14}/></button>
                  </div>
                  <textarea 
                    placeholder="Hướng dẫn học viên thực hiện bài tập này..." 
                    rows={6} 
                    className="w-full px-4 py-4 outline-none resize-none text-sm"
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </div>
              </div>

            </>
          ) : (
            <>
              {/* Quiz Builder for Assignment */}
              {questions.map((q, index) => (
                <div key={index} className="bg-white rounded-2xl shadow-sm border border-green-200 overflow-hidden mb-6">
                  <div className="flex items-center justify-between p-3 bg-green-50 border-b border-green-100">
                    <span className="text-xs font-bold text-green-700">CÂU HỎI {index + 1}</span>
                    <div className="flex gap-2 text-gray-400">
                      <button type="button" onClick={() => setQuestions(questions.filter((_, i) => i !== index))} className="hover:text-red-600"><Trash2 size={16}/></button>
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    <textarea 
                      placeholder="Nhập câu hỏi của bạn tại đây..." 
                      rows={2} 
                      className="w-full px-4 py-3 bg-gray-50 border border-transparent rounded-xl focus:bg-white focus:border-green-300 outline-none resize-none text-sm"
                      value={q.questionText}
                      onChange={(e) => {
                        const newQ = [...questions];
                        newQ[index].questionText = e.target.value;
                        setQuestions(newQ);
                      }}
                    />
                    
                    <div className="grid grid-cols-2 gap-3">
                      {q.options.map((opt, optIndex) => (
                        <div key={optIndex} className="relative">
                          <div 
                            className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 cursor-pointer ${q.correctAnswer === optIndex ? 'border-4 border-green-500 bg-white' : 'border-gray-300'}`}
                            onClick={() => {
                              const newQ = [...questions];
                              newQ[index].correctAnswer = optIndex;
                              setQuestions(newQ);
                            }}
                          ></div>
                          <input 
                            type="text" 
                            placeholder={`Option ${optIndex + 1}`} 
                            className={`w-full pl-10 pr-4 py-2.5 border rounded-lg text-sm outline-none ${q.correctAnswer === optIndex ? 'border-green-300 bg-green-50 text-green-800 font-medium' : 'border-gray-200'}`}
                            value={opt}
                            onChange={(e) => {
                              const newQ = [...questions];
                              newQ[index].options[optIndex] = e.target.value;
                              setQuestions(newQ);
                            }}
                          />
                        </div>
                      ))}
                      <button 
                        onClick={() => {
                          const newQ = [...questions];
                          newQ[index].options.push(`Option ${newQ[index].options.length + 1}`);
                          setQuestions(newQ);
                        }}
                        className="w-full py-2.5 border border-dashed border-gray-300 text-gray-500 text-sm rounded-lg hover:border-green-300 hover:text-green-600 transition-colors"
                      >
                        + Thêm phương án
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Lời giải thích</label>
                      <textarea 
                        placeholder="Giải thích tại sao đáp án này đúng..." 
                        rows={1} 
                        className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg outline-none resize-none text-gray-500 italic"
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

              <button type="button" onClick={addQuestion} className="w-full py-4 border-2 border-dashed border-gray-200 text-gray-500 text-sm font-bold rounded-2xl hover:border-green-300 hover:text-green-700 transition-colors flex flex-col items-center justify-center gap-2">
                <Plus size={20}/> Thêm câu hỏi mới
              </button>
            </>
          )}
        </div>

        {/* Right Column (Aside) */}
        <div>
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h3 className="text-xs font-bold text-green-700 uppercase tracking-wider mb-5">Cấu hình bài tập</h3>
            
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Hạn chót nộp bài</label>
                <div className="relative">
                  <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
                  <input type="datetime-local" placeholder="mm/dd/yyyy, --:-- --" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full pl-9 pr-3 py-2.5 bg-gray-50 border border-gray-100 rounded-lg text-sm outline-none focus:border-green-300" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Thang điểm</label>
                  <div className="relative">
                    <input type="text" value={maxScore} onChange={e => setMaxScore(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-lg text-sm outline-none text-center" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">điểm</span>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">Thời gian làm bài</label>
                  <div className="relative">
                    <input type="text" value={timeLimit} onChange={e => setTimeLimit(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-lg text-sm outline-none text-center" />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">Phút</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Số lần làm lại tối đa</label>
                <select value={maxRetries} onChange={e => setMaxRetries(e.target.value)} className="w-full px-3 py-2.5 bg-gray-50 border border-gray-100 rounded-lg text-sm outline-none appearance-none">
                  <option value="1 lần">1 lần</option>
                  <option value="2 lần">2 lần</option>
                  <option value="Không giới hạn">Không giới hạn</option>
                </select>
              </div>

              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Trộn câu hỏi</span>
                  <div onClick={() => setShuffleQuestions(!shuffleQuestions)} className={`w-10 h-5 rounded-full relative cursor-pointer ${shuffleQuestions ? 'bg-[#10B981]' : 'bg-gray-200'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${shuffleQuestions ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Hiện đáp án sau khi nộp</span>
                  <div onClick={() => setShowAnswers(!showAnswers)} className={`w-10 h-5 rounded-full relative cursor-pointer ${showAnswers ? 'bg-[#10B981]' : 'bg-gray-200'}`}>
                    <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${showAnswers ? 'right-0.5' : 'left-0.5'}`}></div>
                  </div>
                </div>
              </div>
              
              <div className="pt-4 border-t border-gray-100 mt-4">
                <label className="block text-xs font-semibold text-gray-700 mb-2">Tài liệu đính kèm (PDF/DOC)</label>
                <div 
                  className="border-2 border-dashed border-gray-200 bg-gray-50 rounded-xl p-4 flex flex-col items-center justify-center text-center hover:bg-gray-100 cursor-pointer transition-colors relative"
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
                          try { return decodeURIComponent(fName); } catch { return fName || 'Tài liệu đã tải lên'; }
                        })()}
                      </a>
                    </div>
                  ) : (
                    <>
                      <UploadCloud size={24} className="text-green-600 mb-2" />
                      <p className="text-xs text-gray-700 mb-1 font-semibold">Tải lên tài liệu</p>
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
          <button type="button" onClick={onCancel} className="px-6 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-bold hover:bg-gray-50">Hủy bỏ</button>
          <button 
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-8 py-2.5 bg-[#1f3f2d] text-white rounded-xl text-sm font-bold hover:bg-[#152a1e] shadow-lg shadow-green-900/20 disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : (initialData ? 'Cập nhật bài tập' : 'Giao bài tập')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddAssignmentForm;
