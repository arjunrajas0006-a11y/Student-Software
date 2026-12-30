import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AppLayout from './components/AppLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ResourcePage from './pages/ResourcePage.jsx';
import UploadQuestionsPage from './pages/UploadQuestionsPage.jsx';
import TestsPage from './pages/TestsPage.jsx';
import TestEditorPage from './pages/TestEditorPage.jsx';
import ResultsPage from './pages/ResultsPage.jsx';
import ResultPage from './pages/ResultPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import StudentTestPage from './pages/student/StudentTestPage.jsx';
import StudentResults from './pages/student/StudentResults.jsx';
import TestScreen from './pages/student/TestScreen.jsx';

export default function App() {
  return <Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<LoginPage />} />
    <Route element={<ProtectedRoute portal="student" />}>
      <Route path="/student/attempt/:attemptId" element={<TestScreen />} />
      <Route path="/student" element={<AppLayout />}>
        <Route index element={<StudentDashboard />} />
        <Route path="tests/:testId" element={<StudentTestPage />} />
        <Route path="results" element={<StudentResults />} />
        <Route path="results/:attemptId" element={<ResultPage portal="student" />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>
    </Route>
    <Route element={<ProtectedRoute portal="staff" />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/manage/:resourceKey" element={<ResourcePage />} />
        <Route path="/questions/upload" element={<UploadQuestionsPage />} />
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/tests/:testId" element={<TestEditorPage />} />
        <Route path="/results" element={<ResultsPage />} />
        <Route path="/results/:attemptId" element={<ResultPage portal="staff" />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>;
}
