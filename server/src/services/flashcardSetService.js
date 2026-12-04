const FlashcardSet = require("../models/FlashcardSet");
const Card = require("../models/Card");
const fs = require("fs");
const csv = require("csv-parser");
const { Parser } = require("json2csv");
const UserStudyProgress = require("../models/UserStudyProgress");

/**
 * Tạo bộ thẻ mới
 */
const createFlashcardSet = async (setData, userId) => {
  const flashcardSet = new FlashcardSet({
    ...setData,
    createdBy: userId,
  });
  return await flashcardSet.save();
};

/**
 * Lấy danh sách bộ thẻ kèm phân quyền hiển thị, phân trang và tìm kiếm
 */
const getFlashcardSets = async (queryFilters = {}, userId, userRole) => {
  const page = parseInt(queryFilters.page) || 1;
  const limit = parseInt(queryFilters.limit) || 10;
  const skip = (page - 1) * limit;

  let query = {};

  // 1. Phân quyền hiển thị (isPublic)
  if (queryFilters.learning === "true") {
    if (!userId) {
      throw new Error("UNAUTHORIZED");
    }
    const progresses = await UserStudyProgress.find({ userId }, "setId");
    const setIds = progresses.map((p) => p.setId);
    query._id = { $in: setIds };
  } else if (queryFilters.mine === "true") {
    if (!userId) {
      throw new Error("UNAUTHORIZED");
    }
    // Chỉ lấy bộ thẻ do chính user đó tạo (kể cả private)
    query.createdBy = userId;
  } else if (queryFilters.createdBy) {
    // Xem bộ thẻ public của một user cụ thể (theo userId)
    query.createdBy = queryFilters.createdBy;
    query.isPublic = true;
  } else if (userRole === "admin" || userRole === "manager") {
    // Truy vấn tất cả bộ thẻ
    query = {};
  } else {
    // Chỉ xem các bộ thẻ public
    query.isPublic = true;
  }

  // 2. Tìm kiếm theo từ khóa (title hoặc tags)
  if (queryFilters.search) {
    const searchRegex = { $regex: queryFilters.search, $options: "i" };
    const searchCondition = {
      $or: [
        { title: searchRegex },
        { tags: searchRegex }
      ]
    };

    if (query.$or) {
      // Kết hợp điều kiện $or phân quyền và $or tìm kiếm bằng $and
      query = {
        $and: [
          { $or: query.$or },
          searchCondition
        ]
      };
    } else {
      query = {
        ...query,
        ...searchCondition
      };
    }
  }


  const [sets, totalSets] = await Promise.all([
    FlashcardSet.find(query)
      .populate("createdBy", "username email profile")
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    FlashcardSet.countDocuments(query),
  ]);

  return {
    sets,
    pagination: {
      totalItems: totalSets,
      totalPages: Math.ceil(totalSets / limit),
      currentPage: page,
      limit: limit,
    },
  };
};

/**
 * Lấy chi tiết bộ thẻ và kiểm tra bảo mật
 */
const getFlashcardSetById = async (setId, userId, userRole) => {
  const set = await FlashcardSet.findById(setId).populate("createdBy", "username email profile");
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Kiểm tra bảo mật
  if (set.isPublic === false) {
    const isOwner = userId && set.createdBy._id.toString() === userId;
    const isAdminOrManager = userRole === "admin" || userRole === "manager";
    if (!isOwner && !isAdminOrManager) {
      throw new Error("FORBIDDEN");
    }
  }

  return set;
};

/**
 * Cập nhật thông tin bộ thẻ
 */
const updateFlashcardSet = async (setId, updateData, userId, userRole) => {
  const set = await FlashcardSet.findById(setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Kiểm tra quyền chỉnh sửa
  const isOwner = userId && set.createdBy.toString() === userId;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";
  if (!isOwner && !isAdminOrManager) {
    throw new Error("FORBIDDEN");
  }

  // Cập nhật dữ liệu
  const allowedFields = ["title", "description", "thumbnailUrl", "tags", "isPublic"];
  allowedFields.forEach((field) => {
    if (updateData[field] !== undefined) {
      set[field] = updateData[field];
    }
  });

  return await set.save();
};

/**
 * Xóa bộ thẻ và cascade delete các card con thuộc bộ thẻ
 */
const deleteFlashcardSet = async (setId, userId, userRole) => {
  const set = await FlashcardSet.findById(setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  // Kiểm tra quyền xóa
  const isOwner = userId && set.createdBy.toString() === userId;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";
  if (!isOwner && !isAdminOrManager) {
    throw new Error("FORBIDDEN");
  }

  // Xóa bộ thẻ khỏi DB
  await FlashcardSet.deleteOne({ _id: setId });

  // Cascade Delete: Xóa toàn bộ các thẻ con thuộc bộ thẻ này
  await Card.deleteMany({ setId });

  return { success: true };
};

/**
 * Import từ vựng từ CSV
 */
const importFlashcards = async (setId, fileBuffer, userId, userRole) => {
  const { Readable } = require("stream");
  const set = await FlashcardSet.findById(setId);
  if (!set) {
    throw new Error("FLASHCARD_SET_NOT_FOUND");
  }

  const isOwner = userId && set.createdBy.toString() === userId;
  const isAdminOrManager = userRole === "admin" || userRole === "manager";
  if (!isOwner && !isAdminOrManager) {
    throw new Error("FORBIDDEN");
  }

  const results = [];
  return new Promise((resolve, reject) => {
    Readable.from(fileBuffer)
      .pipe(csv())
      .on("data", (data) => {
        // Tự động nhận diện các cột phổ biến
        const term = data.term || data.Word || data.word;
        const definitionVi = data.definitionVi || data.definition || data.Meaning || data.meaning || data.meaningVi;

        if (term && definitionVi) {
          results.push({
            setId: set._id,
            term: term.trim(),
            definitionVi: definitionVi.trim(),
            pronunciation: data.pronunciation || "",
            partOfSpeech: data.partOfSpeech || "",
            exampleSentence: data.exampleSentence || "",
            exampleSentenceVi: data.exampleSentenceVi || "",
            collocations: data.collocations ? data.collocations.split(",").map(c => c.trim()) : [],
            relatedWords: data.relatedWords ? data.relatedWords.split(",").map(w => w.trim()) : [],
            note: data.note || "",
            isActive: true,
          });
        }
      })
      .on("end", async () => {
        try {
          if (results.length > 0) {
            await Card.insertMany(results);
            set.totalCards += results.length;
            await set.save();
          }
          resolve({ importedCount: results.length });
        } catch (err) {
          reject(err);
        }
      })
      .on("error", (err) => reject(err));
  });
};

/**
 * Export từ vựng ra CSV
 */
const exportFlashcards = async (setId, userId, userRole) => {
  await getFlashcardSetById(setId, userId, userRole); // Dùng lại logic kiểm tra phân quyền xem

  const cards = await Card.find({ setId });
  const fields = [
    "term",
    "pronunciation",
    "partOfSpeech",
    "definitionVi",
    "exampleSentence",
    "exampleSentenceVi",
    "collocations",
    "relatedWords",
    "note",
  ];
  const opts = { fields };

  try {
    const parser = new Parser(opts);
    const csvData = parser.parse(cards.map((c) => c.toObject()));
    return csvData;
  } catch (err) {
    throw new Error("EXPORT_FAILED");
  }
};

module.exports = {
  createFlashcardSet,
  getFlashcardSets,
  getFlashcardSetById,
  updateFlashcardSet,
  deleteFlashcardSet,
  importFlashcards,
  exportFlashcards,
};
