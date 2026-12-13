import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { flashcardSetService } from '../../services/flashcardSet.service';
import { toast } from '../../utils/toast';

const FlashcardDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [setInfo, setSetInfo] = useState(null);
  const [cards, setCards] = useState([]);
  const [stats, setStats] = useState({
    totalWords: 0,
    learned: 0,
    memorized: 0,
    reviewing: 0
  });
  const [loading, setLoading] = useState(true);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const cardsPerPage = 10;

  // Add Card State
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmittingCard, setIsSubmittingCard] = useState(false);
  
  const [cardTerm, setCardTerm] = useState('');
  const [formPronunciation, setFormPronunciation] = useState('');
  const [formPartOfSpeech, setFormPartOfSpeech] = useState('');
  const [formDefinitionVi, setFormDefinitionVi] = useState('');
  const [formExample, setFormExample] = useState('');
  const [formExampleVi, setFormExampleVi] = useState('');

  const [isFetchingDict, setIsFetchingDict] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const setRes = await flashcardSetService.getFlashcardSetById(id);
      setSetInfo(setRes);
      
      const cardsRes = await flashcardSetService.getCardsBySetId(id);
      const cardsList = Array.isArray(cardsRes) ? cardsRes : cardsRes.cards || [];
      setCards(cardsList);

      let totalWords = setRes.totalCards || cardsList.length || 0;

      if (localStorage.getItem('isLoggedIn') === 'true') {
        try {
          const planRes = await flashcardSetService.getDailyPlan(id);
          if (planRes && planRes.progress) {
            setStats({
              totalWords: totalWords,
              learned: planRes.progress.totalLearned || 0,
              memorized: planRes.progress.totalMemorized || 0,
              reviewing: planRes.progress.totalReviewing || 0
            });
          }
        } catch (planError) {
          console.error("Lỗi khi tải thống kê học tập:", planError);
          setStats(prev => ({ ...prev, totalWords }));
        }
      } else {
        setStats(prev => ({ ...prev, totalWords }));
      }
    } catch (error) {
      console.error('Lỗi khi tải chi tiết bộ thẻ:', error);
      toast.error("Không thể tải bộ thẻ hoặc bạn không có quyền truy cập.");
      navigate("/flashcards");
    } finally {
      setLoading(false);
    }
  };

  const handleAutoFill = async () => {
    if (!cardTerm.trim()) {
      toast.error("Vui lòng nhập từ vựng trước");
      return;
    }
    setIsFetchingDict(true);
    try {
      const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${cardTerm.trim()}`);
      if (!res.ok) throw new Error("Word not found");
      const data = await res.json();
      const entry = data[0];
      
      let phonetic = entry.phonetic || "";
      if (!phonetic && entry.phonetics && entry.phonetics.length > 0) {
        phonetic = entry.phonetics.find(p => p.text)?.text || "";
      }
      
      if (phonetic) {
        setFormPronunciation(phonetic);
        toast.success("Đã lấy được phát âm");
      } else {
        toast.warning("Không tìm thấy phát âm cho từ này");
      }
    } catch {
      toast.error("Không tìm thấy thông tin từ vựng trên từ điển");
    } finally {
      setIsFetchingDict(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAddCardSubmit = async (e) => {
    e.preventDefault();
    if (!cardTerm.trim() || !formDefinitionVi.trim()) {
      return toast.error("Vui lòng điền đủ từ vựng và nghĩa");
    }
    
    setIsSubmittingCard(true);
    try {
      const data = {
        term: cardTerm.trim(),
        pronunciation: formPronunciation,
        partOfSpeech: formPartOfSpeech,
        definitionVi: formDefinitionVi,
        exampleSentence: formExample,
        exampleSentenceVi: formExampleVi
      };
      await flashcardSetService.createCard(id, data);
      toast.success("Thêm flashcard thành công");
      
      // Reset form
      setCardTerm('');
      setFormPronunciation('');
      setFormPartOfSpeech('');
      setFormDefinitionVi('');
      setFormExample('');
      setFormExampleVi('');
      
      setShowAddModal(false);
      fetchData(); 
    } catch (err) {
      toast.error("Lỗi khi thêm thẻ: " + err.message);
    } finally {
      setIsSubmittingCard(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 pt-24 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#1f3f2d]"></div>
          <p className="mt-4 text-gray-500 font-medium">Đang tải dữ liệu bộ thẻ...</p>
        </div>
      </div>
    );
  }

  if (!setInfo) return null;

  // Pagination Logic
  const indexOfLastCard = currentPage * cardsPerPage;
  const indexOfFirstCard = indexOfLastCard - cardsPerPage;
  const currentCards = cards.slice(indexOfFirstCard, indexOfLastCard);
  const totalPages = Math.ceil(cards.length / cardsPerPage);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  return (
    <div className="min-h-screen bg-gray-50 pt-20 md:pt-24 pb-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header & Navigation */}
        <div className="mb-5 sm:mb-6 flex flex-wrap items-center justify-between gap-2">
          <button 
            onClick={() => navigate('/flashcards')}
            className="flex items-center text-gray-500 hover:text-[#1f3f2d] font-semibold transition-colors gap-2 min-h-[40px]"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Quay lại
          </button>
          {setInfo.createdBy && (
            <div className="text-xs sm:text-sm text-gray-500 truncate max-w-[200px] sm:max-w-none">
              Tạo bởi: <span className="font-bold text-gray-800">{setInfo.createdBy.username || setInfo.createdBy.email}</span>
            </div>
          )}
        </div>

        {/* Set Info Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8 mb-6 sm:mb-8">
          <div className="flex flex-col md:flex-row gap-5 sm:gap-6 items-center md:items-start">
            {setInfo.thumbnailUrl ? (
              <img 
                src={setInfo.thumbnailUrl} 
                alt={setInfo.title} 
                className="w-24 h-24 sm:w-32 sm:h-32 object-cover rounded-xl shadow-md border border-gray-50 shrink-0"
              />
            ) : (
              <div className="w-24 h-24 sm:w-32 sm:h-32 bg-[#1f3f2d]/10 rounded-xl flex items-center justify-center shadow-inner border border-[#1f3f2d]/20 shrink-0">
                <svg className="w-10 h-10 sm:w-12 sm:h-12 text-[#1f3f2d]/40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
            <div className="flex-1 text-center md:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 sm:gap-3 mb-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 break-words">{setInfo.title}</h1>
                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${setInfo.isPublic ? 'bg-green-50 text-[#1f3f2d] border-green-200' : 'bg-amber-50 text-amber-600 border-amber-200'}`}>
                  {setInfo.isPublic ? 'Công khai' : 'Riêng tư'}
                </span>
              </div>
              <p className="text-sm sm:text-base text-gray-600 mb-5 sm:mb-6">{setInfo.description || "Chưa có mô tả cho bộ thẻ này."}</p>
              
              <div className="flex flex-wrap justify-center md:justify-start gap-3">
                <Link to={`/flashcards/${id}/study`} className="w-full sm:w-auto justify-center px-6 py-3 bg-[#1f3f2d] text-white rounded-xl font-bold hover:bg-[#152a1e] transition-all shadow-lg shadow-green-900/20 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Học ngay
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6 mb-6 sm:mb-8 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-0 sm:divide-x divide-gray-100">
          <div className="text-center px-2 sm:px-4 py-1 sm:py-2">
            <div className="text-2xl sm:text-3xl font-black text-gray-900">{stats.totalWords}</div>
            <div className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">Tổng số từ</div>
          </div>
          <div className="text-center px-2 sm:px-4 py-1 sm:py-2">
            <div className="text-2xl sm:text-3xl font-black text-[#1f3f2d]">{stats.learned}</div>
            <div className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">Đã học</div>
          </div>
          <div className="text-center px-2 sm:px-4 py-1 sm:py-2">
            <div className="text-2xl sm:text-3xl font-black text-blue-600">{stats.memorized}</div>
            <div className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">Đã nhớ</div>
          </div>
          <div className="text-center px-2 sm:px-4 py-1 sm:py-2">
            <div className="text-2xl sm:text-3xl font-black text-red-500">{stats.reviewing}</div>
            <div className="text-xs sm:text-sm font-semibold text-gray-500 mt-1 uppercase tracking-wider">Cần ôn tập</div>
          </div>
        </div>

        {/* Cards List */}
        <div>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 flex items-center gap-2">
              Danh sách từ vựng
              <span className="bg-gray-200 text-gray-700 py-0.5 px-2.5 rounded-full text-xs sm:text-sm font-bold">{cards.length}</span>
            </h2>
            {localStorage.getItem('isLoggedIn') === 'true' && (
              <button 
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 bg-white text-[#1f3f2d] border border-[#1f3f2d] rounded-xl font-bold hover:bg-gray-50 transition-all flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Thêm thẻ
              </button>
            )}
          </div>
          
          <div className="space-y-4">
            {currentCards.length > 0 ? (
              currentCards.map((card) => (
                <div key={card._id} className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex flex-col md:flex-row gap-6 items-center">
                  <div className="w-full md:w-1/3 border-b md:border-b-0 md:border-r border-gray-100 pb-4 md:pb-0 md:pr-6">
                    <h3 className="text-xl font-bold text-[#1f3f2d]">{card.term}</h3>
                    {card.pronunciation && (
                      <p className="text-sm text-gray-500 mt-1 font-mono bg-gray-50 inline-block px-2 py-0.5 rounded">{card.pronunciation}</p>
                    )}
                  </div>
                  <div className="w-full md:w-2/3 flex flex-col justify-center">
                    {card.partOfSpeech && (
                      <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded w-max mb-2">
                        {card.partOfSpeech}
                      </span>
                    )}
                    <p className="text-gray-800 font-medium text-lg">{card.definitionVi}</p>
                    {card.exampleSentence && (
                      <div className="mt-3 bg-gray-50 p-3 rounded-lg border border-gray-100">
                        <p className="text-sm text-gray-700 italic">"{card.exampleSentence}"</p>
                        {card.exampleSentenceVi && (
                          <p className="text-sm text-gray-500 mt-1">{card.exampleSentenceVi}</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white py-16 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-3">
                  <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Chưa có từ vựng nào</h3>
                <p className="text-gray-500">Bộ thẻ này hiện tại đang trống.</p>
              </div>
            )}
          </div>
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-8 flex justify-center items-center gap-2">
              <button
                onClick={() => paginate(currentPage - 1)}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-200 rounded-xl font-medium text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Trước
              </button>
              
              <div className="flex gap-1">
                {Array.from({ length: totalPages }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => paginate(index + 1)}
                    className={`w-10 h-10 rounded-xl font-bold transition-all ${
                      currentPage === index + 1
                        ? 'bg-[#1f3f2d] text-white shadow-md'
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>

              <button
                onClick={() => paginate(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="px-4 py-2 border border-gray-200 rounded-xl font-medium text-gray-600 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Sau
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Add Card Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden transform transition-all flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
              <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <svg className="w-6 h-6 text-[#1f3f2d]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Thêm thẻ Flashcard
              </h3>
              <button 
                onClick={() => setShowAddModal(false)} 
                className="text-gray-400 hover:text-gray-600 transition-colors bg-white hover:bg-gray-200 p-1.5 rounded-full"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-6">
                
                {/* Term Input & Auto-fill */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Từ vựng (Tiếng Anh) <span className="text-red-500">*</span></label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={cardTerm}
                      onChange={(e) => setCardTerm(e.target.value)}
                      placeholder="Nhập từ vựng..."
                      className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#1f3f2d] focus:border-[#1f3f2d] transition-all outline-none font-medium text-gray-900"
                    />
                    <button
                      type="button"
                      onClick={handleAutoFill}
                      disabled={isFetchingDict}
                      className="px-5 py-3 bg-blue-50 text-blue-700 border border-blue-200 rounded-xl font-bold hover:bg-blue-100 transition-colors disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
                    >
                      {isFetchingDict ? (
                        <div className="w-5 h-5 border-2 border-blue-700/30 border-t-blue-700 rounded-full animate-spin"></div>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                      )}
                      Điền phát âm
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Pronunciation */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Phát âm</label>
                    <input
                      type="text"
                      value={formPronunciation}
                      onChange={(e) => setFormPronunciation(e.target.value)}
                      placeholder="VD: /həˈləʊ/"
                      className="w-full px-4 py-3 rounded-xl border transition-all outline-none font-mono bg-white border-gray-200 focus:ring-2 focus:ring-[#1f3f2d]"
                    />
                  </div>
                  {/* Part of Speech */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Loại từ</label>
                    <input
                      type="text"
                      value={formPartOfSpeech}
                      onChange={(e) => setFormPartOfSpeech(e.target.value)}
                      placeholder="VD: noun, verb, adjective..."
                      className="w-full px-4 py-3 rounded-xl border transition-all outline-none bg-white border-gray-200 focus:ring-2 focus:ring-[#1f3f2d]"
                    />
                  </div>
                </div>

                {/* Definition */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Nghĩa (Tiếng Việt) <span className="text-red-500">*</span></label>
                  <textarea
                    value={formDefinitionVi}
                    onChange={(e) => setFormDefinitionVi(e.target.value)}
                    rows={2}
                    placeholder="Nhập nghĩa tiếng Việt..."
                    className="w-full px-4 py-3 rounded-xl border transition-all outline-none resize-none bg-white border-gray-200 focus:ring-2 focus:ring-[#1f3f2d]"
                  ></textarea>
                </div>

                {/* Example EN */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Câu ví dụ (Tiếng Anh)</label>
                  <textarea
                    value={formExample}
                    onChange={(e) => setFormExample(e.target.value)}
                    rows={2}
                    placeholder="Ví dụ sử dụng từ..."
                    className="w-full px-4 py-3 rounded-xl border transition-all outline-none resize-none bg-white border-gray-200 focus:ring-2 focus:ring-[#1f3f2d]"
                  ></textarea>
                </div>

                {/* Example VI */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Dịch câu ví dụ (Tiếng Việt)</label>
                  <textarea
                    value={formExampleVi}
                    onChange={(e) => setFormExampleVi(e.target.value)}
                    rows={2}
                    placeholder="Nghĩa của câu ví dụ..."
                    className="w-full px-4 py-3 rounded-xl border transition-all outline-none resize-none bg-white border-gray-200 focus:ring-2 focus:ring-[#1f3f2d]"
                  ></textarea>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-100 transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleAddCardSubmit}
                disabled={isSubmittingCard}
                className="flex-1 px-4 py-3 rounded-xl font-bold text-white bg-[#1f3f2d] hover:bg-[#152a1e] transition-all shadow-lg shadow-green-900/20 disabled:opacity-70 flex justify-center items-center"
              >
                {isSubmittingCard ? (
                  <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : 'Lưu Flashcard'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FlashcardDetail;

