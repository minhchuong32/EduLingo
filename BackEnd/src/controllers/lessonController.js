const httpStatus = require("http-status").status || require("http-status");
const lessonService = require("../services/lessonService");

/**
 * POST /api/v1/courses/:courseId/lessons
 * Teacher tạo bài học mới trong khóa học của mình.
 */
const createLesson = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;
    const newLesson = await lessonService.createLesson(courseId, req.body, userId);
    return res.status(httpStatus.CREATED).json(newLesson);
  } catch (error) {
    if (error.message === "COURSE_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền thêm bài học vào khóa học này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi tạo bài học.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/courses/:courseId/lessons
 * Lấy danh sách bài học của khóa học — public.
 */
const getLessonsByCourse = async (req, res) => {
  try {
    const { courseId } = req.params;
    const lessons = await lessonService.getLessonsByCourseId(courseId);
    return res.status(httpStatus.OK).json(lessons);
  } catch (error) {
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi tải danh sách bài học.",
      error: error.message,
    });
  }
};

/**
 * GET /api/v1/lessons/:id
 * Xem chi tiết bài học — public.
 */
const getLessonDetail = async (req, res) => {
  try {
    const { id } = req.params;
    const lesson = await lessonService.getLessonById(id);
    return res.status(httpStatus.OK).json(lesson);
  } catch (error) {
    if (error.message === "LESSON_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bài học." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi lấy chi tiết bài học.",
      error: error.message,
    });
  }
};

/**
 * PUT /api/v1/lessons/:id
 * Teacher cập nhật bài học — chỉ teacher sở hữu khóa học mới được phép.
 */
const updateLesson = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const updatedLesson = await lessonService.updateLesson(id, req.body, userId);
    return res.status(httpStatus.OK).json(updatedLesson);
  } catch (error) {
    if (error.message === "LESSON_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bài học." });
    }
    if (error.message === "COURSE_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền chỉnh sửa bài học này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi cập nhật bài học.",
      error: error.message,
    });
  }
};

/**
 * DELETE /api/v1/lessons/:id
 * Teacher xóa bài học — chỉ teacher sở hữu khóa học mới được phép.
 */
const deleteLesson = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    await lessonService.deleteLesson(id, userId);
    return res.status(httpStatus.OK).json({ message: "Xóa bài học thành công." });
  } catch (error) {
    if (error.message === "LESSON_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy bài học." });
    }
    if (error.message === "COURSE_NOT_FOUND") {
      return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
    }
    if (error.message === "FORBIDDEN") {
      return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền xóa bài học này." });
    }
    return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
      message: "Lỗi khi xóa bài học.",
      error: error.message,
    });
  }
};

module.exports = {
  createLesson,
  getLessonsByCourse,
  getLessonDetail,
  updateLesson,
  deleteLesson,
};
