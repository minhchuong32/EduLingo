const cardService = require("../services/cardService");
const httpStatus = require("http-status").status || require("http-status");

const createCard = async (req, res) => {
  try {
    const { setId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const newCard = await cardService.createCard(setId, req.body, userId, userRole);
    return res.status(httpStatus.CREATED).json(newCard);
  } catch (error) {
    if (error.message === "FLASHCARD_SET_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ tương ứng." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền thêm thẻ vào bộ thẻ này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi tạo thẻ từ mới.",
      error: error.message,
    });
  }
};

const getCardsBySetId = async (req, res) => {
  try {
    const { setId } = req.params;
    const user = req.user; // Có thể có hoặc không từ parseTokenOptional

    const cards = await cardService.getCardsBySetId(setId, user?.id, user?.role);
    return res.status(httpStatus.OK).json(cards);
  } catch (error) {
    if (error.message === "FLASHCARD_SET_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền xem các thẻ thuộc bộ thẻ này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi tải danh sách thẻ từ.",
      error: error.message,
    });
  }
};

const getCardDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user; // Có thể có hoặc không từ parseTokenOptional

    const card = await cardService.getCardDetail(id, user?.id, user?.role);
    return res.status(httpStatus.OK).json(card);
  } catch (error) {
    if (error.message === "CARD_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy thẻ từ." });
    }
    if (error.message === "FLASHCARD_SET_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ tương ứng." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền xem thẻ từ này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi tải thẻ từ.",
      error: error.message,
    });
  }
};

const updateCard = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const updatedCard = await cardService.updateCard(id, req.body, userId, userRole);
    return res.status(httpStatus.OK).json(updatedCard);
  } catch (error) {
    if (error.message === "CARD_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy thẻ từ cần sửa." });
    }
    if (error.message === "FLASHCARD_SET_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ tương ứng." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền chỉnh sửa thẻ từ này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi cập nhật thẻ từ.",
      error: error.message,
    });
  }
};

const deleteCard = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    await cardService.deleteCard(id, userId, userRole);
    return res.status(httpStatus.OK).json({ message: "Xóa thẻ từ thành công." });
  } catch (error) {
    if (error.message === "CARD_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy thẻ từ cần xóa." });
    }
    if (error.message === "FLASHCARD_SET_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ tương ứng." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền xóa thẻ từ này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi xóa thẻ từ.",
      error: error.message,
    });
  }
};

module.exports = {
  createCard,
  getCardsBySetId,
  getCardDetail,
  updateCard,
  deleteCard,
};
