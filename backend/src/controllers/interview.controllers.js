import asyncHandler from "../utils/asyncHandler.js";
import apiError from "../utils/apiError.js";
import apiResponse from "../utils/apiResponse.js";
import uploadFile from "../utils/cloudinary.js";
import companyModel from "../models/company.model.js";
import companyMemberModel from "../models/companyMember.model.js";
import aiServices from "../services/gemini.service.js";
import interviewService from "../services/interview.service.js";
import interviewQuestionModel from "../models/interviewQuestion.model.js"
import interviewModel from "../models/interview.model.js";
import interviewSessionModel from "../models/interviewSession.model.js";
import answerModel from "../models/answer.model.js";
import evaluationModel from "../models/evaluation.model.js";



const createPracticeInterview = asyncHandler(async function (req, res) {

    const { title, interviewType, difficulty, duration, answerModes, topics } = req.body
    if (!title || !interviewType || !difficulty || !duration) {
        throw new apiError(400, "Please provide all required fields: title, interviewType, difficulty, and duration");
    }
    const userId = req.user._id

    const createdInterview = await interviewService.createPracticeInterview({
        candidateId: userId,
        title,
        interviewType,
        difficulty,
        duration,
        mode: "practice",
        answerModes: answerModes ? answerModes : [],
        status: "draft"
    })
    if (!createdInterview) {
        throw new apiError(400, "could'nt create interview")
    }

    const generatedQuestions = await aiServices.generateInterviewQuestions({ title, interviewType, difficulty, duration, topics: topics ? topics : [] })
    if (!generatedQuestions || generatedQuestions.length == 0) {
        throw new apiError(400, "could'nt generate interview questions")
    }

    const QuestionsToInsert = generatedQuestions.map((question) => ({
        interviewId: createdInterview._id,
        questionNumber: question.questionNumber,
        questionText: question.questionText.trim(),
        type: question.type,
        answerType: question.answerType,
        expectedTopics: question.expectedTopics,
        timeLimit: question.timeLimit,
        starterCode: question.starterCode,
        testCases: question.testCases
    }))
    const interviewQuestions = await interviewQuestionModel.insertMany(QuestionsToInsert)

    if (!interviewQuestions || interviewQuestions.length === 0) {
        throw new apiError(400, "could'nt create questions")
    }

    return res.status(201).json(
        new apiResponse(201, "practice interview created successfully", createdInterview)
    )
})


const getAllPracticeInterviews = asyncHandler(async function (req, res) {
    const candidateId = req.user._id
    const interviews = await interviewModel.find({ candidateId, mode: "practice" })

    if (!interviews) {
        throw new apiError(400, "no practice interviews created yet")
    }

    return res.status(200).json(
        new apiResponse(200, "interviews fetched successfully", interviews)
    )
})


const startPracticeSession = asyncHandler(async function (req, res) {

    const { interviewId } = req.params
    const candidateId = req.user._id

    const interview = await interviewModel.findById(interviewId)
    if (!interview) {
        throw new apiError(400, "interview not found")
    }
    interview.status = "active"
    await interview.save()

    let session = null
    session = await interviewSessionModel.findOne({
        interviewId,
        candidateId,
        status: "in_progress",
    })
    if (!session) {
        session = await interviewSessionModel.create({
            interviewId,
            candidateId,
            status: "in_progress",
            currentQuestionIndex: 0,
            startedAt: new Date()
        })
    }

    const allQuestions = await interviewQuestionModel.find({ interviewId }).sort({ questionNumber: 1 })
    const existingAnswers = await answerModel.find({ sessionId: session._id, candidateId }).select("questionId")
    const answeredIds = new Set(existingAnswers.map((a) => a.questionId.toString()))
    const questions = allQuestions.filter((q) => !answeredIds.has(q._id.toString()))

    return res.status(200).json(
        new apiResponse(200, "session started successfully", {
            session,
            questions,
            interview,
            totalQuestions: allQuestions.length,
            answeredCount: answeredIds.size
        })
    )
})


