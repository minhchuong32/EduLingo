import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { getLessonById, submitQuizAttempt, getQuizAttempts } from '../../services/api';
import { toast } from '../../utils/toast';

const TakeQuiz = () => {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();

  const [lesson, setLesson] = useState(null);
  const [desc, setDesc] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [answers, setAnswers] = useState({});
  const [essayAnswer, setEssayAnswer] = useState('');
  
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const handleSubmitRef = useRef(null);
  const [result, setResult] = useState(null);
  const [viewingPastAttempt, setViewingPastAttempt] = useState(false);
  const [, setPastAttemptsCount] = useState(0);

  useEffect(() => {
    const fetchLessonAndAttempts = async () => {
      try {
        const [data, attemptsRes] = await Promise.all([
          getLessonById(lessonId),
          getQuizAttempts(courseId, lessonId)
        ]);

        if (!data || data.type !== 'quiz') {
          toast.error("Bài kiểm tra không hợp lệ");
          navigate(`/courses/${courseId}`);
          return;
        }
        
        let parsedDesc = {};
        try { parsedDesc = JSON.parse(data.description || '{}'); } catch { /* ignore parse error */ }
        
        setLesson(data);
        setDesc(parsedDesc);

        const attempts = attemptsRes.attempts || [];
        setPastAttemptsCount(attempts.length);

        let limitReached = false;
        if (parsedDesc.settings?.maxRetries) {
          const max = parseInt(parsedDesc.settings.maxRetries);
          if (!isNaN(max) && attempts.length >= max) {
            limitReached = true;
          }
        }

        if (limitReached && attempts.length > 0) {
          const latest = attempts[0];
          let loadedScore = latest.score;
          // Chuẩn hóa điểm cũ từ hệ 100 về hệ 10 cho bài kiểm tra
          if (!parsedDesc.isExercise && loadedScore > 10) {
            loadedScore = loadedScore / 10;
          }
          setResult({ 
            score: loadedScore, 
            passed: latest.passed, 
            isGraded: latest.isGraded,
            teacherFeedback: latest.teacherFeedback 
          });
          const prevAnswers = {};
          latest.answers.forEach(a => {
            if (a.selectedOption !== undefined) prevAnswers[a.questionIndex] = a.selectedOption;
            if (a.textAnswer) setEssayAnswer(a.textAnswer);
          });
          setAnswers(prevAnswers);
          setViewingPastAttempt(true);
        } else {
          if (parsedDesc.settings?.timeLimit) {
            setTimeLeft(parsedDesc.settings.timeLimit * 60);
          }
        }

      } catch {
        toast.error("Không thể tải bài tập");
        navigate(`/courses/${courseId}`);
      } finally {
        setLoading(false);
      }
    };
    fetchLessonAndAttempts();
  }, [lessonId, courseId, navigate]);

  useEffect(() => {
    if (timeLeft === null || timeLeft <= 0 || result || submitting) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitRef.current?.(); // Auto submit
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, result, submitting]);

  // eslint-disable-next-line react-hooks/refs
  handleSubmitRef.current = async () => handleSubmit();
  const handleOptionSelect = (qIndex, oIndex) => {
    if (result) return;
    setAnswers(prev => ({ ...prev, [qIndex]: oIndex }));
  };

  const handleSubmit = async () => {
    if (submitting || result) return;
    setSubmitting(true);

    try {
      let score = 0;
      let passed = false;
      const formattedAnswers = [];

      if (desc.subType === 'quiz') {
        let correctCount = 0;
        desc.questions.forEach((q, idx) => {
          const selected = answers[idx];
          formattedAnswers.push({
            questionIndex: idx,
            selectedOption: selected
          });
          if (selected === q.correctAnswer) {
            correctCount++;
          }
        });

        if (desc.isExercise) {
          const maxScore = desc.settings?.maxScore || 10;
          score = Math.round((correctCount / desc.questions.length) * maxScore * 10) / 10;
          passed = true;
        } else {
          score = Math.round((correctCount / desc.questions.length) * 10 * 10) / 10; // Thang 10
          const passPercent = desc.settings?.passScore || 50; // passScore lưu là % (vd 50)
          const passScore10 = (passPercent / 100) * 10;
          passed = score >= passScore10;
        }
      } else {
        // Essay
        formattedAnswers.push({ textAnswer: essayAnswer });
        score = 0; // Chờ chấm điểm
        passed = false; 
      }

      const isGraded = desc.subType !== 'essay';

      await submitQuizAttempt(courseId, lessonId, {
        answers: formattedAnswers,
        score,
        passed,
        isGraded
      });

      setResult({ score, passed, isGraded });
      toast.success("Đã nộp bài thành công!");

    } catch (error) {
      toast.error(error.message || "Lỗi khi nộp bài");
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pt-20">
        <div className="w-12 h-12 border-4 border-[#10B981]/20 border-t-[#10B981] rounded-full animate-spin"></div>
      </div>
    );
  }

  const isEssay = desc?.subType === 'essay';

  return (
    <div className="min-h-screen bg-gray-50 pt-20 pb-20 md:pb-12 font-sans text-gray-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 mb-5 sm:mb-6 gap-3 sm:gap-4">
          <div className="flex items-center gap-4">
            <Link to={`/courses/${courseId}`} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
              <ChevronLeft size={24} className="text-gray-500" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">{lesson.title}</h1>
              <p className="text-sm text-gray-500">{isEssay ? 'Bài tập tự luận' : 'Bài kiểm tra trắc nghiệm'}</p>
            </div>
          </div>
          
          {!result && timeLeft !== null && (
            <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold ${timeLeft < 60 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'}`}>
              <Clock size={20} />
              {formatTime(timeLeft)}
            </div>
          )}
        </div>

        {/* Result Card */}
        {result && (
          <div className={`p-5 sm:p-8 rounded-2xl mb-6 sm:mb-8 border ${result.isGraded === false ? 'bg-blue-50 border-blue-200' : result.passed ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'} text-center animate-fadeIn`}>
            {viewingPastAttempt && (
              <div className="inline-block px-4 py-2 bg-amber-100 text-amber-800 text-sm font-bold rounded-lg mb-6 border border-amber-200">
                ⚠️ Bạn đã hết số lần làm lại ({desc.settings?.maxRetries}). Đây là kết quả lần làm bài gần nhất của bạn.
              </div>
            )}
            
            {result.isGraded === false ? (
              <>
                <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4 bg-blue-100 text-blue-600">
                  <Clock size={32} />
                </div>
                <h2 className="text-2xl font-bold mb-2 text-blue-800">
                  Đang chờ chấm điểm
                </h2>
                <p className="text-lg font-medium text-gray-700">
                  Bài làm của bạn đã được ghi nhận và đang chờ giảng viên chấm.
                </p>
              </>
            ) : (
              <>
                <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4 ${result.passed ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                  {result.passed ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
                </div>
                <h2 className={`text-2xl font-bold mb-2 ${result.passed ? 'text-emerald-800' : 'text-red-800'}`}>
                  {result.passed ? 'Chúc mừng! Bạn đã hoàn thành' : 'Chưa đạt yêu cầu'}
                </h2>
                
                <p className="text-lg font-medium text-gray-700 mb-4">
                  Điểm số: <span className="font-bold">{result.score}/{desc.isExercise ? (desc.settings?.maxScore || 10) : 10}</span>
                  {!desc.isExercise && <span className="text-sm text-gray-500 ml-2">(Điểm đạt: {(desc.settings?.passScore || 50) / 10})</span>}
                </p>

                {result.teacherFeedback && (
                  <div className="mt-6 text-left bg-white p-4 rounded-xl border border-gray-100 shadow-sm inline-block w-full max-w-lg">
                    <p className="text-sm font-bold text-gray-600 mb-2">Nhận xét từ giảng viên:</p>
                    <p className="text-gray-800 whitespace-pre-wrap">{result.teacherFeedback}</p>
                  </div>
                )}
              </>
            )}
            
            <Link to={`/courses/${courseId}`} className={`inline-block mt-6 px-8 py-3 rounded-xl font-bold text-white transition-all hover:-translate-y-1 ${result.isGraded === false ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/30' : result.passed ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30 shadow-lg' : 'bg-gray-800 hover:bg-gray-900 shadow-gray-800/30 shadow-lg'}`}>
              Quay lại khóa học
            </Link>
          </div>
        )}

        {/* Content */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-8">
          
          {desc?.instructions && (
            <div className="prose prose-sm max-w-none text-gray-600 mb-8 pb-8 border-b border-gray-100" dangerouslySetInnerHTML={{ __html: desc.instructions }} />
          )}

          {desc?.settings?.attachmentUrl && (
            <div className="mb-8 p-4 bg-blue-50 rounded-xl border border-blue-100 flex items-center justify-between">
              <span className="text-sm font-semibold text-blue-800">Tài liệu đính kèm từ Giảng viên</span>
              <a href={desc.settings.attachmentUrl} target="_blank" rel="noreferrer" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg transition-colors">
                Tải xuống
              </a>
            </div>
          )}

          {isEssay ? (
            <div className="space-y-4">
              <label className="block text-sm font-bold text-gray-700">Câu trả lời của bạn</label>
              <textarea 
                className="w-full h-48 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#10B981] outline-none transition-all resize-none"
                placeholder="Nhập nội dung bài làm..."
                value={essayAnswer}
                onChange={e => setEssayAnswer(e.target.value)}
                readOnly={!!result}
              />
            </div>
          ) : (
            <div className="space-y-10">
              {desc?.questions?.map((q, idx) => {
                return (
                  <div key={idx} className="space-y-4">
                    <h3 className="text-lg font-bold text-gray-800">
                      <span className="text-[#10B981] mr-2">Câu {idx + 1}:</span>
                      {q.questionText}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {q.options.map((opt, oIdx) => {
                        const selected = answers[idx] === oIdx;
                        let optClass = "px-6 py-4 rounded-xl border-2 text-left font-medium transition-all cursor-pointer ";
                        
                        if (result) {
                          optClass += " cursor-not-allowed ";
                          if (oIdx === q.correctAnswer) {
                            optClass += " bg-emerald-50 border-emerald-500 text-emerald-800 ";
                          } else if (selected && oIdx !== q.correctAnswer) {
                            optClass += " bg-red-50 border-red-500 text-red-800 ";
                          } else {
                            optClass += " bg-white border-gray-100 text-gray-400 opacity-50 ";
                          }
                        } else {
                          if (selected) {
                            optClass += " bg-[#F4FBF4] border-[#10B981] text-[#064E3B] shadow-sm ";
                          } else {
                            optClass += " bg-white border-gray-200 text-gray-600 hover:border-[#10B981]/50 hover:bg-gray-50 ";
                          }
                        }

                        return (
                          <button 
                            key={oIdx}
                            onClick={() => handleOptionSelect(idx, oIdx)}
                            className={optClass}
                            disabled={!!result}
                          >
                            <span className="inline-block w-6 h-6 rounded-full border border-current text-center leading-5 text-sm mr-3">
                              {String.fromCharCode(65 + oIdx)}
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {result && desc.settings?.showAnswers !== false && q.explanation && (
                      <div className="mt-3 p-4 bg-blue-50 rounded-xl text-sm text-blue-800">
                        <strong>Giải thích:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!result && (
            <div className="pt-8 border-t border-gray-100 flex justify-end">
              <button 
                onClick={handleSubmit}
                disabled={submitting || (isEssay ? !essayAnswer.trim() : Object.keys(answers).length < (desc?.questions?.length || 0))}
                className="px-8 py-3 bg-[#10B981] hover:bg-[#0da271] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-[#10B981]/30 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center gap-2"
              >
                {submitting && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                Nộp bài
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TakeQuiz;
