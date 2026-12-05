import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import RootWrapper from "./RootWrapper";
import PageLoader from "../components/common/PageLoader";
import MainLayout from "../components/layout/User/MainLayout";
import TeacherLayout from "../components/layout/Teacher/TeacherLayout";
import AdminLayout from "../components/layout/Admin/AdminLayout";
import * as Pages from "./lazyPages";

const DevIconsShowcase = import.meta.env.DEV
  ? lazy(() => import("../pages/Dev/IconsShowcase"))
  : null;

const withSuspense = (Component) => (
  <Suspense fallback={<PageLoader />}>
    <Component />
  </Suspense>
);

export const router = createBrowserRouter([
  {
    element: <RootWrapper />,
    children: [
      {
        path: "/",
        element: <MainLayout />,
        children: [
          { path: "/", element: withSuspense(Pages.Home) },
          { path: "/courses/:id", element: withSuspense(Pages.CourseDetail) },
          { path: "/courses/:courseId/quiz/:lessonId", element: withSuspense(Pages.TakeQuiz) },
          { path: "/courses", element: withSuspense(Pages.CourseList) },
          { path: "/my-courses", element: withSuspense(Pages.MyCourses) },
          { path: "/user/profile", element: withSuspense(Pages.Profile) },
          { path: "/achievements", element: withSuspense(Pages.Achievements) },
          { path: "/community", element: withSuspense(Pages.Community) },
          { path: "/flashcards", element: withSuspense(Pages.FlashcardList) },
          { path: "/flashcards/:id", element: withSuspense(Pages.FlashcardDetail) },
          { path: "/flashcards/:id/study", element: withSuspense(Pages.StudySession) },
          { path: "/payment-success", element: withSuspense(Pages.PaymentSuccess) },
          { path: "/payment-failed", element: withSuspense(Pages.PaymentFailed) },
          { path: "/checkout/:courseId", element: withSuspense(Pages.Checkout) },
          { path: "/privacy-policy", element: withSuspense(Pages.PrivacyPolicy) },
          { path: "/terms-of-service", element: withSuspense(Pages.TermsOfService) },
        ],
      },
      {
        path: "/teacher",
        element: <TeacherLayout />,
        children: [
          { path: "dashboard", element: withSuspense(Pages.TeacherDashboard) },
          { path: "profile", element: withSuspense(Pages.TeacherProfile) },
          { path: "courses", element: withSuspense(Pages.TeacherCourses) },
          { path: "courses/new", element: withSuspense(Pages.TeacherCreateCourse) },
          { path: "courses/:id", element: withSuspense(Pages.TeacherCourseDetail) },
          { path: "courses/:id/content", element: withSuspense(Pages.TeacherCourseContent) },
          { path: "submissions", element: withSuspense(Pages.TeacherSubmissions) },
          { path: "reviews", element: withSuspense(Pages.TeacherReviews) },
        ],
      },
      {
        path: "/admin",
        element: <AdminLayout />,
        children: [
          { path: "dashboard", element: withSuspense(Pages.AdminDashboard) },
          { path: "courses", element: withSuspense(Pages.CourseMonitor) },
          { path: "users", element: withSuspense(Pages.UserManagement) },
          { path: "profile", element: withSuspense(Pages.Profile) },
          { path: "settings", element: withSuspense(Pages.Profile) },
        ],
      },
      { path: "/login", element: withSuspense(Pages.Login) },
      { path: "/register", element: withSuspense(Pages.Register) },
      { path: "/forgot-password", element: withSuspense(Pages.ForgotPassword) },
      ...(DevIconsShowcase
        ? [{ path: "/dev/icons", element: withSuspense(DevIconsShowcase) }]
        : []),
    ],
  },
]);
