import './App.css'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import Register from './pages/Register'
import Login from './pages/Login'
import VerifyOtp from './pages/VerifyOtp'
import RecruiterHome from './pages/Recruiter.home'
import CandidateHome from './pages/Candidate.home'
import Sidebar from './components/Sidebar'
import CandidateProfile from './pages/Candidate.profile'
import CandidateProfileSetup from './pages/Candidate.ProfileSetup'
import CandidateApplications from './pages/Candidate.applications'
import CandidateInterviews from './pages/Candidate.interviews'
import CandidatePractice from './pages/Candidate.practice'
import CandidateJob from './pages/Candidate.job'
import RecruiterJob from './pages/Recruiter.job'
import RecruiterProfile from './pages/Recruiter.profile'
import RecruiterProfileSetup from './pages/Recruiter.ProfileSetup'
import CandidateSession from './pages/Candidate.session'
import CandidatePracticeResult from './pages/Candidate.practice.result'
import RecruiterCandidateInterviews from './pages/Recruiter.candidate.interviews'
import RecruiterCandidateReport from './pages/Recruiter.candidate.report'
import JobInterviewSession from './pages/Job.interview.session'
import Privacy from './pages/Privacy'

function App() {
  return (
    <Router>
      <Routes>
        {/* Auth routes */}
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<Login />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/privacy" element={<Privacy />} />

        {/* Recruiter Portal */}
        <Route path="/recruiter/home" element={<RecruiterHome />} />
        <Route path="/recruiter/profile" element={<RecruiterProfile />} />
        <Route path="/recruiter/profile-setup" element={<RecruiterProfileSetup />} />
        <Route path="/recruiter/jobs/:id" element={<RecruiterJob />} />
        <Route path="/recruiter/job/:id" element={<RecruiterJob />} />
        <Route path="/recruiter/job/:id/:companyId/:candidateId" element={<RecruiterCandidateInterviews />} />
        <Route path="/recruiter/job/:id/:companyId/:candidateId/:interviewId/report" element={<RecruiterCandidateReport />} />

        {/* Candidate Portal */}
        <Route path="/candidate" element={<Sidebar />}>
          <Route path="/candidate/home" element={<CandidateHome />} />
          <Route path="/candidate/applications" element={<CandidateApplications />} />
          <Route path="/candidate/interviews" element={<CandidateInterviews />} />
        </Route>
        <Route path="/candidate/practice" element={<CandidatePractice />} />
        <Route path="/candidate/session/:interviewId" element={<CandidateSession />} />
        <Route path="/candidate/practice/session/:interviewId" element={<CandidateSession />} />
        <Route path="/candidate/interview/session/:interviewId" element={<JobInterviewSession />} />
        <Route path="/candidate/practice/result/:interviewId" element={<CandidatePracticeResult />} />
        <Route path="/candidate/profile" element={<CandidateProfile />} />
        <Route path="/candidate/profile-setup" element={<CandidateProfileSetup />} />
        <Route path="/candidate/job/:id" element={<CandidateJob />} />
        {/* Fallback route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  )
}

export default App
