const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8081";

export const apiCall = async (endpoint, options = {}) => {
  const url = `${BASE_URL}${endpoint}`;

  const defaultHeaders = {
    "Content-Type": "application/json",
  };

  const config = {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : defaultHeaders),
      ...options.headers,
    },
  };

  const response = await fetch(url, config);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Có lỗi xảy ra từ máy chủ");
  }

  return data;
};

export const getHomeData = async () => {
  return await apiCall("/v1/home");
};

export const getCourseById = async (id) => {
  return await apiCall(`/v1/courses/${id}`);
};


export const getCourses = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await apiCall(`/v1/courses?${query}`);
};

export const getMyCourses = async () => {
  return await apiCall("/v1/courses/my-courses");
};

export const createOrder = async (courseId, paymentMethod = "vnpay") => {
  return await apiCall("/v1/orders", {
    method: "POST",
    body: JSON.stringify({ courseId, paymentMethod }),
  });
};

export const deleteOrder = async (orderId) => {
  return await apiCall(`/v1/orders/${orderId}`, {
    method: "DELETE",
  });
};

export const getLessonsByCourse = async (courseId) => {
  return await apiCall(`/v1/courses/${courseId}/lessons`);
};

export const completeLesson = async (courseId) => {
  return await apiCall(`/v1/courses/${courseId}/complete-lesson`, {
    method: "POST"
  });
};

export const getLessonById = async (lessonId) => {
  return await apiCall(`/v1/lessons/${lessonId}`);
};

export const submitQuizAttempt = async (courseId, lessonId, data) => {
  return await apiCall(`/v1/courses/${courseId}/lessons/${lessonId}/attempts`, {
    method: "POST",
    body: JSON.stringify(data)
  });
};

export const getQuizAttempts = async (courseId, lessonId) => {
  return await apiCall(`/v1/courses/${courseId}/lessons/${lessonId}/attempts`);
};

export const getLessonAttemptsByTeacher = async (courseId, lessonId) => {
  return await apiCall(`/v1/teacher/courses/${courseId}/lessons/${lessonId}/attempts`);
};

export const gradeAttempt = async (attemptId, gradeData) => {
  return await apiCall(`/v1/teacher/attempts/${attemptId}/grade`, {
    method: 'PUT',
    body: JSON.stringify(gradeData)
  });
};

export const validateCoupon = async (code) => {
  return await apiCall('/v1/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code })
  });
};

// ============== TEACHER APIs ==============
export const getTeacherDashboard = async () => {
  return await apiCall('/v1/teacher/dashboard');
};

export const getTeacherPendingSubmissions = async () => {
  return await apiCall('/v1/teacher/submissions/pending');
};

export const getTeacherReviewsList = async () => {
  return await apiCall('/v1/teacher/reviews');
};

export const replyToReview = async (reviewId, replyText) => {
  return await apiCall(`/v1/teacher/reviews/${reviewId}/reply`, {
    method: 'PUT',
    body: JSON.stringify({ replyText })
  });
};

export const getTeacherCourses = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await apiCall(`/v1/teacher/courses?${query}`);
};

export const getCourseStudents = async (courseId) => {
  return await apiCall(`/v1/teacher/courses/${courseId}/students`);
};

export const createCourse = async (courseData) => {
  return await apiCall('/v1/courses', {
    method: 'POST',
    body: JSON.stringify(courseData),
  });
};

export const updateCourse = async (courseId, courseData) => {
  return await apiCall(`/v1/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify(courseData),
  });
};

export const submitCourse = async (courseId) => {
  return await apiCall(`/v1/courses/${courseId}/submit`, {
    method: 'PUT',
  });
};

export const createLesson = async (courseId, lessonData) => {
  return await apiCall(`/v1/courses/${courseId}/lessons`, {
    method: 'POST',
    body: JSON.stringify(lessonData),
  });
};

export const updateLesson = async (lessonId, lessonData) => {
  return await apiCall(`/v1/lessons/${lessonId}`, {
    method: 'PUT',
    body: JSON.stringify(lessonData),
  });
};

export const deleteLesson = async (lessonId) => {
  return await apiCall(`/v1/lessons/${lessonId}`, {
    method: 'DELETE',
  });
};

export const uploadDocumentAPI = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return await apiCall('/v1/upload-document', {
    method: 'POST',
    body: formData,
  });
};


// ============== ADMIN APIs ==============
export const getPendingCourses = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await apiCall(`/v1/admin/courses/pending?${query}`);
};

export const moderateCourse = async (courseId, moderationData) => {
  return await apiCall(`/v1/admin/courses/${courseId}/moderate`, {
    method: 'PUT',
    body: JSON.stringify(moderationData),
  });
};

// ============== REVIEW APIs ==============
export const getCourseReviews = async (courseId, page = 1, limit = 5) => {
  return await apiCall(`/v1/courses/${courseId}/reviews?page=${page}&limit=${limit}`);
};

export const submitCourseReview = async (courseId, rating, comment) => {
  return await apiCall(`/v1/courses/${courseId}/reviews`, {
    method: "POST",
    body: JSON.stringify({ rating, comment }),
  });
};

export const getLeaderboard = async (type = 'friends') => {
  return await apiCall(`/v1/leaderboard?type=${type}`, {
    method: 'GET',
  });
};

export const uploadImageAPI = async (file) => {
  const formData = new FormData();
  formData.append('image', file);
  return await apiCall('/v1/upload', {
    method: 'POST',
    body: formData,
  });
};

// ============== ADMIN USER APIs ==============
export const getAdminUserStats = async () => {
  return await apiCall('/v1/admin/users/stats');
};

export const getAdminUsers = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await apiCall(`/v1/admin/users?${query}`);
};

export const getAdminUserDetail = async (userId) => {
  return await apiCall(`/v1/admin/users/${userId}`);
};

export const toggleBanUser = async (userId) => {
  return await apiCall(`/v1/admin/users/${userId}/ban`, {
    method: 'PATCH',
  });
};

// ============== ADMIN COURSE APIs ==============
export const getAdminCourseStats = async () => {
  return await apiCall('/v1/admin/courses/stats');
};

export const getAdminAllCourses = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await apiCall(`/v1/admin/courses/all?${query}`);
};

export const toggleArchiveCourse = async (courseId) => {
  return await apiCall(`/v1/admin/courses/${courseId}/archive`, {
    method: 'PATCH',
  });
};

// ============== ADMIN DASHBOARD APIs ==============
export const getAdminDashboard = async (params = {}) => {
  const query = new URLSearchParams(params).toString();
  return await apiCall(`/v1/admin/dashboard?${query}`);
};

export const adminApproveInstructor = async (userId) => {
  return await apiCall(`/v1/admin/instructors/${userId}/approve`, {
    method: 'PATCH',
  });
};

export const adminRejectInstructor = async (userId) => {
  return await apiCall(`/v1/admin/instructors/${userId}/reject`, {
    method: 'PATCH',
  });
};
