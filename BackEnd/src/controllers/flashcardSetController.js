const flashcardSetService = require("../services/flashcardSetService");
const httpStatus = require("http-status").status || require("http-status");

const createFlashCardSet = async (req, res) => {
    try {
        const userId = req.user.id;
        const newSet = await flashcardSetService.createFlashcardSet(req.body, userId);
        return res.status(httpStatus.CREATED).json(newSet);
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi tạo bộ thẻ mới.",
            error: error.message,
        });
    }
};

const getFlashCardSetById = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;
        const flashcardSet = await flashcardSetService.getFlashcardSetById(id, user?.id, user?.role);
        return res.status(httpStatus.OK).json(flashcardSet);
    } catch (error) {
        if (error.message === "FLASHCARD_SET_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ." });
        }
        if (error.message === "UNAUTHORIZED") {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền truy cập bộ thẻ này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi lấy chi tiết bộ thẻ.",
            error: error.message,
        });
    }
};

const getAllFlashCardSets = async (req, res) => {
    try {
        const user = req.user;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const filters = {
            search: req.query.search || "",
            tag: req.query.tag || "",
            createdBy: req.query.createdBy || "",
            mine: req.query.mine || "",
            learning: req.query.learning || "",
        };

        const result = await flashcardSetService.getFlashcardSets(
            { ...filters, page, limit },
            user?.id,
            user?.role
        );
        return res.status(httpStatus.OK).json(result);
    } catch (error) {
        if (error.message === "UNAUTHORIZED") {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi tải danh sách bộ thẻ.",
            error: error.message,
        });
    }
};

const updateFlashCardSet = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;
        const updatedSet = await flashcardSetService.updateFlashcardSet(id, req.body, user?.id, user?.role);
        return res.status(httpStatus.OK).json(updatedSet);
    } catch (error) {
        if (error.message === "FLASHCARD_SET_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ để chỉnh sửa." });
        }
        if (error.message === "UNAUTHORIZED") {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền chỉnh sửa bộ thẻ này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi cập nhật bộ thẻ.",
            error: error.message,
        });
    }
};

const deleteFlashCardSet = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;
        await flashcardSetService.deleteFlashcardSet(id, user?.id, user?.role);
        return res.status(httpStatus.OK).json({ message: "Xóa bộ thẻ thành công." });
    } catch (error) {
        if (error.message === "FLASHCARD_SET_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ để xóa." });
        }
        if (error.message === "UNAUTHORIZED") {
            return res.status(httpStatus.UNAUTHORIZED).json({ message: "Bạn chưa đăng nhập hoặc phiên làm việc đã kết thúc." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền xóa bộ thẻ này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi xóa bộ thẻ.",
            error: error.message,
        });
    }
};

const importCards = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;
        
        if (!req.file) {
            return res.status(httpStatus.BAD_REQUEST).json({ message: "Vui lòng chọn file CSV." });
        }

        const result = await flashcardSetService.importFlashcards(id, req.file.path, user?.id, user?.role);
        
        // Xóa file tạm
        const fs = require("fs");
        fs.unlinkSync(req.file.path);

        return res.status(httpStatus.OK).json({ message: `Import thành công ${result.importedCount} từ vựng.` });
    } catch (error) {
        if (req.file) {
            const fs = require("fs");
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        }

        if (error.message === "FLASHCARD_SET_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền import vào bộ thẻ này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi import file CSV.",
            error: error.message,
        });
    }
};

const exportCards = async (req, res) => {
    try {
        const { id } = req.params;
        const user = req.user;
        
        const csvData = await flashcardSetService.exportFlashcards(id, user?.id, user?.role);
        
        // Thêm BOM (Byte Order Mark) để Excel mở tiếng Việt không bị lỗi font
        const BOM = "\uFEFF";
        
        res.setHeader("Content-Type", "text/csv; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="flashcards_${id}.csv"`);
        return res.status(httpStatus.OK).send(BOM + csvData);
    } catch (error) {
        if (error.message === "FLASHCARD_SET_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bộ thẻ." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền export bộ thẻ này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi export file CSV.",
            error: error.message,
        });
    }
};

module.exports = {
    createFlashCardSet,
    getFlashCardSetById,
    getAllFlashCardSets,
    updateFlashCardSet,
    deleteFlashCardSet,
    importCards,
    exportCards,
};
