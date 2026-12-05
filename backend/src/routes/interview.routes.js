import express from "express";
import companyControllers from "../controllers/company.controllers.js";
import authMiddleware from "../middlewares/auth.middleware.js";
import upload from "../middlewares/multer.js";
import interviewControllers from "../controllers/interview.controllers.js";

const route = express.Router();

route.post("/practice/create-interview", authMiddleware, interviewControllers.createPracticeInterview)
route.get("/practice/interviews", authMiddleware, interviewControllers.getAllPracticeInterviews)
route.post("/practice/:interviewId/start", authMiddleware, interviewControllers.startPracticeSession)
route.post("/practice/:sessionId/submit-answer/:questionId", authMiddleware, interviewControllers.submitAnswer)
route.post("/practice/result/:interviewId", authMiddleware, interviewControllers.getInterviewReport)
route.post("/recruitment/create-interview/:companyId/:jobId", authMiddleware, interviewControllers.createJobInterview)
route.get("/recruitment/job-candidates/:companyId/:jobId", authMiddleware, interviewControllers.getInterviewedCandidates)
route.get("/recruitment/candidate-job-reports/:companyId/:jobId/:candidateId", authMiddleware, interviewControllers.getCandidateReports)
route.get("/recruitment/candidate-job-report/:jobId/:candidateId/:interviewId", authMiddleware, interviewControllers.getCandidateReports)
route.get("/recruitment/company-interviews/:companyId", authMiddleware, interviewControllers.getCandidateReports)

export default route