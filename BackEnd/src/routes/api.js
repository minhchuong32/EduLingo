const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer({ dest: "uploads/" });
const { verifyToken, parseTokenOptional, authorizeRole } = require("../middleware/authMiddleware");
const {
  validateProfileUpdate,
  validateFlashcardSetCreate,
  validateFlashcardSetUpdate,
  validateCardCreate,
  validateCardUpdate,
  validateStudySessionStart,
  validateSessionAnswerCreate,
  validateCourseCreate,
  validateLessonCreate,
  validateLessonUpdate,
  validateCourseModeration,
  validateFcmToken,
  validateOrderCreate,
  validatePostCreate,
  validateCommentCreate,
  validateLearningAction
} = require("../validations/validator");

const profileController = require("../controllers/profileController");
const homeController = require("../controllers/homeController");
const courseController = require("../controllers/courseController");
const flashcardSetController = require("../controllers/flashcardSetController");
const cardController = require("../controllers/cardController");
const studySessionController = require("../controllers/studySessionController");
const analyticsController = require("../controllers/analyticsController");
const lessonController = require("../controllers/lessonController");
const notificationController = require("../controllers/notificationController");
const orderController = require("../controllers/orderController");
const teacherController = require("../controllers/teacherController");
const reviewController = require("../controllers/reviewController");
const communityController = require("../controllers/communityController");
const leaderboardController = require("../controllers/leaderboardController");
const userStatsController = require("../controllers/userStatsController");
const adminUserController = require("../controllers/adminUserController");
const adminDashboardController = require("../controllers/adminDashboardController");
const couponController = require("../controllers/couponController");

