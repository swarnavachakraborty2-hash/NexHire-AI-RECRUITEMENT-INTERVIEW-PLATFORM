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
route.post("/practice/result/:interviewId/:sessionId", authMiddleware, interviewControllers.getInterviewReport)
route.get("/practice/result/:interviewId", authMiddleware, interviewControllers.getPracticeResultByInterviewId)

export default route