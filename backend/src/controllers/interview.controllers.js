import asyncHandler from "../utils/asynchandler.js";
import apiError from "../utils/apiError.js";
import apiResponse from "../utils/apiResponse.js";
import uploadFile from "../utils/cloudinary.js";
import companyMemberModel from "../models/companyMember.model.js";
import aiServices from "../services/gemini.service.js";
import interviewService from "../services/interview.service.js";
import interviewQuestionModel from "../models/interviewQuestion.model.js"
import interviewModel from "../models/interview.model.js";
import interviewSessionModel from "../models/interviewSession.model.js";
import answerModel from "../models/answer.model.js";
import evaluationModel from "../models/evaluation.model.js";
import userModel from "../models/user.model.js";
import mongoose from "mongoose";


const createPracticeInterview = asyncHandler(async function (req, res) {
    const { title, interviewType, difficulty, duration, answerModes, topics } = req.body
    if (!title || !interviewType || !difficulty || !duration) {
        throw new apiError(400, "Please provide all required fields: title, interviewType, difficulty, and duration");
    }
    const userId = req.user._id
    const user = await userModel.findById(userId).select("name")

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

    const generatedQuestions = await aiServices.generateInterviewQuestions({ name: user.name, title, interviewType, difficulty, answerModes: answerModes ? answerModes : [], duration, topics: topics ? topics : "" })
    if (!generatedQuestions || generatedQuestions.length == 0) {
        throw new apiError(400, "could'nt generate interview questions")
    }

    const QuestionsToInsert = generatedQuestions.map((question) => ({
        interviewId: createdInterview._id,
        questionNumber: question.questionNumber,
        questionText: question.questionText.trim(),
        type: question.type,
        answerType: question.answerType,
        actualAnswer: question.actualAnswer,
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
    const interviews = await interviewModel.find({ candidateId, mode: "practice" }).sort({ createdAt: -1 })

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
    if (!interview.candidateId || interview.candidateId.toString() !== candidateId.toString()) {
        throw new apiError(403, "you are not assigned to this interview")
    }
    if (interview.status == 'completed') {
        throw new apiError(400, "interview is already completed")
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

    const questions = await interviewQuestionModel.find({ interviewId }).sort({ questionNumber: 1 })

    return res.status(200).json(
        new apiResponse(200, "session started successfully", {
            session,
            questions,
            interview,
            totalQuestions: questions.length
        })
    )
})


const submitAnswer = asyncHandler(async function (req, res) {

    const { sessionId, questionId } = req.params
    const candidateId = req.user._id
    const { videoStorageUrl, audioTranscript, writtenText, submittedCode } = req.body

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

    const question = await interviewQuestionModel.findById(questionId).select("answerType")
    const savedAnswer = await answerModel.create({
        sessionId,
        questionId,
        candidateId,
        answerType: question?.answerType || "",
        videoStorageUrl: videoStorageUrl || "",
        writtenText: writtenText || "",
        audioTranscript: audioTranscript || "",
        submittedCode: submittedCode || "",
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


const completeRecruitmentInterview = asyncHandler(async function (req, res) {
    const { interviewId } = req.params
    const candidateId = req.user._id
    const interview = await interviewModel.findOne({
        _id: interviewId,
        candidateId,
        mode: "recruitment"
    })

    if (!interview) {
        throw new apiError(404, "recruitment interview not found")
    }

    const session = await interviewSessionModel.findOne({
        interviewId,
        candidateId,
        status: "in_progress"
    })
    if (!session) {
        throw new apiError(404, "active interview session not found")
    }

    interview.status = "completed"
    await interview.save()
    session.status = "completed"
    session.completedAt = new Date()
    await session.save()

    return res.status(200).json(
        new apiResponse(200, "recruitment interview completed successfully", {
            interviewId: interview._id,
            status: interview.status
        })
    )
})


const getInterviewReport = asyncHandler(async function (req, res) {
    const { interviewId } = req.params
    const candidateId = req.user._id

    const interview = await interviewModel.findOne({
        _id: interviewId,
        candidateId,
        mode: "practice"
    })
    if (!interview) {
        throw new apiError(404, "practice interview not found")
    }

    const session = await interviewSessionModel.findOne({ interviewId, candidateId }).sort({ createdAt: -1 }).select("_id")
    if (!session) {
        throw new apiError(400, "no session created yet")
    }

    const questions = await interviewQuestionModel.find({ interviewId }).sort({ questionNumber: 1 })
    const answers = await answerModel.find({ sessionId: session._id })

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
                : "Unanswered",
            correctAnswer: q.actualAnswer,
        }
    })

    const existingEvaluation = await evaluationModel.findOne({ interviewId, sessionId: session._id, candidateId })
    if (existingEvaluation) {
        return res.status(200).json(
            new apiResponse(200, "practice interview report is ready", { evaluation: existingEvaluation, questionAndAnswers })
        )
    }

    interview.status = "completed"
    await interview.save()

    await interviewSessionModel.findOneAndUpdate(
        { _id: session._id, candidateId },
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
        sessionId: session._id,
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
        new apiResponse(200, "practice interview report is ready", { evaluation, questionAndAnswers })
    )
})


const createJobInterview = asyncHandler(async function (req, res) {
    const { jobId, companyId, candidateId } = req.params
    const { title, interviewType, difficulty, duration, answerModes, topics } = req.body
    if (!title || !interviewType || !difficulty || !duration) {
        throw new apiError(400, "Please provide all required fields: title, interviewType, difficulty, and duration");
    }

    const user = await userModel.findById(candidateId).select("name")


    const createdInterview = await interviewService.createPracticeInterview({
        jobId,
        companyId,
        candidateId,
        title,
        interviewType,
        difficulty,
        duration,
        mode: "recruitment",
        answerModes: answerModes ? answerModes : [],
        status: "draft"
    })
    if (!createdInterview) {
        throw new apiError(400, "could'nt create interview")
    }

    const generatedQuestions = await aiServices.generateInterviewQuestions({ name: user.name, title, interviewType, difficulty, answerModes: answerModes ? answerModes : [], duration, topics: topics ? topics : "" })
    if (!generatedQuestions || generatedQuestions.length == 0) {
        throw new apiError(400, "could'nt generate interview questions")
    }

    const QuestionsToInsert = generatedQuestions.map((question) => ({
        interviewId: createdInterview._id,
        questionNumber: question.questionNumber,
        questionText: question.questionText.trim(),
        type: question.type,
        answerType: question.answerType,
        actualAnswer: question.actualAnswer,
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


const getInterviewedCandidates = asyncHandler(async function (req, res) {
    const { jobId, companyId } = req.params

    const allInterviewedCandidates = await interviewModel.aggregate([
        {
            $match: {
                companyId: new mongoose.Types.ObjectId(companyId),
                jobId: new mongoose.Types.ObjectId(jobId),
                mode: "recruitment"
            }
        },
        {
            $group: {
                _id: "$candidateId",
                totalInterviews: { $sum: 1 }
            }
        },
        {
            $lookup: {
                from: "users",
                localField: "_id",
                foreignField: "_id",
                as: "candidate",
                pipeline: [
                    {
                        $project: {
                            _id: 1,
                            name: 1,
                            email: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $unwind: "$candidate"
        },
        {
            $project: {
                candidateId: 0
            }
        }
    ])


    return res.status(200).json(
        new apiResponse(200, "interviewed candidates fetched successfully", allInterviewedCandidates)
    )
})


const getJobCandidateInterviews = asyncHandler(async function (req, res) {
    const { companyId, jobId, candidateId } = req.params
    const interviews = await interviewModel.aggregate([
        {
            $match: {
                companyId: new mongoose.Types.ObjectId(companyId),
                jobId: new mongoose.Types.ObjectId(jobId),
                candidateId: new mongoose.Types.ObjectId(candidateId),
            }
        },
        {
            $addFields: {
                isCompleted: {
                    $cond: {
                        if: { $eq: ["$status", "completed"] },
                        then: true,
                        else: false
                    }
                },
                isAbandoned: {
                    $cond: {
                        if: { $eq: ["$status", "abandoned"] },
                        then: true,
                        else: false
                    }
                },
                isActive: {
                    $cond: {
                        if: { $eq: ["$status", "active"] },
                        then: true,
                        else: false
                    }
                }
            }
        }
    ])
    if (!interviews?.length) {
        throw new apiError(400, "no interviews for this candidate found")
    }
    return res.status(200).json(
        new apiResponse(200, "candidate interviews fetched successfully", interviews)
    )
})


const getCompanyInterviews = asyncHandler(async function (req, res) {
    const { companyId } = req.params

    const interviews = await interviewModel.find({
        companyId
    }).sort({ createdAt: -1 }).populate("candidateId")

    if (!interviews.length) {
        throw new apiError(400, "no interviews found")
    }

    return res.status(200).json(
        new apiResponse(200, "interviews fetched successfully", interviews)
    )
})


const getCandidateInterviewReport = asyncHandler(async function (req, res) {
    const { interviewId, candidateId } = req.params
    const { jobId } = req.params

    const interview = await interviewModel.findOne({
        _id: interviewId,
        jobId,
        candidateId,
        mode: "recruitment"
    })
    if (!interview) {
        throw new apiError(404, "recruitment interview not found")
    }

    const membership = await companyMemberModel.findOne({
        userId: req.user._id,
        companyId: interview.companyId,
        status: "active"
    })
    if (!membership) {
        throw new apiError(403, "you are not authorized to view this interview report")
    }

    const session = await interviewSessionModel.findOne({ interviewId, candidateId }).sort({ createdAt: -1 }).select("_id recordingUrl")
    if (!session) {
        throw new apiError(400, "no session created yet")
    }
    const videoRecording = session.recordingUrl

    const questions = await interviewQuestionModel.find({ interviewId }).sort({ questionNumber: 1 })
    const answers = await answerModel.find({ sessionId: session._id })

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
                : "Unanswered",
            correctAnswer: q.actualAnswer,
        }
    })

    const existingEvaluation = await evaluationModel.findOne({ interviewId, sessionId: session._id, candidateId })
    if (existingEvaluation) {
        return res.status(200).json(
            new apiResponse(200, "practice interview report is ready", { evaluation: existingEvaluation, questionAndAnswers, videoRecording })
        )
    }

    interview.status = "completed"
    await interview.save()

    await interviewSessionModel.findOneAndUpdate(
        { _id: session._id, candidateId },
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
        sessionId: session._id,
        candidateId: candidateId,
        overallScore: report.overallScore,
        technicalScore: report.technicalScore,
        communicationScore: report.communicationScore,
        problemSolvingScore: report.problemSolvingScore,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        recommendations: report.recommendations,
        feedBackSummary: report.feedbackSummary,
        recruiterDecision: report.finalDecision
    })

    if (!evaluation) {
        throw new apiError(400, "evaluation model is not created")
    }

    return res.status(200).json(
        new apiResponse(200, "practice interview report is ready", { evaluation, questionAndAnswers, videoRecording })
    )
})

const getAllJobsInterviews = asyncHandler(async function (req, res) {
    const candidateId = req.user._id

    const interviews = await interviewModel.aggregate([
        {
            $match: {
                candidateId: new mongoose.Types.ObjectId(candidateId),
                mode: "recruitment",
                status: { $in: ["draft", "completed"] }
            }
        },
        {
            $lookup: {
                from: "jobs",
                localField: "jobId",
                foreignField: "_id",
                as: "jobId",
                pipeline: [
                    {
                        $project: {
                            title: 1,
                            type: 1,
                            method: 1
                        }
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "companies",
                localField: "companyId",
                foreignField: "_id",
                as: "companyId",
                pipeline: [
                    {
                        $project: {
                            name: 1,
                            logo: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                jobId: { $first: "$jobId" },
                companyId: { $first: "$companyId" }
            }
        },
        {
            $sort: { createdAt: -1 }
        }
    ])

    return res.status(200).json(
        new apiResponse(200, "interviews fetched successfully", interviews)
    )
})


const getAllCompletedJobsInterviews = asyncHandler(async function (req, res) {
    const candidateId = req.user._id

    const interviews = await interviewModel.aggregate([
        {
            $match: {
                candidateId: new mongoose.Types.ObjectId(candidateId),
                mode: "practice",
                status: "completed"
            }
        },
        {
            $lookup: {
                from: "jobs",
                localField: "jobId",
                foreignField: "_id",
                as: "jobId",
                pipeline: [
                    {
                        $project: {
                            title: 1,
                            type: 1,
                            method: 1
                        }
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "companies",
                localField: "companyId",
                foreignField: "_id",
                as: "companyId",
                pipeline: [
                    {
                        $project: {
                            name: 1,
                            logo: 1
                        }
                    }
                ]
            }
        },
        {
            $lookup: {
                from: "evaluations",
                localField: "_id",
                foreignField: "interviewId",
                as: "report",
                pipeline: [
                    {
                        $project: {
                            overallScore: 1,
                            recruiterDecision: 1
                        }
                    }
                ]
            }
        },
        {
            $addFields: {
                overallScore: { $first: "$report.overallScore" },
                verdict: { $first: "$report.recruiterDecision" },
                jobId: { $first: "$jobId" },
                companyId: { $first: "$companyId" }
            }
        },
        {
            $sort: { createdAt: -1 }
        }
    ])

    return res.status(200).json(
        new apiResponse(200, "interviews fetched successfully", interviews)
    )
})



const deleteRecruiterInterview = asyncHandler(async function (req, res) {
    const { interviewId, companyId } = req.params
    const membership = await companyMemberModel.findOne({
        userId: req.user._id,
        companyId,
        status: "active"
    })
    if (!membership) {
        throw new apiError(403, "you are not an active member of a company")
    }

    const deletedInterview = await interviewModel.findOneAndDelete({
        mode: "recruitment",
        _id: interviewId,
        companyId: membership.companyId,
    })
    if (!deletedInterview) {
        throw new apiError(404, "recruitment interview not found")
    }

    await interviewQuestionModel.deleteMany({ interviewId })
    const session = await interviewSessionModel.findOneAndDelete({ interviewId })
    if (session) {
        await answerModel.deleteMany({ sessionId: session._id })
        await evaluationModel.findOneAndDelete({ interviewId, sessionId: session._id })
    } else {
        console.log("could not delete session")
    }

    return res.status(200).json(
        new apiResponse(200, "interview deleted successfully")
    )
})

const deleteCandidateInterview = asyncHandler(async function (req, res) {
    const { interviewId } = req.params
    const userId = req.user._id

    const deletedInterview = await interviewModel.findOneAndDelete({
        mode: "practice",
        candidateId: userId,
        _id: interviewId
    })
    if (!deletedInterview) {
        throw new apiError(404, "practice interview not found")
    }

    await interviewQuestionModel.deleteMany({ interviewId })
    const session = await interviewSessionModel.findOneAndDelete({ interviewId })
    if (session) {
        await answerModel.deleteMany({ sessionId: session._id })
        await evaluationModel.findOneAndDelete({ interviewId, sessionId: session._id })
    }


    return res.status(200).json(
        new apiResponse(200, "interview deleted successfully")
    )
})

const abandonInterview = asyncHandler(async function (req, res) {
    const { interviewId } = req.params

    const interview = await interviewModel.findByIdAndUpdate(interviewId, {
        status: "abandoned"
    })
    const session = await interviewSessionModel.findOneAndDelete({ interviewId })
    if (session) {
        await interviewQuestionModel.deleteMany({ interviewId })
        await answerModel.deleteMany({ sessionId: session._id })
        await evaluationModel.findOneAndDelete({ interviewId, sessionId: session._id })
    }

    if (!interview) {
        throw new apiError(400, "could'nt abandon interview")
    }

    return res.status(200).json(
        new apiResponse(200, "interview abandoned successfully", interview)
    )
})

const storeInterviewRecording = asyncHandler(async function (req, res) {
    const candidateId = req.user._id
    const { sessionId } = req.params

    const session = await interviewSessionModel.findOne({
        _id: sessionId,
        candidateId
    })

    if (!session) {
        throw new apiError(400, "could not find candidate's session")
    }

    if (!req.file) {
        throw new apiError(400, "recording not found")
    }

    const recording = req.file
    const result = await uploadFile(recording.path)

    if (!result?.secure_url) {
        throw new apiError(400, "failed to upload video to cloudinary")
    }

    session.recordingUrl = result.secure_url
    await session.save()

    return res.status(200).json(
        new apiResponse(200, "recording saved successfully", session)
    )
})

export default {
    createPracticeInterview,
    getAllPracticeInterviews,
    startPracticeSession,
    submitAnswer,
    getInterviewReport,
    completeRecruitmentInterview,
    createJobInterview,
    getInterviewedCandidates,
    getJobCandidateInterviews,
    getCompanyInterviews,
    getCandidateInterviewReport,
    getAllJobsInterviews,
    deleteRecruiterInterview,
    deleteCandidateInterview,
    getAllCompletedJobsInterviews,
    abandonInterview,
    storeInterviewRecording
}