const initAPI = (app) => {
  router.get("/", (req, res) => {
    return res.send("Homepage");
  });
  router.get("/test-study", (req, res) => {
    return res.render("test-study.ejs");
  });
  router.get(
    "/user/profile",
    verifyToken,
    authorizeRole("user"),
    profileController.userProfile,
  );
  router.get(
    "/user/analytics",
    verifyToken,
    authorizeRole("user"),
    analyticsController.getUserAnalytics,
  );
  router.post(
    "/user/learning-action",
    verifyToken,
    authorizeRole("user"),
    validateLearningAction,
    userStatsController.completeLearningAction,
  );
  router.get(
    "/teacher/analytics",
    verifyToken,
    authorizeRole("teacher"),
    analyticsController.getTeacherAnalytics,
  );
  // ============== ADMIN DASHBOARD ROUTES ==============
  // GET /api/v1/admin/dashboard — Unified dashboard (JSON or ?export=true for CSV)
  router.get(
    "/admin/dashboard",
    verifyToken,
    authorizeRole("admin"),
    adminDashboardController.getDashboard
  );
  // PATCH /api/v1/admin/instructors/:id/approve
  router.patch(
    "/admin/instructors/:id/approve",
    verifyToken,
    authorizeRole("admin"),
    adminDashboardController.patchInstructorApproval("approve")
  );
  // PATCH /api/v1/admin/instructors/:id/reject
  router.patch(
    "/admin/instructors/:id/reject",
    verifyToken,
    authorizeRole("admin"),
    adminDashboardController.patchInstructorApproval("reject")
  );
  // GET /api/v1/admin/analytics — Legacy admin analytics
  router.get(
    "/admin/analytics",
    verifyToken,
    authorizeRole("admin", "manager"),
    analyticsController.getAdminAnalytics
  );
  // GET /api/v1/admin/courses/pending — Admin/Manager lấy danh sách khóa học chờ duyệt
  router.get(
    "/admin/courses/pending",
    verifyToken,
    authorizeRole("admin", "manager"),
    courseController.getPendingCourses,
  );
  // PATCH /api/v1/admin/courses/:id/moderation — Admin/Manager phê duyệt hoặc từ chối khóa học
  router.patch(
    "/admin/courses/:id/moderation",
    verifyToken,
    authorizeRole("admin", "manager"),
    validateCourseModeration,
    courseController.moderateCourse,
  );
  router.put(
    "/user/profile",
    verifyToken,
    authorizeRole("user"),
    validateProfileUpdate,
    profileController.updateProfile,
  );
  // ============== TEACHER ROUTES ==============
  router.get(
    "/teacher/profile",
    verifyToken,
    authorizeRole("teacher"),
    profileController.teacherProfile,
  );
  router.put(
    "/teacher/profile",
    verifyToken,
    authorizeRole("teacher"),
    validateProfileUpdate,
    profileController.updateProfile,
  );
  router.get(
    "/teacher/dashboard",
    verifyToken,
    authorizeRole("teacher"),
    teacherController.getDashboard,
  );
  router.get(
    "/teacher/courses",
    verifyToken,
    authorizeRole("teacher"),
    teacherController.getTeacherCourses,
  );

  router.get(
    "/teacher/courses/:id/students",
    verifyToken,
    authorizeRole("teacher"),
    teacherController.getCourseStudents,
  );
  router.get(
    "/teacher/submissions/pending",
    verifyToken,
    authorizeRole("teacher"),
    teacherController.getPendingSubmissionsList,
  );
  router.get(
    "/teacher/reviews",
    verifyToken,
    authorizeRole("teacher"),
    teacherController.getTeacherReviewsList,
  );
  router.put(
    "/teacher/reviews/:id/reply",
    verifyToken,
    authorizeRole("teacher"),
    teacherController.replyToReview,
  );
  router.get(
    "/teacher/analytics",
    verifyToken,
    authorizeRole("teacher"),
    analyticsController.getTeacherAnalytics,
  );
  router.get(
    "/admin/profile",
    verifyToken,
    authorizeRole("admin"),
    profileController.adminProfile,
  );
  router.put(
    "/admin/profile",
    verifyToken,
    authorizeRole("admin"),
    validateProfileUpdate,
    profileController.updateProfile,
  );
  router.get("/home", homeController.getHomePage);
  router.get("/courses", parseTokenOptional, courseController.getAllCourses);
  router.get("/courses/my-courses", verifyToken, courseController.getMyCourses);
  router.get("/courses/:id", parseTokenOptional, courseController.getCourseDetail);
  // POST /api/v1/courses — Teacher tạo khóa học mới (bản nháp)
  router.post("/courses", verifyToken, authorizeRole("teacher"), validateCourseCreate, courseController.createCourse);
  // PUT /api/v1/courses/:id — Teacher cập nhật khóa học
  router.put("/courses/:id", verifyToken, authorizeRole("teacher"), courseController.updateCourse);
  // PUT /api/v1/courses/:id/submit — Teacher gửi khóa học chờ phê duyệt
  router.put("/courses/:id/submit", verifyToken, authorizeRole("teacher"), courseController.submitCourse);
  // POST /api/v1/courses/:id/complete-lesson — Học viên đánh dấu hoàn thành 1 bài học (cập nhật tiến độ)
  router.post("/courses/:id/complete-lesson", verifyToken, authorizeRole("user"), courseController.completeLesson);
  // POST /api/v1/courses/:courseId/lessons/:lessonId/attempts — Submit bài tập/kiểm tra
  router.post("/courses/:courseId/lessons/:lessonId/attempts", verifyToken, authorizeRole("user"), courseController.submitQuizAttempt);
  // GET /api/v1/courses/:courseId/lessons/:lessonId/attempts — Lấy danh sách lần làm bài của user
  router.get("/courses/:courseId/lessons/:lessonId/attempts", verifyToken, authorizeRole("user"), courseController.getQuizAttempts);
  
  // GET /api/v1/teacher/courses/:courseId/lessons/:lessonId/attempts — Teacher lấy danh sách học viên nộp bài
  router.get("/teacher/courses/:courseId/lessons/:lessonId/attempts", verifyToken, authorizeRole("teacher"), courseController.getLessonAttemptsByTeacher);
  
  // PUT /api/v1/teacher/attempts/:attemptId/grade — Teacher chấm điểm bài tự luận
  router.put("/teacher/attempts/:attemptId/grade", verifyToken, authorizeRole("teacher"), courseController.gradeAttempt);

  // Admin Api for Courses
  router.get("/admin/courses/pending", verifyToken, authorizeRole("admin"), courseController.getPendingCourses);
  router.put("/admin/courses/:id/moderate", verifyToken, authorizeRole("admin"), courseController.moderateCourse);
  router.get("/admin/courses/stats", verifyToken, authorizeRole("admin"), courseController.getAdminCourseStats);
  router.get("/admin/courses/all", verifyToken, authorizeRole("admin"), courseController.getAdminAllCourses);
  router.patch("/admin/courses/:id/archive", verifyToken, authorizeRole("admin"), courseController.toggleArchiveCourse);

  // Admin Api for Users
  router.get("/admin/users/stats", verifyToken, authorizeRole("admin"), adminUserController.getUserStats);
  router.get("/admin/users", verifyToken, authorizeRole("admin"), adminUserController.getAllUsers);
  router.get("/admin/users/:id", verifyToken, authorizeRole("admin"), adminUserController.getUserDetail);
  router.patch("/admin/users/:id/ban", verifyToken, authorizeRole("admin"), adminUserController.toggleBanUser);

  // Api Reviews
  router.get("/courses/:id/reviews", reviewController.getCourseReviews);
  router.post("/courses/:id/reviews", verifyToken, reviewController.createOrUpdateReview);

  // Api Lesson
  // POST /api/v1/courses/:courseId/lessons — Teacher thêm bài học mới
  router.post("/courses/:courseId/lessons", verifyToken, authorizeRole("teacher"), validateLessonCreate, lessonController.createLesson);
  // GET /api/v1/courses/:courseId/lessons — Lấy danh sách bài học (public)
  router.get("/courses/:courseId/lessons", lessonController.getLessonsByCourse);
  // GET /api/v1/lessons/:id — Xem chi tiết bài học (public)
  router.get("/lessons/:id", lessonController.getLessonDetail);
  // PUT /api/v1/lessons/:id — Teacher cập nhật bài học
  router.put("/lessons/:id", verifyToken, authorizeRole("teacher"), validateLessonUpdate, lessonController.updateLesson);
  // DELETE /api/v1/lessons/:id — Teacher xóa bài học
  router.delete("/lessons/:id", verifyToken, authorizeRole("teacher"), lessonController.deleteLesson);
  // End Api Lesson

  // Api FlashCardSet
  //Create FlashCardSet
  router.post("/flashcard-sets", verifyToken, validateFlashcardSetCreate, flashcardSetController.createFlashCardSet);
  //Get All FlashCardSets
  router.get("/flashcard-sets", parseTokenOptional, flashcardSetController.getAllFlashCardSets);
  //Get FlashCardSet By Id
  router.get("/flashcard-sets/:id", parseTokenOptional, flashcardSetController.getFlashCardSetById);
  //Update FlashCardSet
  router.put("/flashcard-sets/:id", verifyToken, validateFlashcardSetUpdate, flashcardSetController.updateFlashCardSet);
  //Delete FlashCardSet
  router.delete("/flashcard-sets/:id", verifyToken, flashcardSetController.deleteFlashCardSet);
  // Import CSV
  router.post("/flashcard-sets/:id/import", verifyToken, upload.single("file"), flashcardSetController.importCards);
  // Export CSV
  router.get("/flashcard-sets/:id/export", verifyToken, flashcardSetController.exportCards);
  // End Api FlashCardSet

  // Api Card
  // Create Card inside Set
  router.post("/flashcard-sets/:setId/cards", verifyToken, validateCardCreate, cardController.createCard);
  // Get Cards of Set
  router.get("/flashcard-sets/:setId/cards", parseTokenOptional, cardController.getCardsBySetId);
  // Get Card Detail
  router.get("/cards/:id", parseTokenOptional, cardController.getCardDetail);
  // Update Card
  router.put("/cards/:id", verifyToken, validateCardUpdate, cardController.updateCard);
  // Delete Card
  router.delete("/cards/:id", verifyToken, cardController.deleteCard);
  // End Api Card

  // Api StudySession
  router.get("/study-sessions/review-cards", verifyToken, studySessionController.getAllReviewCards);
  router.get("/study-sessions/daily-plan/:setId", verifyToken, studySessionController.getDailyPlan);
  router.get("/study-sessions/studied-today/:setId", verifyToken, studySessionController.getCardsStudiedToday);
  router.get("/study-sessions/learning-cards/:setId", verifyToken, studySessionController.getLearningCards);
  router.post("/study-sessions/start", verifyToken, validateStudySessionStart, studySessionController.startSession);
  router.post("/study-sessions/:sessionId/answers", verifyToken, validateSessionAnswerCreate, studySessionController.saveAnswer);
  router.post("/study-sessions/:sessionId/complete", verifyToken, studySessionController.completeSession);
  // End Api StudySession

  // Api Notification
  router.post("/fcm-token", notificationController.saveFcmToken);
  router.get("/test-fcm", notificationController.sendTestNotification);
  router.get("/notifications", verifyToken, notificationController.getNotifications);
  router.get("/notifications/unread-count", verifyToken, notificationController.getUnreadCount);
  router.patch("/notifications/read-all", verifyToken, notificationController.markAllRead);
  router.patch("/notifications/:id/read", verifyToken, notificationController.markNotificationRead);
  // End Api Notification

  // Api Order
  router.post("/orders", verifyToken, validateOrderCreate, orderController.createOrder);
  router.post("/orders/webhook", orderController.handleWebhook);
  router.get("/orders/vnpay_return", orderController.handleVNPayReturn);
  router.delete("/orders/:id", verifyToken, orderController.cancelOrder);
  router.post("/orders/payment-callback", orderController.handlePaymentCallback);
  router.post("/coupons/validate", verifyToken, couponController.validateCoupon);
  // End Api Order

  // Api Community (Forum)
  router.get("/posts", parseTokenOptional, communityController.getAllPosts);
  router.get("/posts/top-contributors", communityController.getTopContributors);
  router.post("/posts/events/register", verifyToken, communityController.registerEvent);
  router.post("/posts", verifyToken, validatePostCreate, communityController.createPost);
  router.post("/posts/:id/like", verifyToken, communityController.toggleLikePost);
  router.get("/posts/:id/comments", communityController.getPostComments);
  router.post("/posts/:id/comments", verifyToken, validateCommentCreate, communityController.createComment);
  router.delete("/posts/:id", verifyToken, communityController.deletePost);
  router.get("/events", communityController.getEvents);
  router.put("/events/:id", verifyToken, communityController.updateEvent);
  // End Api Community

  // Leaderboard API
  router.get("/leaderboard", verifyToken, leaderboardController.getLeaderboard);

  return app.use("/v1", router);
};
module.exports = initAPI;


