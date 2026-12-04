const httpStatus = require("http-status").status;
const courseService = require("../services/courseService.js");
const userStatsService = require("../services/userStatsService.js");
const getAllCourses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 9;
        const filters = {
            search: req.query.search || "",
            category: req.query.category || "All",
            priceType: req.query.priceType || "all",
            level: req.query.level || "All",
            sortBy: req.query.sortBy || "newest"
        };

        const courses = await courseService.getAllCourses(page, limit, filters);

        let coursesResult = courses.courses.map(c => c.toObject());
        
        if (req.user && req.user.id) {
            const Enrollment = require("../models/Enrollment");
            const userEnrollments = await Enrollment.find({
                userId: req.user.id,
                status: "active"
            });
            const enrolledCourseIds = new Set(userEnrollments.map(e => e.courseId.toString()));
            
            coursesResult = coursesResult.map(c => ({
                ...c,
                isEnrolled: enrolledCourseIds.has(c._id.toString())
            }));
        }

        return res.status(httpStatus.OK).json({
            courses: coursesResult,
            pagination: courses.pagination
        });
    }
    catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Error in fetching courses",
            error: error.message
        })
    }
}
const getCourseDetail = async (req, res) => {
    try {
        const { id } = req.params;
        const course = await courseService.getCourseById(id);
        if (!course) {
            return res.status(httpStatus.NOT_FOUND).json({
                message: "Course not found"
            });
        }

        let isEnrolled = false;
        let enrollment = null;
        let pendingGradingLessons = [];
        let lessonScores = {};
        if (req.user && req.user.id) {
            const Enrollment = require("../models/Enrollment");
            enrollment = await Enrollment.findOne({
                userId: req.user.id,
                courseId: id,
                status: "active"
            });
            if (enrollment) {
                isEnrolled = true;
                
                // Lấy thông tin bài làm để trích xuất pending & scores
                const QuizAttempt = require("../models/QuizAttempt");
                const userAttempts = await QuizAttempt.find({
                    userId: req.user.id,
                    courseId: id,
                }).sort({ createdAt: -1 });
                
                userAttempts.forEach(a => {
                    const lId = a.lessonId.toString();
                    if (!a.isGraded) {
                        if (!pendingGradingLessons.includes(lId)) {
                            pendingGradingLessons.push(lId);
                        }
                    } else if (lessonScores[lId] === undefined) {
                        // Lưu điểm của lần làm gần nhất đã chấm
                        lessonScores[lId] = a.score;
                    }
                });
            }
        }

        return res.status(httpStatus.OK).json({
            ...course.toObject(),
            isEnrolled,
            enrollment,
            pendingGradingLessons,
            lessonScores
        });
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Error in fetching course detail",
            error: error.message
        });
    }
};

const createCourse = async (req, res) => {
    try {
        const teacherId = req.user.id;
        const newCourse = await courseService.createCourse(req.body, teacherId);
        return res.status(httpStatus.CREATED).json(newCourse);
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi tạo khóa học.",
            error: error.message,
        });
    }
};

const submitCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const course = await courseService.submitCourseForApproval(id, userId);
        return res.status(httpStatus.OK).json({
            message: "Gửi yêu cầu phê duyệt thành công. Khóa học đang chờ admin xét duyệt.",
            course,
        });
    } catch (error) {
        if (error.message === "COURSE_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền gửi duyệt khóa học này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi gửi yêu cầu phê duyệt.",
            error: error.message,
        });
    }
};

const getPendingCourses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const result = await courseService.getPendingCourses(page, limit);
        return res.status(httpStatus.OK).json(result);
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi lấy danh sách khóa học chờ duyệt.",
            error: error.message,
        });
    }
};

const moderateCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, reviewNote } = req.body;
        const course = await courseService.moderateCourse(id, { status, reviewNote });

        const message = status === "published"
            ? "Khóa học đã được phê duyệt và đăng bán thành công."
            : "Khóa học đã bị từ chối. Giáo viên sẽ nhận được phản hồi để chỉnh sửa.";

        return res.status(httpStatus.OK).json({ message, course });
    } catch (error) {
        if (error.message === "COURSE_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
        }
        if (error.message === "COURSE_NOT_PENDING") {
            return res.status(httpStatus.BAD_REQUEST).json({ message: "Chỉ có thể phê duyệt khóa học đang ở trạng thái 'pending'." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi phê duyệt khóa học.",
            error: error.message,
        });
    }
};

