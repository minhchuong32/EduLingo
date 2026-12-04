const User = require("../models/User");
const UserStreak = require("../models/UserStreak");

const DEFAULT_XP_MAP = {
  lesson: 30,
  quiz: 50,
  flashcard: 15,
  speak: 25,
  listen: 25,
  grammar: 20,
  custom: 10
};

/**
 * Cập nhật XP và chuỗi hoạt động học tập (Streak) của người dùng
 * @param {string} userId - ID người dùng
 * @param {Object} actionData - Dữ liệu hành động học tập
 * @param {string} actionData.actionType - Loại hành động học tập ("lesson", "quiz", etc.)
 * @param {string} [actionData.actionId] - ID của bài học, bài quiz hoặc bộ thẻ
 * @param {number} [actionData.xp] - Số điểm XP tùy chọn truyền lên để ghi đè mặc định
 * @param {Object} [actionData.metadata] - Siêu dữ liệu khác (số câu đúng, số từ học, vv.)
 */
exports.updateUserXpAndStreak = async (userId, { actionType, actionId, xp, metadata }) => {
  // 1. Tính toán điểm XP
  let xpGained = DEFAULT_XP_MAP[actionType] || DEFAULT_XP_MAP.custom;
  if (typeof xp === "number" && xp >= 0) {
    xpGained = xp;
  }

  // 2. Cập nhật XP của User
  const user = await User.findById(userId);
  if (!user) {
    throw new Error("Không tìm thấy người dùng.");
  }
  user.xp = (user.xp || 0) + xpGained;
  await user.save();

  // 3. Cập nhật UserStreak
  let streak = await UserStreak.findOne({ userId });
  if (!streak) {
    streak = new UserStreak({ userId });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streakUpdated = false;

  if (streak.lastStudyDate) {
    const lastDate = new Date(streak.lastStudyDate);
    lastDate.setHours(0, 0, 0, 0);
    const diffTime = today.getTime() - lastDate.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      // Ngày học tiếp theo liên tục
      streak.currentStreak += 1;
      streak.longestStreak = Math.max(streak.currentStreak, streak.longestStreak);
      streak.totalDaysStudied += 1;
      streakUpdated = true;
    } else if (diffDays > 1) {
      // Bị ngắt chuỗi học tập
      streak.currentStreak = 1;
      streak.totalDaysStudied += 1;
      streakUpdated = true;
    } else {
      // diffDays === 0: Đã học trong ngày hôm nay, giữ nguyên chuỗi
    }
  } else {
    // Lần học đầu tiên
    streak.currentStreak = 1;
    streak.longestStreak = 1;
    streak.totalDaysStudied = 1;
    streakUpdated = true;
  }

  streak.lastStudyDate = today;

  // 4. Cập nhật studyHistory cho heatmap
  const historyIndex = streak.studyHistory.findIndex(h => {
    const hDate = new Date(h.date);
    hDate.setHours(0, 0, 0, 0);
    return hDate.getTime() === today.getTime();
  });

  const cardsCount = (metadata && typeof metadata.cardsStudied === 'number') ? metadata.cardsStudied : 0;
  const correctCount = (metadata && typeof metadata.correctAnswers === 'number') ? metadata.correctAnswers : 0;

  if (historyIndex >= 0) {
    streak.studyHistory[historyIndex].setsStudied += 1;
    if (cardsCount > 0) {
      streak.studyHistory[historyIndex].cardsStudied += cardsCount;
    }
    if (correctCount > 0) {
      streak.studyHistory[historyIndex].correctAnswers += correctCount;
    }
  } else {
    streak.studyHistory.unshift({
      date: today,
      cardsStudied: cardsCount,
      correctAnswers: correctCount,
      setsStudied: 1
    });
  }

  if (cardsCount > 0) {
    streak.totalCardsAllTime = (streak.totalCardsAllTime || 0) + cardsCount;
  }

  await streak.save();

  return {
    xpGained,
    totalXp: user.xp,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    totalDaysStudied: streak.totalDaysStudied,
    streakUpdated
  };
};