const submitAnswer = asyncHandler(async function (req, res) {

    const { sessionId, questionId } = req.params
    const candidateId = req.user._id
    const { answerType, videoStorageUrl, audioTranscript, writtenText, submittedCode, codeLanguage } = req.body

    const session = await interviewSessionModel.findOne({
        _id: sessionId,
        candidateId,
        status: "in_progress"
    })

    if (!session) {
        throw new apiError(400, "could not find active session")
    }

    const alreadyAnswered = await answerModel.findOne({ sessionId, candidateId, questionId })
    if (alreadyAnswered) {
        throw new apiError(400, "you have already answered to this question")
    }

    const savedAnswer = await answerModel.create({
        sessionId,
        questionId,
        candidateId,
        answerType: answerType || "written",
        videoStorageUrl: videoStorageUrl || "",
        writtenText: writtenText || "",
        audioTranscript: audioTranscript || "",
        submittedCode: submittedCode || "",
        codeLanguage: codeLanguage || "javascript",
        submittedAt: new Date()
    });


    if (!savedAnswer) {
        throw new apiError(400, "could not submit answer")
    }

    session.currentQuestionIndex += 1
    await session.save()

    const totalQuestions = await interviewQuestionModel.countDocuments({ interviewId: session.interviewId })
    const isLastQuestion = session.currentQuestionIndex >= totalQuestions

    return res.status(200).json(
        new apiResponse(200, "answer submitted successfully", { answer: savedAnswer, NextQuestionNumber: session.currentQuestionIndex, isLastQuestion })
    )
})


const getInterviewReport = asyncHandler(async function (req, res) {
    const { interviewId, sessionId } = req.params
    const candidateId = req.user._id

    const existingEvaluation = await evaluationModel.findOne({ sessionId, candidateId })
    if (existingEvaluation) {
        return res.status(200).json(
            new apiResponse(200, "practice interview report is ready", existingEvaluation)
        )
    }

    const questions = await interviewQuestionModel.find({ interviewId }).sort({ questionNumber: 1 })
    const answers = await answerModel.find({ sessionId })

    const questionAndAnswers = questions.map((q) => {
        const a = answers.filter((a) => a.questionId.toString() === q._id.toString())
        if (a.length > 1) {
            throw new apiError(400, "more than one question with same ids can't exist")
        }
        return {
            questionNumber: q.questionNumber,
            questionText: q.questionText,
            type: q.type,
            expectedTopics: q.expectedTopics,
            testCases: q.testCases,
            candidateAnswer: a[0]
                ? (a[0].submittedCode || a[0].videoStorageUrl || a[0].audioTranscript || a[0].writtenText || "Unanswered")
                : "Unanswered"
        }
    })

    const interview = await interviewModel.findOne({ _id: interviewId })
    interview.status = "completed"
    await interview.save()

    await interviewSessionModel.findOneAndUpdate(
        { _id: sessionId, candidateId },
        { $set: { status: "completed", completedAt: new Date() } }
    )

    const report = await aiServices.generateInterviewReport({
        interviewTitle: interview.title,
        interviewType: interview.interviewType,
        difficulty: interview.difficulty,
        qaList: questionAndAnswers
    })

    const evaluation = await evaluationModel.create({
        interviewId: interviewId,
        sessionId: sessionId,
        candidateId: candidateId,
        overallScore: report.overallScore,
        technicalScore: report.technicalScore,
        communicationScore: report.communicationScore,
        problemSolvingScore: report.problemSolvingScore,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        recommendations: report.recommendations,
        feedBackSummary: report.feedbackSummary
    })

    if (!evaluation) {
        throw new apiError(400, "evaluation model is not created")
    }

    return res.status(200).json(
        new apiResponse(200, "practice interview report is ready", evaluation)
    )
})


const getPracticeResultByInterviewId = asyncHandler(async function (req, res) {
    const { interviewId } = req.params
    const candidateId = req.user._id

    const interview = await interviewModel.findOne({ _id: interviewId, candidateId })
    if (!interview) {
        throw new apiError(404, "interview not found")
    }

    const evaluation = await evaluationModel
        .findOne({ interviewId, candidateId })
        .sort({ createdAt: -1 })

    if (!evaluation) {
        throw new apiError(404, "interview report not found yet")
    }

    const questions = await interviewQuestionModel.find({ interviewId }).sort({ questionNumber: 1 })
    const answers = await answerModel.find({ sessionId: evaluation.sessionId, candidateId })
    const answersMap = new Map(answers.map((a) => [a.questionId.toString(), a]))

    const qaBreakdown = questions.map((q) => {
        const ans = answersMap.get(q._id.toString())
        return {
            _id: q._id,
            questionNumber: q.questionNumber,
            questionText: q.questionText,
            type: q.type,
            answerType: q.answerType,
            expectedTopics: q.expectedTopics || [],
            candidateAnswer: ans
                ? (ans.submittedCode || ans.audioTranscript || ans.writtenText || ans.videoStorageUrl || "Unanswered")
                : "Unanswered",
            isCode: Boolean(ans?.submittedCode),
            codeLanguage: ans?.codeLanguage || "javascript"
        }
    })

    return res.status(200).json(
        new apiResponse(200, "practice interview report fetched successfully", {
            interview,
            evaluation,
            qaBreakdown
        })
    )
})



export default { createPracticeInterview, getAllPracticeInterviews, startPracticeSession, submitAnswer, getInterviewReport, getPracticeResultByInterviewId }