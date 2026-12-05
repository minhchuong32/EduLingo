import { lazy } from "react";

export const Home = lazy(() => import("../pages/Home"));
export const CourseList = lazy(() => import("../pages/Course/CourseList"));
export const CourseDetail = lazy(() => import("../pages/Course/CourseDetail"));
export const MyCourses = lazy(() => import("../pages/Course/MyCourses"));
export const TakeQuiz = lazy(() => import("../pages/Course/TakeQuiz"));
export const Profile = lazy(() => import("../pages/User/Profile"));
export const Achievements = lazy(() => import("../pages/User/Achievements"));
export const Community = lazy(() => import("../pages/User/Community"));

export const Login = lazy(() => import("../pages/Auth/Login"));
export const Register = lazy(() => import("../pages/Auth/Register"));
export const ForgotPassword = lazy(() => import("../pages/Auth/ForgotPassword"));
export const PrivacyPolicy = lazy(() => import("../pages/Legal/PrivacyPolicy"));
export const TermsOfService = lazy(() => import("../pages/Legal/TermsOfService"));

export const FlashcardList = lazy(() => import("../pages/Flashcard/FlashcardList"));
export const FlashcardDetail = lazy(() => import("../pages/Flashcard/FlashcardDetail"));
export const StudySession = lazy(() => import("../pages/Flashcard/StudySession"));

export const PaymentSuccess = lazy(() => import("../pages/Payment/PaymentSuccess"));
export const PaymentFailed = lazy(() => import("../pages/Payment/PaymentFailed"));
export const Checkout = lazy(() => import("../pages/Payment/Checkout"));

export const TeacherDashboard = lazy(() => import("../pages/Teacher/TeacherDashboard"));
export const TeacherCourses = lazy(() => import("../pages/Teacher/TeacherCourses"));
export const TeacherCourseContent = lazy(() => import("../pages/Teacher/TeacherCourseContent"));
export const TeacherCreateCourse = lazy(() => import("../pages/Teacher/TeacherCreateCourse"));
export const TeacherCourseDetail = lazy(() => import("../pages/Teacher/TeacherCourseDetail"));
export const TeacherProfile = lazy(() => import("../pages/Teacher/TeacherProfile"));
export const TeacherSubmissions = lazy(() => import("../pages/Teacher/TeacherSubmissions"));
export const TeacherReviews = lazy(() => import("../pages/Teacher/TeacherReviews"));

export const AdminDashboard = lazy(() => import("../pages/Admin/Dashboard"));
export const CourseMonitor = lazy(() => import("../pages/Admin/CourseMonitor"));
export const UserManagement = lazy(() => import("../pages/Admin/UserManagement"));

