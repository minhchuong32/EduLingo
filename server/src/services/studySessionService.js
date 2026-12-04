const { StudySession, SessionAnswer } = require("../models/StudySession");
const UserStudyProgress = require("../models/UserStudyProgress");
const CardProgress = require("../models/CardProgress");
const UserStreak = require("../models/UserStreak");
const Card = require("../models/Card");
const User = require("../models/User");
const userStatsService = require("./userStatsService");

exports.startStudySession = async (userId, { setId, sessionType }) => {
  // Tìm hoặc tạo UserStudyProgress cho cặp (userId, setId)
  let progress = await UserStudyProgress.findOne({ userId, setId });
  if (!progress) {
    progress = await UserStudyProgress.create({ userId, setId });
  }

  // Tạo một bản ghi StudySession mới
  const session = await StudySession.create({
    userId,
    progressId: progress._id,
    setId,
    sessionType: sessionType || "flashcard",
    isCompleted: false,
    startTime: Date.now(),
  });

  // Cập nhật Streak ngay khi bắt đầu (nếu là ngày mới)
  let streak = await UserStreak.findOne({ userId });
  if (!streak) {
    streak = new UserStreak({ userId });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (streak.lastStudyDate) {
    const lastDate = new Date(streak.lastStudyDate);
    lastDate.setHours(0, 0, 0, 0);
    const diffTime = Math.abs(today.getTime() - lastDate.getTime());
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      streak.currentStreak += 1;
      streak.longestStreak = Math.max(streak.currentStreak, streak.longestStreak);
    } else if (diffDays > 1) {
      streak.currentStreak = 1;
    }
  } else {
    streak.currentStreak = 1;
    streak.longestStreak = 1;
  }

  if (!streak.lastStudyDate || streak.lastStudyDate.getTime() !== today.getTime()) {
    streak.totalDaysStudied += 1;
  }

  streak.lastStudyDate = today;
  await streak.save();

  return session;
};

exports.saveSessionAnswer = async (userId, sessionId, answerData) => {
  const session = await StudySession.findById(sessionId);
  if (!session) {
    throw new Error("Không tìm thấy phiên học.");
  }
  if (String(session.userId) !== String(userId)) {
    throw new Error("Không có quyền cập nhật phiên học này.");
  }
  if (session.isCompleted) {
    throw new Error("Phiên học đã kết thúc.");
  }

  // Tạo bản ghi SessionAnswer
  const answer = await SessionAnswer.create({
    sessionId,
    cardId: answerData.cardId,
    questionType: answerData.questionType,
    userAnswer: answerData.userAnswer,
    isCorrect: answerData.isCorrect,
    skipped: answerData.skipped,
    difficulty: answerData.difficulty,
    timeSpentMs: answerData.timeSpentMs,
  });

  // Tìm hoặc tạo CardProgress cho cặp (userId, cardId)
  let cardProgress = await CardProgress.findOne({ userId, cardId: answerData.cardId });
  if (!cardProgress) {
    cardProgress = new CardProgress({
      userId,
      cardId: answerData.cardId,
      progressId: session.progressId,
    });
  }

  const isFirstLearned = cardProgress.firstLearnedAt === null;
  if (isFirstLearned) {
    cardProgress.firstLearnedAt = Date.now();
    session.newCardsLearned += 1;
    
    // Cập nhật ngay lập tức giới hạn từ mới trong ngày để tránh mất khi thoát giữa chừng
    const progress = await UserStudyProgress.findById(session.progressId);
    if (progress) {
      progress.newWordsToday += 1;
      await progress.save();
    }
  }

  // Áp dụng thuật toán Spaced Repetition (SM-2 chuẩn)
  let { interval, easeFactor, consecutiveCorrect } = cardProgress;

  if (answerData.difficulty) {
    // Dùng cho "flashcard"
    let q = 0;
    switch (answerData.difficulty) {
      case 'easy': q = 5; break;
      case 'good': q = 4; break;
      case 'hard': q = 3; break;
      case 'again': q = 1; break;
      default: q = 3;
    }

    if (q >= 3) {
      // Đã nhớ
      if (consecutiveCorrect === 0) {
        interval = 1;
      } else if (consecutiveCorrect === 1) {
        interval = 6;
      } else {
        interval = Math.round(interval * easeFactor);
      }
      consecutiveCorrect += 1;
      cardProgress.status = 'review';
    } else {
      // Quên
      consecutiveCorrect = 0;
      interval = 1;
      cardProgress.status = 'learning';
    }

    // Cập nhật Ease Factor
    easeFactor = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    easeFactor = Math.max(1.3, easeFactor);

  } else if (answerData.isCorrect !== undefined) {
    // Dùng cho "quiz", "listen_fill"...
    if (answerData.isCorrect) {
      if (consecutiveCorrect === 0) {
        interval = 1;
      } else if (consecutiveCorrect === 1) {
        interval = 6;
      } else {
        interval = Math.round(interval * easeFactor);
      }
      consecutiveCorrect += 1;
      cardProgress.status = 'memorized';
    } else {
      consecutiveCorrect = 0;
      interval = 1;
      cardProgress.status = 'review';
    }
  }

  cardProgress.interval = interval;
  cardProgress.easeFactor = easeFactor;
  cardProgress.consecutiveCorrect = consecutiveCorrect;
  cardProgress.nextReviewAt = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);
  cardProgress.lastReviewedAt = Date.now();
  cardProgress.reviewCount += 1;

  await cardProgress.save();

  // Cập nhật bộ đếm (Aggregate) của StudySession
  session.cardsStudied += 1;
  if (answerData.skipped) {
    session.skippedCards += 1;
  }
  if (answerData.isCorrect) {
    session.correctAnswers += 1;
  }

  await session.save();

  return answer;
};

