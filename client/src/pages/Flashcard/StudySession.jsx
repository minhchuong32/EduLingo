import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { flashcardSetService } from '../../services/flashcardSet.service';
import { studySessionService } from '../../services/studySession.service';
import { toast } from '../../utils/toast';

const getElapsedMs = (startMs) => (startMs ? Date.now() - startMs : 0);

const StudySession = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [sessionInfo, setSessionInfo] = useState(null); // { id: sessionId }
  const [allCards, setAllCards] = useState([]);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // States cho Flashcard
  const [isFlipped, setIsFlipped] = useState(false);

  // States cho Quiz
  const [quizOptions, setQuizOptions] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // Đo thời gian trả lời từng thẻ
  const cardStartTimeRef = useRef(null);

  // Stats kết quả phiên học
  const [, setSessionStats] = useState({ correct: 0, total: 0 });
  const [isFinished, setIsFinished] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success("Mạng đã được khôi phục. Đang đồng bộ...");
      studySessionService.syncOfflineQueue();
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.warning("Mất kết nối mạng. Hệ thống đang hoạt động ở chế độ offline.");
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Sync on mount
    studySessionService.syncOfflineQueue();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const initSession = async () => {
    setLoading(true);
    try {
      // 1. Fetch toàn bộ cards để làm options cho quiz
      const cardsRes = await flashcardSetService.getCardsBySetId(id);
      const cardsList = Array.isArray(cardsRes) ? cardsRes : cardsRes.cards || [];
      setAllCards(cardsList);

      // 2. Fetch daily plan
      const planRes = await flashcardSetService.getDailyPlan(id);
      const { newCards = [], reviewCards = [] } = planRes.dailyPlan || {};

      // 3. Chuẩn bị queue
      const initialQueue = [];
      newCards.forEach(card => {
        initialQueue.push({ ...card, type: 'flashcard' });
      });
      reviewCards.forEach(card => {
        initialQueue.push({ ...card, type: 'quiz' });
      });

      // Trộn ngẫu nhiên
      initialQueue.sort(() => Math.random() - 0.5);

      setQueue(initialQueue);

      if (initialQueue.length > 0) {
        // 4. Start session ở backend
        const sessionRes = await studySessionService.startSession(id, "mixed");
        setSessionInfo(sessionRes.session);
        
        // Chuẩn bị câu đầu tiên
        prepareCurrentCard(initialQueue[0], cardsList);
      }
    } catch (error) {
      console.error("Lỗi khi khởi tạo phiên học:", error);
      toast.error("Có lỗi xảy ra khi bắt đầu học.");
      navigate(`/flashcards/${id}`);
    } finally {
      setLoading(false);
    }
  };

  const prepareCurrentCard = useCallback((card, allCardsList = allCards) => {
    // Ghi lại thời điểm thẻ được hiển thị
    cardStartTimeRef.current = Date.now();
    setIsFlipped(false);
    setIsAnswered(false);
    setSelectedOption(null);

    if (card && card.type === 'quiz') {
      // Sinh 3 đáp án sai ngẫu nhiên
      const wrongCards = allCardsList.filter(c => c._id !== card._id);
      const shuffledWrong = wrongCards.sort(() => Math.random() - 0.5).slice(0, 3);
      
      const options = [card, ...shuffledWrong].map(c => ({
        id: c._id,
        text: c.definitionVi,
        isCorrect: c._id === card._id
      }));
      
      setQuizOptions(options.sort(() => Math.random() - 0.5));
    }
  }, [allCards]);

  useEffect(() => {
    Promise.resolve().then(() => initSession());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleFlashcardAnswer = async (difficulty) => {
    const card = queue[currentIndex];
    
    // Tính thời gian user đã dành cho thẻ này
    const timeSpentMs = getElapsedMs(cardStartTimeRef.current);

    // Lưu kết quả
    try {
      await studySessionService.saveAnswer(sessionInfo._id, {
        cardId: card._id,
        questionType: "flashcard",
        difficulty,
        timeSpentMs,
      });
    } catch (err) {
      console.error("Lỗi lưu kết quả:", err);
    }

    if (difficulty === 'again' || difficulty === 'hard') {
      // Trả lại vào cuối hàng đợi để học lại
      setQueue(prev => [...prev, card]);
    } else {
      setSessionStats(prev => ({ ...prev, correct: prev.correct + 1 }));
    }

    nextCard();
  };

  const handleQuizAnswer = async (option) => {
    if (isAnswered) return;
    setSelectedOption(option);
    setIsAnswered(true);

    const card = queue[currentIndex];
    const isCorrect = option.isCorrect;

    // Tính thời gian user đã dành cho thẻ này
    const timeSpentMs = getElapsedMs(cardStartTimeRef.current);

    try {
      await studySessionService.saveAnswer(sessionInfo._id, {
        cardId: card._id,
        questionType: "multiple_choice",
        isCorrect,
        userAnswer: option.text,
        timeSpentMs,
      });
    } catch (err) {
      console.error("Lỗi lưu kết quả:", err);
    }

    if (isCorrect) {
      setSessionStats(prev => ({ ...prev, correct: prev.correct + 1 }));
      // Tự động chuyển sau 1s nếu đúng
      setTimeout(() => {
        nextCard();
      }, 1000);
    } else {
      // Nếu sai, thêm vào cuối queue để học lại dưới dạng flashcard
      setQueue(prev => [...prev, { ...card, type: 'flashcard' }]);
    }
  };

  const nextCard = () => {
    setSessionStats(prev => ({ ...prev, total: prev.total + 1 }));
    
    if (currentIndex + 1 < queue.length) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      prepareCurrentCard(queue[nextIdx]);
    } else {
      finishSession();
    }
  };

  const finishSession = async () => {
    try {
      if (sessionInfo && sessionInfo._id) {
        await studySessionService.completeSession(sessionInfo._id);
      }
    } catch (error) {
      console.error("Lỗi hoàn thành phiên học:", error);
    }
    setIsFinished(true);
  };
  const handleExit = async () => {
    try {
      if (sessionInfo && sessionInfo._id) {
        await studySessionService.completeSession(sessionInfo._id);
      }
    } catch (error) {
      console.error("Lỗi khi kết thúc sớm phiên học:", error);
    }
    navigate(`/flashcards/${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1f3f2d]"></div>
      </div>
    );
  }

  if (queue.length === 0 || isFinished) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col pt-16 md:pt-20">
        <div className="bg-white border-b border-gray-100 p-3 sm:p-4 sticky top-16 md:top-20 z-10 flex justify-end">
          <button onClick={() => navigate(`/flashcards/${id}`)} className="flex items-center gap-2 text-gray-500 hover:text-red-600 font-bold px-4 py-2 rounded-lg hover:bg-red-50 transition-colors shadow-sm border border-gray-200">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span>Thoát</span>
          </button>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Hôm nay đã hoàn thành</h3>
          <p className="text-gray-500 text-center max-w-sm text-lg">
            Hẹn gặp bạn vào ngày mai!
          </p>
        </div>
      </div>
    );
  }

  const currentCard = queue[currentIndex];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pt-16 md:pt-20 pb-20 md:pb-6">
      {/* Offline Banner */}
      {!isOnline && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs sm:text-sm text-amber-800 font-medium flex items-center justify-center gap-2 animate-pulse">
          <svg className="w-4 h-4 text-amber-600 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>Mất kết nối mạng. Kết quả học tập của bạn đang được lưu tạm cục bộ và sẽ tự động đồng bộ khi có mạng trở lại.</span>
        </div>
      )}
      {/* Header Process Bar */}
      <div className="bg-white border-b border-gray-100 p-3 sm:p-4 sticky top-16 md:top-20 z-10 flex justify-between items-center">
        <span className="text-xs sm:text-sm font-bold text-gray-500">
          Thẻ {currentIndex + 1} / {queue.length}
        </span>
        <button onClick={handleExit} className="flex items-center gap-1.5 sm:gap-2 text-gray-500 hover:text-red-600 font-bold px-3 sm:px-4 py-2 rounded-lg hover:bg-red-50 transition-colors shadow-sm border border-gray-200 text-sm" title="Thoát phiên học">
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
          <span>Thoát</span>
        </button>
      </div>

      {/* Main Content */}
      <div key={`${currentIndex}-${currentCard.type}`} className="flex-1 flex flex-col items-center justify-center p-4 max-w-3xl mx-auto w-full animate-content-switch">
        {currentCard.type === 'flashcard' ? (
          // --- FLASHCARD MODE ---
          <div className="w-full max-w-2xl flex flex-col items-center">
            <div className="mb-4 text-center">
              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 font-bold text-xs rounded-full uppercase tracking-wider mb-1.5">Học từ mới</span>
              <p className="text-sm text-gray-500 font-medium">Chạm vào thẻ để xem nghĩa của từ</p>
            </div>
            
            <div 
              className="w-full min-h-[260px] aspect-[4/3] sm:aspect-video perspective-1000 cursor-pointer"
              onClick={() => setIsFlipped(!isFlipped)}
            >
              <div className={`w-full h-full relative preserve-3d transition-transform duration-500 ease-in-out ${isFlipped ? 'rotate-x-180' : ''}`}>
                {/* Front */}
                <div className="absolute w-full h-full bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-gray-100 flex flex-col items-center justify-center p-5 sm:p-8 backface-hidden">
                  {currentCard.partOfSpeech && (
                    <span className="text-xs sm:text-sm font-bold text-blue-600 mb-3 sm:mb-4">{currentCard.partOfSpeech}</span>
                  )}
                  <h2 className="text-3xl sm:text-5xl font-black text-gray-900 text-center break-words max-w-full">{currentCard.term}</h2>
                  {currentCard.pronunciation && (
                    <p className="text-base sm:text-lg text-gray-400 font-mono mt-3 sm:mt-4">{currentCard.pronunciation}</p>
                  )}
                </div>
                
                {/* Back */}
                <div className="absolute w-full h-full bg-white rounded-2xl sm:rounded-3xl shadow-xl border border-green-100 flex flex-col items-center justify-center p-5 sm:p-8 backface-hidden rotate-x-180 overflow-y-auto">
                  <h2 className="text-2xl sm:text-4xl font-bold text-[#1f3f2d] text-center mb-4 sm:mb-6 break-words max-w-full">{currentCard.definitionVi}</h2>
                  {currentCard.exampleSentence && (
                    <div className="text-center px-3 sm:px-4 py-2.5 sm:py-3 bg-gray-50 rounded-xl w-full">
                      <p className="text-sm sm:text-base text-gray-700 italic">"{currentCard.exampleSentence}"</p>
                      {currentCard.exampleSentenceVi && (
                        <p className="text-xs sm:text-sm text-gray-500 mt-1.5 sm:mt-2">{currentCard.exampleSentenceVi}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Answer Buttons */}
            {isFlipped && (
              <div className="w-full mt-6 sm:mt-8 animate-fade-in-up">

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 w-full">
                  <button onClick={() => handleFlashcardAnswer('again')} className="flex flex-col items-center justify-center min-h-[48px] p-3 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 transition-colors border border-red-100"> 
                    <span className="font-bold text-sm">Again</span>
                  </button>
                  <button onClick={() => handleFlashcardAnswer('hard')} className="flex flex-col items-center justify-center min-h-[48px] p-3 rounded-xl bg-orange-50 text-orange-600 hover:bg-orange-100 transition-colors border border-orange-100">
                    <span className="font-bold text-sm">Hard</span>
                  </button>
                  <button onClick={() => handleFlashcardAnswer('good')} className="flex flex-col items-center justify-center min-h-[48px] p-3 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors border border-blue-100">
                    <span className="font-bold text-sm">Good</span>
                  </button>
                  <button onClick={() => handleFlashcardAnswer('easy')} className="flex flex-col items-center justify-center min-h-[48px] p-3 rounded-xl bg-green-50 text-green-600 hover:bg-green-100 transition-colors border border-green-100">
                    <span className="font-bold text-sm">Easy</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          // --- QUIZ MODE ---
          <div className="w-full max-w-2xl flex flex-col">
            <div className="mb-4 sm:mb-6 text-center">
              <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 font-bold text-xs rounded-full uppercase tracking-wider mb-1.5">Ôn tập</span>
              <p className="text-sm text-gray-500 font-medium">Chọn nghĩa đúng cho từ sau</p>
            </div>
            
            <div className="bg-white w-full rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100 p-5 sm:p-8 mb-5 sm:mb-8 text-center">
              <h2 className="text-2xl sm:text-4xl font-black text-gray-900 break-words">{currentCard.term}</h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:gap-3">
              {quizOptions.map((opt) => {
                let btnClass = "bg-white border-2 border-gray-100 text-gray-700 hover:border-[#1f3f2d] hover:bg-green-50";
                let icon = null;

                if (isAnswered) {
                  if (opt.isCorrect) {
                    btnClass = "bg-green-100 border-2 border-green-500 text-green-800";
                    icon = <svg className="w-6 h-6 text-green-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>;
                  } else if (selectedOption && selectedOption.id === opt.id) {
                    btnClass = "bg-red-50 border-2 border-red-400 text-red-700";
                    icon = <svg className="w-6 h-6 text-red-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>;
                  } else {
                    btnClass = "bg-gray-50 border-2 border-gray-100 text-gray-400 opacity-50";
                  }
                }

                return (
                  <button
                    key={opt.id}
                    disabled={isAnswered}
                    onClick={() => handleQuizAnswer(opt)}
                    className={`w-full text-left p-4 sm:p-5 rounded-2xl font-bold text-base sm:text-lg transition-all flex items-center justify-between gap-3 ${btnClass}`}
                  >
                    <span className="break-words">{opt.text}</span>
                    {icon && <span>{icon}</span>}
                  </button>
                );
              })}
            </div>

            {isAnswered && !selectedOption?.isCorrect && (
              <div className="mt-8 flex justify-center animate-fade-in-up">
                <button 
                  onClick={nextCard}
                  className="px-8 py-3 bg-[#1f3f2d] text-white rounded-xl font-bold shadow-lg hover:bg-[#152a1e] transition-colors flex items-center gap-2"
                >
                  Tiếp tục
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-x-180 { transform: rotateX(180deg); }
      `}} />
    </div>
  );
};

export default StudySession;
