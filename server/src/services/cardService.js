const Card = require("../models/Card");
const FlashcardSet = require("../models/FlashcardSet");

/**
 * Tạo thẻ từ mới
 */
const createCard = async (setId, cardData, userId, userRole) => {
  const set = await FlashcardSet.findById(setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Quyền: Chỉ chủ bộ thẻ hoặc Admin/Manager
  const isOwner = userId && set.createdBy.toString() === userId;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";
  if (!isOwner && !isAdminOrManager) {
    throw new Error("FORBIDDEN");
  }

  const card = new Card({
    ...cardData,
    setId,
  });

  await card.save();

  // Cập nhật cache totalCards trong FlashcardSet
  await FlashcardSet.findByIdAndUpdate(setId, { $inc: { totalCards: 1 } });

  return card;
};

/**
 * Lấy danh sách thẻ từ thuộc bộ thẻ
 */
const getCardsBySetId = async (setId, userId, userRole) => {
  const set = await FlashcardSet.findById(setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Quyền xem: Nếu bộ thẻ private, phải là chủ bộ thẻ hoặc Admin/Manager
  if (set.isPublic === false) {
    const isOwner = userId && set.createdBy.toString() === userId;
    const isAdminOrManager = userRole === "admin" || userRole === "manager";
    if (!isOwner && !isAdminOrManager) {
      throw new Error("FORBIDDEN");
    }
  }

  return await Card.find({ setId }).sort({ orderIndex: 1, createdAt: 1 });
};

const getCardDetail = async (cardId, userId, userRole) => {
  const card = await Card.findById(cardId);
  if (!card) {
    throw new Error("CARD_NOT_FOUND");
  }

  const set = await FlashcardSet.findById(card.setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Quyền xem: Nếu bộ thẻ private, phải là chủ bộ thẻ hoặc Admin/Manager
  if (set.isPublic === false) {
    const isOwner = userId && set.createdBy.toString() === userId;
    const isAdminOrManager = userRole === "admin" || userRole === "manager";
    if (!isOwner && !isAdminOrManager) {
      throw new Error("FORBIDDEN");
    }
  }

  return card;
};
/**
 * Cập nhật thẻ từ
 */
const updateCard = async (cardId, updateData, userId, userRole) => {
  const card = await Card.findById(cardId);
  if (!card) {
    throw new Error("CARD_NOT_FOUND");
  }

  const set = await FlashcardSet.findById(card.setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Quyền: Chỉ chủ bộ thẻ hoặc Admin/Manager
  const isOwner = userId && set.createdBy.toString() === userId;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";
  if (!isOwner && !isAdminOrManager) {
    throw new Error("FORBIDDEN");
  }

  // Cập nhật các trường dữ liệu
  const allowedFields = [
    "term",
    "pronunciation",
    "partOfSpeech",
    "definitionVi",
    "exampleSentence",
    "exampleSentenceVi",
    "collocations",
    "relatedWords",
    "note",
    "imageUrl",
    "audioUrl",
    "orderIndex",
    "isActive",
  ];

  allowedFields.forEach((field) => {
    if (updateData[field] !== undefined) {
      card[field] = updateData[field];
    }
  });

  return await card.save();
};

/**
 * Xóa thẻ từ
 */
const deleteCard = async (cardId, userId, userRole) => {
  const card = await Card.findById(cardId);
  if (!card) {
    throw new Error("CARD_NOT_FOUND");
  }

  const set = await FlashcardSet.findById(card.setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Quyền: Chỉ chủ bộ thẻ hoặc Admin/Manager
  const isOwner = userId && set.createdBy.toString() === userId;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";
  if (!isOwner && !isAdminOrManager) {
    throw new Error("FORBIDDEN");
  }

  await Card.deleteOne({ _id: cardId });

  // Giảm cache totalCards trong FlashcardSet
  await FlashcardSet.findByIdAndUpdate(card.setId, { $inc: { totalCards: -1 } });

  return { success: true };
};

module.exports = {
  createCard,
  getCardsBySetId,
  getCardDetail,
  updateCard,
  deleteCard,
};
