import { createBrowserRouter, Navigate } from 'react-router-dom'
import LandingPage from '@/pages/landing/LandingPage'
import AppShellLayout from '@/components/layout/AppShellLayout'
import ProtectedRoute from '@/components/layout/ProtectedRoute'
import AiContentPage from '@/features/aiContent/AiContentPage'
import ContentReviewPage from '@/features/contentReview/ContentReviewPage'
import ReviewDetailPage from '@/features/contentReview/ReviewDetailPage'
import AiConfigPage from '@/features/aiConfig/AiConfigPage'
import AuditLogPage from '@/features/auditLog/AuditLogPage'
import LoginPage from '@/features/auth/LoginPage'
import GuestOnlyRoute from '@/components/layout/GuestOnlyRoute'
import RegisterTeacherPage from '@/features/auth/RegisterTeacherPage'
import TeacherClassesPage from '@/features/classes/TeacherClassesPage'
import CommunityPage from '@/features/community/CommunityPage'
import CourseDetailPage from '@/features/courses/CourseDetailPage'
import CoursesPage from '@/features/courses/CoursesPage'
import CreateCoursePage from '@/features/courses/CreateCoursePage'
import DashboardPage from '@/features/dashboard/DashboardPage'
import GrammarPage from '@/features/grammar/GrammarPage'
import ListeningPage from '@/features/listening/ListeningPage'
import NotificationsPage from '@/features/notifications/NotificationsPage'
import PermissionsPage from '@/features/permissions/PermissionsPage'
import PremiumPage from '@/features/premium/PremiumPage'
import TeacherPackagesPage from '@/features/premium/TeacherPackagesPage'
import TeacherTransactionsPage from '@/features/premium/TeacherTransactionsPage'
import PronunciationPage from '@/features/pronunciation/PronunciationPage'
import QuizBankPage from '@/features/quiz/QuizBankPage'
import ReadingPage from '@/features/reading/ReadingPage'
import ReportsPage from '@/features/reports/ReportsPage'
import RevenueListPage from '@/features/revenue/RevenueListPage'
import SettingsPage from '@/features/settings/SettingsPage'
import ProfilePage from '@/features/profile/ProfilePage'
import TransactionsPage from '@/features/transactions/TransactionsPage'
import UsersPage from '@/features/users/UsersPage'
import UserProfileDetailPage from '@/features/users/UserProfileDetailPage'
import VocabularyPage from '@/features/vocabulary/VocabularyPage'
import VocabularyFormPage from '@/features/vocabulary/VocabularyFormPage'
import ReadingFormPage from '@/features/reading/ReadingFormPage'
import ListeningFormPage from '@/features/listening/ListeningFormPage'
import GrammarFormPage from '@/features/grammar/GrammarFormPage'
import PronunciationFormPage from '@/features/pronunciation/PronunciationFormPage'
import SpeakingScenarioFormPage from '@/features/pronunciation/SpeakingScenarioFormPage'
import ExamFormPage from '@/features/quiz/ExamFormPage'
import NotFound from '@/pages/NotFound'
import UiKitchenSink from '@/pages/UiKitchenSink'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  { path: '/dang-nhap', element: <GuestOnlyRoute><LoginPage /></GuestOnlyRoute> },
  { path: '/dang-ky-giao-vien', element: <RegisterTeacherPage /> },
  {
    path: '/app',
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShellLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'lop-hoc', element: <TeacherClassesPage /> },
          { path: 'cong-dong', element: <CommunityPage /> },
          { path: 'hoc-vien', element: <UsersPage /> },
          { path: 'hoc-vien/:id', element: <UserProfileDetailPage /> },
          { path: 'nguoi-dung', element: <UsersPage /> },
          { path: 'nguoi-dung/:id', element: <UserProfileDetailPage /> },
          { path: 'hoc-lieu/tu-vung', element: <VocabularyPage /> },
          { path: 'hoc-lieu/tu-vung/tao-moi', element: <VocabularyFormPage /> },
          { path: 'hoc-lieu/tu-vung/:id/chinh-sua', element: <VocabularyFormPage /> },
          { path: 'hoc-lieu/ngu-phap', element: <GrammarPage /> },
          { path: 'hoc-lieu/ngu-phap/tao-moi', element: <GrammarFormPage /> },
          { path: 'hoc-lieu/ngu-phap/:id/chinh-sua', element: <GrammarFormPage /> },
          { path: 'hoc-lieu/phat-am', element: <PronunciationPage /> },
          { path: 'hoc-lieu/phat-am/tao-moi', element: <PronunciationFormPage /> },
          { path: 'hoc-lieu/phat-am/:id/chinh-sua', element: <PronunciationFormPage /> },
          { path: 'hoc-lieu/phat-am/kich-ban/tao-moi', element: <SpeakingScenarioFormPage /> },
          { path: 'hoc-lieu/phat-am/kich-ban/:id/chinh-sua', element: <SpeakingScenarioFormPage /> },
          { path: 'hoc-lieu/khoa-hoc', element: <CoursesPage /> },
          { path: 'hoc-lieu/khoa-hoc/tao-moi', element: <CreateCoursePage /> },
          { path: 'hoc-lieu/khoa-hoc/:id', element: <CourseDetailPage /> },
          { path: 'hoc-lieu/khoa-hoc/:id/chinh-sua', element: <CreateCoursePage /> },
          { path: 'hoc-lieu/bai-doc', element: <ReadingPage /> },
          { path: 'hoc-lieu/bai-doc/tao-moi', element: <ReadingFormPage /> },
          { path: 'hoc-lieu/bai-doc/:id/chinh-sua', element: <ReadingFormPage /> },
          { path: 'hoc-lieu/bai-nghe', element: <ListeningPage /> },
          { path: 'hoc-lieu/bai-nghe/tao-moi', element: <ListeningFormPage /> },
          { path: 'hoc-lieu/bai-nghe/:id/chinh-sua', element: <ListeningFormPage /> },
          { path: 'hoc-lieu/bai-kiem-tra', element: <QuizBankPage /> },
          { path: 'hoc-lieu/bai-kiem-tra/tao-moi', element: <ExamFormPage /> },
          { path: 'hoc-lieu/bai-kiem-tra/:id/chinh-sua', element: <ExamFormPage /> },
          { path: 'noi-dung-ai', element: <AiContentPage /> },
          { path: 'duyet-noi-dung', element: <ContentReviewPage /> },
          { path: 'duyet-noi-dung/:id', element: <ReviewDetailPage /> },
          { path: 'voice-ai', element: <AiConfigPage /> },
          { path: 'doanh-thu', element: <RevenueListPage /> },
          { path: 'doi-soat', element: <TransactionsPage /> },
          { path: 'goi-premium', element: <PremiumPage /> },
          { path: 'goi-dich-vu', element: <TeacherPackagesPage /> },
          { path: 'giao-dich', element: <TeacherTransactionsPage /> },
          { path: 'phan-quyen', element: <PermissionsPage /> },
          { path: 'thong-bao', element: <NotificationsPage /> },
          { path: 'bao-cao', element: <ReportsPage /> },
          { path: 'nhat-ky', element: <AuditLogPage /> },
          { path: 'cai-dat', element: <SettingsPage /> },
          { path: 'ho-so', element: <ProfilePage /> },
          { path: 'ho-so/:id', element: <UserProfileDetailPage /> },
        ],
      },
    ],
  },
  { path: '/ui', element: <UiKitchenSink /> },
  // Redirects tiện ích cho đường dẫn học liệu không kèm tiền tố /app
  { path: '/cai-dat', element: <Navigate to="/app/cai-dat" replace /> },
  { path: '/ho-so', element: <Navigate to="/app/ho-so" replace /> },
  { path: '/lop-hoc', element: <Navigate to="/app/lop-hoc" replace /> },
  { path: '/goi-dich-vu', element: <Navigate to="/app/goi-dich-vu" replace /> },
  { path: '/giao-dich', element: <Navigate to="/app/giao-dich" replace /> },
  { path: '/transactions', element: <Navigate to="/app/giao-dich" replace /> },
  { path: '/hoc-lieu/tu-vung', element: <Navigate to="/app/hoc-lieu/tu-vung" replace /> },
  { path: '/hoc-lieu/tu-vung/tao-moi', element: <Navigate to="/app/hoc-lieu/tu-vung/tao-moi" replace /> },
  { path: '/hoc-lieu/tu-vung/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/tu-vung/:id/chinh-sua" replace /> },
  { path: '/hoc-lieu/ngu-phap', element: <Navigate to="/app/hoc-lieu/ngu-phap" replace /> },
  { path: '/hoc-lieu/ngu-phap/tao-moi', element: <Navigate to="/app/hoc-lieu/ngu-phap/tao-moi" replace /> },
  { path: '/hoc-lieu/ngu-phap/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/ngu-phap/:id/chinh-sua" replace /> },
  { path: '/hoc-lieu/phat-am', element: <Navigate to="/app/hoc-lieu/phat-am" replace /> },
  { path: '/hoc-lieu/phat-am/tao-moi', element: <Navigate to="/app/hoc-lieu/phat-am/tao-moi" replace /> },
  { path: '/hoc-lieu/phat-am/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/phat-am/:id/chinh-sua" replace /> },
  { path: '/hoc-lieu/phat-am/kich-ban/tao-moi', element: <Navigate to="/app/hoc-lieu/phat-am/kich-ban/tao-moi" replace /> },
  { path: '/hoc-lieu/phat-am/kich-ban/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/phat-am/kich-ban/:id/chinh-sua" replace /> },
  { path: '/hoc-lieu/bai-doc', element: <Navigate to="/app/hoc-lieu/bai-doc" replace /> },
  { path: '/hoc-lieu/bai-doc/tao-moi', element: <Navigate to="/app/hoc-lieu/bai-doc/tao-moi" replace /> },
  { path: '/hoc-lieu/bai-doc/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/bai-doc/:id/chinh-sua" replace /> },
  { path: '/hoc-lieu/bai-nghe', element: <Navigate to="/app/hoc-lieu/bai-nghe" replace /> },
  { path: '/hoc-lieu/bai-nghe/tao-moi', element: <Navigate to="/app/hoc-lieu/bai-nghe/tao-moi" replace /> },
  { path: '/hoc-lieu/bai-nghe/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/bai-nghe/:id/chinh-sua" replace /> },
  { path: '/hoc-lieu/bai-kiem-tra', element: <Navigate to="/app/hoc-lieu/bai-kiem-tra" replace /> },
  { path: '/hoc-lieu/bai-kiem-tra/tao-moi', element: <Navigate to="/app/hoc-lieu/bai-kiem-tra/tao-moi" replace /> },
  { path: '/hoc-lieu/bai-kiem-tra/:id/chinh-sua', element: <Navigate to="/app/hoc-lieu/bai-kiem-tra/:id/chinh-sua" replace /> },
  { path: '/courses/:id', element: <Navigate to="/app/hoc-lieu/khoa-hoc/:id" replace /> },
  { path: '/hoc-lieu/khoa-hoc', element: <Navigate to="/app/hoc-lieu/khoa-hoc" replace /> },
  { path: '/hoc-lieu/khoa-hoc/:id', element: <Navigate to="/app/hoc-lieu/khoa-hoc/:id" replace /> },
  { path: '*', element: <NotFound /> },
])
