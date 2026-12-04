import { createBrowserRouter, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import MainLayout from '../components/layout/User/MainLayout';
import Home from '../pages/Home';
import CourseList from '../pages/Course/CourseList';
import CourseDetail from '../pages/Course/CourseDetail';
import MyCourses from '../pages/Course/MyCourses';
import Profile from '../pages/User/Profile';
import Achievements from '../pages/User/Achievements';
import Community from '../pages/User/Community';

import Login from '../pages/Auth/Login';
import Register from '../pages/Auth/Register';
import ForgotPassword from '../pages/Auth/ForgotPassword';
import PrivacyPolicy from '../pages/Legal/PrivacyPolicy';
import TermsOfService from '../pages/Legal/TermsOfService';
import FlashcardList from '../pages/Flashcard/FlashcardList';
import FlashcardDetail from '../pages/Flashcard/FlashcardDetail';
import StudySession from '../pages/Flashcard/StudySession';
import PaymentSuccess from '../pages/Payment/PaymentSuccess';
import PaymentFailed from '../pages/Payment/PaymentFailed';
import Checkout from '../pages/Payment/Checkout';
import TakeQuiz from '../pages/Course/TakeQuiz';

// Teacher pages
import TeacherLayout from '../components/layout/Teacher/TeacherLayout';
import TeacherDashboard from '../pages/Teacher/TeacherDashboard';
import TeacherCourses from '../pages/Teacher/TeacherCourses';
import TeacherCourseContent from '../pages/Teacher/TeacherCourseContent';
import TeacherCreateCourse from '../pages/Teacher/TeacherCreateCourse';
import TeacherCourseDetail from '../pages/Teacher/TeacherCourseDetail';
import TeacherProfile from '../pages/Teacher/TeacherProfile';
import TeacherSubmissions from '../pages/Teacher/TeacherSubmissions';
import TeacherReviews from '../pages/Teacher/TeacherReviews';

// Admin pages
import AdminLayout from '../components/layout/Admin/AdminLayout';
import AdminDashboard from '../pages/Admin/Dashboard';
import CourseMonitor from '../pages/Admin/CourseMonitor';
import UserManagement from '../pages/Admin/UserManagement';

const routeTitles = {
  '/': 'Trang chủ',
  '/courses': 'Khóa học',
  '/my-courses': 'Khóa học của tôi',
  '/user/profile': 'Hồ sơ cá nhân',
  '/admin/profile': 'Hồ sơ cá nhân',
  '/achievements': 'Thành tích',
  '/community': 'Cộng đồng',
  '/flashcards': 'Flashcards',
  '/payment-success': 'Thanh toán thành công',
  '/payment-failed': 'Thanh toán thất bại',
  '/privacy-policy': 'Chính sách bảo mật',
  '/terms-of-service': 'Điều khoản dịch vụ',
  '/login': 'Đăng nhập',
  '/register': 'Đăng ký',
  '/forgot-password': 'Quên mật khẩu',
  '/teacher/dashboard': 'Bảng điều khiển Giảng viên',
  '/teacher/courses': 'Khóa học Giảng viên',
  '/teacher/courses/new': 'Tạo khóa học mới',
  '/teacher/profile' : "Hồ sơ cá nhân",
  '/admin/dashboard': 'Bảng điều khiển Admin',
  '/admin/courses': 'Quản lý khóa học',
  '/admin/users': 'Quản lý người dùng',
};

const getTitleFromPath = (pathname) => {
  if (routeTitles[pathname]) return `${routeTitles[pathname]} | EduLingo`;
  if (pathname.startsWith('/courses/')) return 'Chi tiết khóa học | EduLingo';
  if (pathname.startsWith('/flashcards/')) {
    return pathname.endsWith('/study') ? 'Học Flashcard | EduLingo' : 'Chi tiết Flashcard | EduLingo';
  }
  if (pathname.startsWith('/checkout/')) return 'Thanh toán | EduLingo';
  if (pathname.startsWith('/teacher/courses/')) {
    return pathname.endsWith('/content') ? 'Nội dung khóa học | EduLingo' : 'Chi tiết khóa học | EduLingo';
  }
  return 'EduLingo';
};

function RootWrapper() {
  const location = useLocation();

  useEffect(() => {
    document.title = getTitleFromPath(location.pathname);
  }, [location]);

  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    element: <RootWrapper />,
    children: [
      {
        path: '/',
        element: <MainLayout />,
    children: [
      {
        path: '/',
        element: <Home />,
      },
      {
        path: '/courses/:id',
        element: <CourseDetail />,
      },
      {
        path: '/courses/:courseId/quiz/:lessonId',
        element: <TakeQuiz />,
      },
      {
        path: '/courses',
        element: <CourseList />,
      },
      {
        path: '/my-courses',
        element: <MyCourses />,
      },
      {
        path: '/user/profile',
        element: <Profile />,
      },
      {
        path: '/achievements',
        element: <Achievements />,
      },
      {
        path: '/community',
        element: <Community />,
      },

      {
        path: '/flashcards',
        element: <FlashcardList />,
      },
      {
        path: '/flashcards/:id',
        element: <FlashcardDetail />,
      },
      {
        path: '/flashcards/:id/study',
        element: <StudySession />,
      },
      {
        path: '/payment-success',
        element: <PaymentSuccess />,
      },
      {
        path: '/payment-failed',
        element: <PaymentFailed />,
      },
      {
        path: '/checkout/:courseId',
        element: <Checkout />,
      },
      {
        path: '/privacy-policy',
        element: <PrivacyPolicy />,
      },
      {
        path: '/terms-of-service',
        element: <TermsOfService />,
      },
    ]
  },
  // Teacher routes — separate layout
  {
    path: '/teacher',
    element: <TeacherLayout />,
    children: [
      {
        path: 'dashboard',
        element: <TeacherDashboard />,
      },
      {
        path: 'profile',
        element: <TeacherProfile />,
      },
      {
        path: 'courses',
        element: <TeacherCourses />,
      },
      {
        path: 'courses/new',
        element: <TeacherCreateCourse />,
      },
      {
        path: 'courses/:id',
        element: <TeacherCourseDetail />,
      },
      {
        path: 'courses/:id/content',
        element: <TeacherCourseContent />,
      },
      {
        path: 'submissions',
        element: <TeacherSubmissions />,
      },
      {
        path: 'reviews',
        element: <TeacherReviews />,
      },
    ],
  },
  // Admin routes
  {
    path: '/admin',
    element: <AdminLayout />,
    children: [
      {
        path: 'dashboard',
        element: <AdminDashboard />,
      },
      {
        path: 'courses',
        element: <CourseMonitor />,
      },
      {
        path: 'users',
        element: <UserManagement />,
      },
      {
        path: 'profile',
        element: <Profile />,
      },
      {
        path: 'settings',
        element: <Profile />,
      },
    ],
  },
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/register',
    element: <Register />,
  },
      {
        path: '/forgot-password',
        element: <ForgotPassword />,
      }
    ]
  }
]);