const getMyCourses = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await courseService.getMyCourses(userId);
        return res.status(httpStatus.OK).json(result);
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi lấy danh sách khóa học của bạn.",
            error: error.message,
        });
    }
};

const updateCourse = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const updatedCourse = await courseService.updateCourse(id, req.body, userId);
        return res.status(httpStatus.OK).json(updatedCourse);
    } catch (error) {
        if (error.message === "COURSE_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
        }
        if (error.message === "FORBIDDEN") {
            return res.status(httpStatus.FORBIDDEN).json({ message: "Bạn không có quyền chỉnh sửa khóa học này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi cập nhật khóa học.",
            error: error.message,
        });
    }
};

const completeLesson = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const enrollment = await courseService.completeLesson(id, userId);

        let xpGained = 0;
        let totalXp = 0;
        let currentStreak = 0;
        try {
            const xpResult = await userStatsService.updateUserXpAndStreak(userId, {
                actionType: "lesson",
                actionId: id
            });
            xpGained = xpResult.xpGained;
            totalXp = xpResult.totalXp;
            currentStreak = xpResult.currentStreak;
        } catch (xpErr) {
            console.error("Error updating XP in completeLesson:", xpErr);
        }

        return res.status(httpStatus.OK).json({ 
            message: `Đã đánh dấu hoàn thành bài học! (+${xpGained} XP)`, 
            progressPercent: enrollment.progressPercent,
            xpGained,
            totalXp,
            currentStreak
        });
    } catch (error) {
        if (error.message === "ENROLLMENT_NOT_FOUND") {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Bạn chưa đăng ký khóa học này." });
        }
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({
            message: "Lỗi khi cập nhật tiến độ.",
            error: error.message,
        });
    }
};

const submitQuizAttempt = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const { answers, score, passed, isGraded } = req.body;
        
        const QuizAttempt = require("../models/QuizAttempt");
        const attempt = new QuizAttempt({
            userId: req.user.id,
            courseId,
            lessonId,
            answers,
            score,
            passed,
            isGraded: isGraded !== undefined ? isGraded : true
        });
        await attempt.save();

        let xpGained = 0;
        let xpResult = null;

        if (passed) {
            const Enrollment = require("../models/Enrollment");
            await Enrollment.updateOne(
                { userId: req.user.id, courseId, status: "active" },
                { $addToSet: { completedQuizzes: lessonId } }
            );

            try {
                xpResult = await userStatsService.updateUserXpAndStreak(req.user.id, {
                    actionType: "quiz",
                    actionId: lessonId
                });
                xpGained = xpResult.xpGained;
            } catch (xpErr) {
                console.error("Error updating XP in submitQuizAttempt:", xpErr);
            }
        }

        return res.status(200).json({ 
            message: passed ? `Nộp bài thành công! Bạn được cộng +${xpGained} XP.` : "Nộp bài thành công!", 
            attempt,
            xpGained,
            xpResult
        });
    } catch (error) {
        return res.status(500).json({ message: "Error submitting attempt", error: error.message });
    }
}

const getQuizAttempts = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        const QuizAttempt = require("../models/QuizAttempt");
        
        const attempts = await QuizAttempt.find({
            userId: req.user.id,
            courseId,
            lessonId
        }).sort({ createdAt: -1 });

        return res.status(200).json({ attempts });
    } catch (error) {
        return res.status(500).json({ message: "Error fetching attempts", error: error.message });
    }
}

const getLessonAttemptsByTeacher = async (req, res) => {
    try {
        const { courseId, lessonId } = req.params;
        
        // Kiểm tra quyền: Người gọi phải là giảng viên của khóa học
        const Course = require("../models/Course");
        const course = await Course.findOne({ _id: courseId, teacherId: req.user.id });
        if (!course) {
            return res.status(403).json({ message: "Không có quyền truy cập khóa học này" });
        }

        const QuizAttempt = require("../models/QuizAttempt");
        const attempts = await QuizAttempt.find({ courseId, lessonId })
            .populate("userId", "username email profile.fullName profile.avatarUrl")
            .sort({ createdAt: -1 });

        return res.status(200).json({ attempts });
    } catch (error) {
        return res.status(500).json({ message: "Error fetching attempts", error: error.message });
    }
}

