import express from "express";
import companyControllers from "../controllers/company.controllers.js";
import authMiddleware from "../middlewares/auth.middleware.js";
import upload from "../middlewares/multer.js";
import interviewControllers from "../controllers/interview.controllers.js";

const route = express.Router();

//candidate
route.post("/practice/create-interview", authMiddleware, interviewControllers.createPracticeInterview)
route.get("/practice/interviews", authMiddleware, interviewControllers.getAllPracticeInterviews)
route.post("/practice/:interviewId/start", authMiddleware, interviewControllers.startPracticeSession)
route.post("/:sessionId/submit-answer/:questionId", authMiddleware, interviewControllers.submitAnswer)
route.post("/practice/result/:interviewId", authMiddleware, interviewControllers.getInterviewReport)
route.get("/get-all-jobs-interviews", authMiddleware, interviewControllers.getAllJobsInterviews)
route.get("/get-all-completed-jobs-interviews", authMiddleware, interviewControllers.getAllCompletedJobsInterviews)
route.delete("/candidate/delete-interview/:interviewId", authMiddleware, interviewControllers.deleteCandidateInterview)
route.patch("/abandon-interview/:interviewId", authMiddleware, interviewControllers.abandonInterview)
route.post("/sessions/:sessionId/recording", authMiddleware, upload.single("recording"), interviewControllers.storeInterviewRecording)


//recruiter
route.post("/recruitment/create-interview/:companyId/:jobId/:candidateId", authMiddleware, interviewControllers.createJobInterview)
route.post("/recruitment/:interviewId/complete", authMiddleware, interviewControllers.completeRecruitmentInterview)
route.get("/recruitment/job-interviewed-candidates/:companyId/:jobId", authMiddleware, interviewControllers.getInterviewedCandidates)
route.get("/recruitment/job-candidate-interviews/:companyId/:jobId/:candidateId", authMiddleware, interviewControllers.getJobCandidateInterviews)
route.get("/recruitment/job-candidate-interview-report/:jobId/:candidateId/:interviewId", authMiddleware, interviewControllers.getCandidateInterviewReport)
route.get("/recruitment/company-interviews/:companyId", authMiddleware, interviewControllers.getCompanyInterviews)
route.delete("/recruiter/delete-interview/:interviewId/:companyId", authMiddleware, interviewControllers.deleteRecruiterInterview)


export default route