exports.completeStudySession = async (userId, sessionId) => {
  const session = await StudySession.findById(sessionId);
  if (!session) {
    throw new Error("Không tìm thấy phiên học.");
  }
  if (String(session.userId) !== String(userId)) {
    throw new Error("Không có quyền cập nhật phiên học này.");
  }
  if (session.isCompleted) {
    throw new Error("Phiên học đã kết thúc.");
  }

  session.endTime = Date.now();
  session.isCompleted = true;
  await session.save();

  // Tính và cộng XP cho User
  let sessionXp = (session.cardsStudied * 5) + (session.correctAnswers * 10) + (session.newCardsLearned * 10);
  if (sessionXp <= 0) {
    sessionXp = 15; // default baseline XP for completing a flashcard session
  }
  await userStatsService.updateUserXpAndStreak(userId, {
    actionType: "flashcard",
    actionId: session.setId,
    xp: sessionXp,
    metadata: {
      cardsStudied: session.cardsStudied,
      correctAnswers: session.correctAnswers
    }
  });

  // Cập nhật UserStudyProgress
  const progress = await UserStudyProgress.findById(session.progressId);
  if (progress) {
    const totalLearned = await CardProgress.countDocuments({ progressId: progress._id, status: { $in: ['review', 'memorized'] } });
    const totalMemorized = await CardProgress.countDocuments({ progressId: progress._id, status: 'memorized' });
    
    progress.totalLearned = totalLearned;
    progress.totalMemorized = totalMemorized;
    progress.lastStudiedAt = Date.now();
    await progress.save();
  }

  // Cập nhật Heatmap và Stats (UserStreak)
  let streak = await UserStreak.findOne({ userId });
  if (!streak) {
    streak = new UserStreak({ userId });
    streak.lastStudyDate = new Date();
    streak.currentStreak = 1;
    streak.longestStreak = 1;
    streak.totalDaysStudied = 1;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  streak.totalCardsAllTime = progress.totalLearned;

  // Tính chính xác số lượng thẻ (unique cards) đã học/ôn trong ngày hôm nay
  const uniqueCardsToday = await CardProgress.countDocuments({
    userId,
    lastReviewedAt: { $gte: today }
  });

  // Cập nhật studyHistory
  const historyIndex = streak.studyHistory.findIndex(h => {
    const hDate = new Date(h.date);
    hDate.setHours(0, 0, 0, 0);
    return hDate.getTime() === today.getTime();
  });

  if (historyIndex >= 0) {
    streak.studyHistory[historyIndex].cardsStudied = uniqueCardsToday;
    streak.studyHistory[historyIndex].correctAnswers += session.correctAnswers;
    streak.studyHistory[historyIndex].setsStudied += 1;
  } else {
    streak.studyHistory.unshift({ 
      date: today, 
      cardsStudied: uniqueCardsToday, 
      correctAnswers: session.correctAnswers,
      setsStudied: 1 
    });
  }

  await streak.save();

  return session;
};

exports.getDailyPlan = async (userId, setId) => {
  // 1. Tìm hoặc tạo Progress
  let progress = await UserStudyProgress.findOne({ userId, setId });
  if (!progress) {
    progress = await UserStudyProgress.create({ userId, setId });
  }

  // 2. Kiểm tra qua ngày mới để reset newWordsToday
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  if (!progress.dailyResetAt || progress.dailyResetAt < todayStart) {
    progress.newWordsToday = 0;
    progress.dailyResetAt = todayStart;
    await progress.save();

    // Reset 30-40% thẻ đã thuộc sang ôn tập ưu tiên độ khó cao
    const memorizedCards = await CardProgress.find({ 
      userId, 
      progressId: progress._id, 
      status: 'memorized' 
    });

    if (memorizedCards.length > 0) {
      const percentage = 0.3 + Math.random() * 0.1; // 30% - 40%
      const numToReview = Math.ceil(memorizedCards.length * percentage);
      
      // Mức độ ưu tiên dựa trên difficulty: again (cao nhất) -> hard -> good -> easy
      const difficultyScore = {
        'again': 4,
        'hard': 3,
        'good': 2,
        'easy': 1
      };

      const sorted = memorizedCards.sort((a, b) => {
        const scoreA = difficultyScore[a.difficulty] || 0;
        const scoreB = difficultyScore[b.difficulty] || 0;
        if (scoreA !== scoreB) {
          return scoreB - scoreA; // Giảm dần
        }
        // Cùng mức ưu tiên thì xáo trộn ngẫu nhiên
        return 0.5 - Math.random();
      });

      const selected = sorted.slice(0, numToReview);
      const selectedIds = selected.map(c => c._id);
      
      await CardProgress.updateMany(
        { _id: { $in: selectedIds } },
        { $set: { status: 'review', nextReviewAt: new Date() } }
      );
    }
  }

  // 3. Lấy danh sách thẻ cần ôn (Review Cards)
  // Tất cả thẻ đang ở trạng thái learning hoặc review đều phải được ôn tập cho đến khi Đã nhớ
  const reviewCardProgresses = await CardProgress.find({
    userId,
    progressId: progress._id,
    status: { $in: ["learning", "review"] }
  }).populate("cardId");

  const reviewCards = reviewCardProgresses
    .map(cp => cp.cardId)
    .filter(c => c !== null); // Loại bỏ card bị xóa

  // 4. Lấy danh sách thẻ mới (New Cards)
  // Lấy danh sách các thẻ trong Set chưa có trong CardProgress của User
  const allCardProgresses = await CardProgress.find({ userId, progressId: progress._id });
  const learnedCardIds = allCardProgresses.map(cp => String(cp.cardId));
  const totalReviewing = allCardProgresses.filter(cp => cp.status === 'review').length;
  const totalLearned = allCardProgresses.filter(cp => cp.status === 'review' || cp.status === 'memorized').length;
  const totalMemorized = allCardProgresses.filter(cp => cp.status === 'memorized').length;

  const limitNew = Math.max(0, progress.dailyNewWordLimit - progress.newWordsToday);
  
  let newCards = [];
  if (limitNew > 0) {
    newCards = await Card.find({
      setId,
      isActive: true,
      _id: { $nin: learnedCardIds }
    }).limit(limitNew);
  }

  return {
    progress: {
      totalLearned: totalLearned,
      totalMemorized: totalMemorized,
      totalReviewing: totalReviewing,
      newWordsToday: progress.newWordsToday,
      dailyNewWordLimit: progress.dailyNewWordLimit
    },
    dailyPlan: {
      newCardsToLearn: newCards.length,
      cardsToReview: reviewCards.length,
      newCards,
      reviewCards
    }
  };
};

exports.getAllReviewCards = async (userId) => {
  // Lấy tất cả CardProgress của user mà status khác 'memorized' và khác 'new'
  const reviewCardProgresses = await CardProgress.find({
    userId,
    status: { $in: ["learning", "review"] }
  }).populate("cardId").lean();

  const reviewCards = reviewCardProgresses
    .map(cp => cp.cardId)
    .filter(c => c !== null); // Loại bỏ card bị xóa

  return reviewCards;
};

exports.getCardsStudiedToday = async (userId, setId) => {
  const progress = await UserStudyProgress.findOne({ userId, setId });
  if (!progress) {
    return [];
  }

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const cardProgresses = await CardProgress.find({
    userId,
    progressId: progress._id,
    lastReviewedAt: { $gte: todayStart },
    status: 'review'
  }).populate("cardId").lean();

  return cardProgresses
    .map(cp => cp.cardId)
    .filter(c => c !== null);
};

exports.getLearningCards = async (userId, setId) => {
  const progress = await UserStudyProgress.findOne({ userId, setId });
  
  // Lấy các thẻ đang ở trạng thái 'learning' nhưng CHƯA ĐƯỢC HỌC TRONG HÔM NAY
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  let learningCards = [];
  let learnedCardIds = [];
  
  if (progress) {
    const learningProgresses = await CardProgress.find({
      userId,
      progressId: progress._id,
      status: 'learning',
      $or: [
        { lastReviewedAt: { $lt: todayStart } },
        { lastReviewedAt: null }
      ]
    }).populate("cardId").lean();
    
    learningCards = learningProgresses.map(cp => cp.cardId).filter(c => c !== null);
    
    const allProgresses = await CardProgress.find({ userId, progressId: progress._id }, { cardId: 1 }).lean();
    learnedCardIds = allProgresses.map(cp => String(cp.cardId));
  }
  
  // Các thẻ mới (chưa có progress)
  const newCards = await Card.find({
    setId,
    isActive: true,
    _id: { $nin: learnedCardIds }
  }).lean();
  
  return [...learningCards, ...newCards];
};
