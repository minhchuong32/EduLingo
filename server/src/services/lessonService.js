const Course = require("../models/Course");
const Lesson = require("../models/Lesson");

/**
 * Tạo bài học mới thuộc khóa học của giáo viên.
 * Tự động tính orderIndex nếu không được cung cấp.
 */
const createLesson = async (courseId, lessonData, userId) => {
  // 1. Kiểm tra khóa học tồn tại
  const course = await Course.findById(courseId);
  if (!course) {
    const err = new Error("COURSE_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  // 2. Kiểm tra quyền sở hữu
  if (course.teacherId.toString() !== userId) {
    const err = new Error("FORBIDDEN");
    err.statusCode = 403;
    throw err;
  }

  // 3. Tính orderIndex tự động nếu không truyền vào
  let { orderIndex } = lessonData;
  if (orderIndex === undefined || orderIndex === null) {
    const lastLesson = await Lesson.findOne({ courseId })
      .sort({ orderIndex: -1 })
      .select("orderIndex");
    orderIndex = lastLesson ? lastLesson.orderIndex + 1 : 0;
  }

  // 4. Tạo bài học
  const newLesson = new Lesson({
    ...lessonData,
    courseId,
    orderIndex,
  });
  await newLesson.save();

  // 5. Cập nhật cache totalLessons trong Course (Chỉ đếm bài giảng, loại trừ chương và bài tập/kiểm tra)
  const totalLessons = await Lesson.countDocuments({ 
    courseId, 
    isActive: true,
    title: { $not: /^\[SECTION\]/ },
    type: { $ne: 'quiz' }
  });
  await Course.findByIdAndUpdate(courseId, { totalLessons });

  return newLesson;
};

/**
 * Lấy danh sách bài học của một khóa học — public.
 * Sắp xếp theo orderIndex tăng dần.
 */
const getLessonsByCourseId = async (courseId) => {
  const lessons = await Lesson.find({ courseId, isActive: true })
    .sort({ orderIndex: 1 });
  return lessons;
};

/**
 * Lấy chi tiết một bài học — public.
 */
const getLessonById = async (lessonId) => {
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    const err = new Error("LESSON_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }
  return lesson;
};

/**
 * Cập nhật thông tin bài học.
 * Chỉ teacher sở hữu khóa học mới được cập nhật.
 */
const updateLesson = async (lessonId, updateData, userId) => {
  // 1. Tìm bài học
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    const err = new Error("LESSON_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  // 2. Tìm khóa học để kiểm tra quyền sở hữu
  const course = await Course.findById(lesson.courseId);
  if (!course) {
    const err = new Error("COURSE_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  // 3. Kiểm tra quyền sở hữu
  if (course.teacherId.toString() !== userId) {
    const err = new Error("FORBIDDEN");
    err.statusCode = 403;
    throw err;
  }

  // 4. Cập nhật bài học
  const updatedLesson = await Lesson.findByIdAndUpdate(
    lessonId,
    { $set: updateData },
    { new: true, runValidators: true }
  );

  return updatedLesson;
};

/**
 * Xóa bài học.
 * Chỉ teacher sở hữu khóa học mới được xóa.
 * Cập nhật lại totalLessons trong Course sau khi xóa.
 */
const deleteLesson = async (lessonId, userId) => {
  // 1. Tìm bài học
  const lesson = await Lesson.findById(lessonId);
  if (!lesson) {
    const err = new Error("LESSON_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  // 2. Tìm khóa học để kiểm tra quyền sở hữu
  const course = await Course.findById(lesson.courseId);
  if (!course) {
    const err = new Error("COURSE_NOT_FOUND");
    err.statusCode = 404;
    throw err;
  }

  // 3. Kiểm tra quyền sở hữu
  if (course.teacherId.toString() !== userId) {
    const err = new Error("FORBIDDEN");
    err.statusCode = 403;
    throw err;
  }

  // 4. Xóa bài học
  const courseId = lesson.courseId;
  await Lesson.findByIdAndDelete(lessonId);

  // 5. Cập nhật lại cache totalLessons (Chỉ đếm bài giảng, loại trừ chương và bài tập/kiểm tra)
  const totalLessons = await Lesson.countDocuments({ 
    courseId, 
    isActive: true,
    title: { $not: /^\[SECTION\]/ },
    type: { $ne: 'quiz' }
  });
  await Course.findByIdAndUpdate(courseId, { totalLessons });
};

module.exports = {
  createLesson,
  getLessonsByCourseId,
  getLessonById,
  updateLesson,
  deleteLesson,
};