const gradeAttempt = async (req, res) => {
    try {
        const { attemptId } = req.params;
        const { score, passed, feedback } = req.body;

        const QuizAttempt = require("../models/QuizAttempt");
        const attempt = await QuizAttempt.findById(attemptId).populate("courseId");
        
        if (!attempt) return res.status(404).json({ message: "Không tìm thấy bài nộp" });
        
        // Kiểm tra quyền (chỉ giảng viên khóa học mới được chấm điểm)
        if (attempt.courseId.teacherId.toString() !== req.user.id) {
            return res.status(403).json({ message: "Bạn không có quyền chấm bài này" });
        }

        attempt.score = score;
        attempt.passed = passed;
        attempt.isGraded = true;
        attempt.teacherFeedback = feedback;
        await attempt.save();

        if (passed) {
            const Enrollment = require("../models/Enrollment");
            await Enrollment.updateOne(
                { userId: attempt.userId, courseId: attempt.courseId._id, status: "active" },
                { $addToSet: { completedQuizzes: attempt.lessonId } }
            );
        }

        return res.status(200).json({ message: "Đã chấm điểm thành công", attempt });
    } catch (error) {
        return res.status(500).json({ message: "Lỗi chấm điểm", error: error.message });
    }
}

// ============== ADMIN COURSE MANAGEMENT ==============

const getAdminCourseStats = async (req, res) => {
    try {
        const Course = require("../models/Course");
        const [total, published, pending, rejected, archived, revenueAgg] = await Promise.all([
            Course.countDocuments(),
            Course.countDocuments({ status: "published" }),
            Course.countDocuments({ status: "pending" }),
            Course.countDocuments({ status: "rejected" }),
            Course.countDocuments({ status: "archived" }),
            Course.aggregate([{ $group: { _id: null, totalRevenue: { $sum: "$totalRevenue" } } }]),
        ]);
        const totalRevenue = revenueAgg[0]?.totalRevenue ?? 0;
        return res.status(httpStatus.OK).json({ total, published, pending, rejected, archived, totalRevenue });
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy thống kê khóa học.", error: error.message });
    }
};

const getAdminAllCourses = async (req, res) => {
    try {
        const Course = require("../models/Course");
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const query = {};
        if (req.query.status && req.query.status !== "all") {
            query.status = req.query.status;
        }
        if (req.query.category && req.query.category !== "all") {
            query.category = req.query.category;
        }
        if (req.query.search && req.query.search.trim()) {
            query.$or = [
                { title: { $regex: req.query.search.trim(), $options: "i" } },
            ];
        }

        const [courses, total] = await Promise.all([
            Course.find(query)
                .populate("teacherId", "username email profile.fullName profile.avatarUrl")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Course.countDocuments(query),
        ]);

        return res.status(httpStatus.OK).json({
            courses,
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        });
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi lấy danh sách khóa học.", error: error.message });
    }
};

const toggleArchiveCourse = async (req, res) => {
    try {
        const Course = require("../models/Course");
        const course = await Course.findById(req.params.id);
        if (!course) {
            return res.status(httpStatus.NOT_FOUND).json({ message: "Không tìm thấy khóa học." });
        }
        if (course.status !== "published" && course.status !== "archived") {
            return res.status(httpStatus.BAD_REQUEST).json({ message: "Chỉ có thể ẩn/khôi phục khóa học đã xuất bản hoặc đã ẩn." });
        }
        course.status = course.status === "published" ? "archived" : "published";
        await course.save();
        const msg = course.status === "archived" ? "Đã ẩn khóa học khỏi marketplace." : "Đã khôi phục khóa học.";
        return res.status(httpStatus.OK).json({ message: msg, status: course.status });
    } catch (error) {
        return res.status(httpStatus.INTERNAL_SERVER_ERROR).json({ message: "Lỗi khi thay đổi trạng thái khóa học.", error: error.message });
    }
};

module.exports = {
    getAllCourses,
    getCourseDetail,
    createCourse,
    submitCourse,
    getPendingCourses,
    moderateCourse,
    getMyCourses,
    updateCourse,
    completeLesson,
    submitQuizAttempt,
    getQuizAttempts,
    getLessonAttemptsByTeacher,
    gradeAttempt,
    getAdminCourseStats,
    getAdminAllCourses,
    toggleArchiveCourse,
}