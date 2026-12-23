// src/App.jsx
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import LandingPage from './components/LandingPage';
import Login from './components/Login';
import DashboardLayout from './components/DashboardLayout';
import Dashboard from './components/Dashboard';
import StudentProfile from './components/StudentProfile';
import LiveSession from './components/LiveSession';
import Payment from './components/Payment';
import PaymentSuccess from './components/PaymentSuccess';
import StudentReceipts from './components/StudentReceipts';
import ExamView from './components/ExamView';
import Resources from './components/Resources';
import Library from './components/Library';
import Faculty from './components/Faculty';
import Contact from './components/Contact';
import AdminDashboard from './components/AdminDashboard';
import AdminPayments from './components/AdminPayments';
import AdminUsers from './components/AdminUsers';
import AdminIntakes from './components/AdminIntakes';
import AdminCourses from './components/AdminCourses';
import AdminAcademics from './components/AdminAcademics';
import AdminReports from './components/AdminReports';
import AdminSettings from './components/AdminSettings';
import AdmissionForm from './components/AdmissionForm';
import Registration from './components/Registration';
import IntakeRegistration from './components/IntakeRegistration';
import IntakeInformation from './components/IntakeInformation';
import CourseRegistration from './components/CourseRegistration';
import ProtectedAdminRoute from './components/ProtectedAdminRoute';
import ChangePassword from './components/ChangePassword';
import ProtectedLecturerRoute from './components/ProtectedLecturerRoute';
import LecturerCourses from './components/LecturerCourses';
import LecturerSchedule from './components/LecturerSchedule';
import LecturerGrades from './components/LecturerGrades';
import Journals from './components/Journals';
import StudyStudio from './components/StudyStudio';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import SessionTimeoutManager from './components/SessionTimeoutManager';
import ExamsPortal from './components/ExamsPortal';
import LegalPolicy from './components/LegalPolicy';

function App() {
  return (
    <Router>
      <SessionTimeoutManager />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Registration />} />
        <Route path="/registration" element={<Registration />} />
        <Route path="/register/intake" element={<IntakeRegistration />} />
        <Route path="/register/intake/setup" element={<IntakeRegistration />} />
        <Route path="/apply" element={<AdmissionForm />} />
        <Route path="/payment-success" element={<PaymentSuccess />} />
        <Route path="/payment" element={<Payment />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/journals" element={<Journals />} />
        


        {/* Dashboard Routes — nested under DashboardLayout */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="intake-information" element={<IntakeInformation />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="registration" element={<CourseRegistration />} />
          <Route path="live-session" element={<LiveSession />} />
          <Route path="payment" element={<Payment />} />  
          <Route path="receipts" element={<StudentReceipts />} />
          <Route path="exams" element={<ExamsPortal />} />
          <Route path="exams/:examId" element={<ExamView />} />
          <Route path="resources" element={<Resources />} />
          <Route path="library" element={<Library />} />
          <Route path="study-studio" element={<StudyStudio />} />
          <Route path="journals" element={<Journals />} />
          <Route path="grades" element={<LecturerGrades />} />
          <Route path="faculty" element={<Faculty />} />
          <Route path="contact" element={<Contact />} />
          <Route path="change-password" element={<ChangePassword />} />
          <Route path="my-courses" element={<ProtectedLecturerRoute><LecturerCourses /></ProtectedLecturerRoute>} />
          <Route path="schedule" element={<ProtectedLecturerRoute><LecturerSchedule /></ProtectedLecturerRoute>} />
          <Route path="grades" element={<ProtectedLecturerRoute><LecturerGrades /></ProtectedLecturerRoute>} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/privacy-policy" element={<LegalPolicy policyKey="privacy" />} />
        <Route path="/terms-of-service" element={<LegalPolicy policyKey="terms" />} />
        <Route path="/refund-policy" element={<LegalPolicy policyKey="refunds" />} />
        <Route path="/cookie-policy" element={<LegalPolicy policyKey="cookies" />} />

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>} />
        <Route path="/admin/users" element={<ProtectedAdminRoute><AdminUsers /></ProtectedAdminRoute>} />
        <Route path="/admin/intakes" element={<ProtectedAdminRoute><AdminIntakes /></ProtectedAdminRoute>} />
        <Route path="/admin/registrations" element={<ProtectedAdminRoute><AdminUsers pendingOldStudentRegistrationsOnly /></ProtectedAdminRoute>} />
        <Route path="/admin/courses" element={<ProtectedAdminRoute><AdminCourses /></ProtectedAdminRoute>} />
        <Route path="/admin/academics" element={<ProtectedAdminRoute><AdminAcademics /></ProtectedAdminRoute>} />
        <Route path="/admin/exams" element={<ProtectedAdminRoute><ExamsPortal inAdminLayout /></ProtectedAdminRoute>} />
        <Route path="/admin/payments" element={<ProtectedAdminRoute><AdminPayments /></ProtectedAdminRoute>} />
        <Route path="/admin/reports" element={<ProtectedAdminRoute><AdminReports /></ProtectedAdminRoute>} />
        <Route path="/admin/settings" element={<ProtectedAdminRoute><AdminSettings /></ProtectedAdminRoute>} />
        
      </Routes>
    </Router>
  );
}

export default App;