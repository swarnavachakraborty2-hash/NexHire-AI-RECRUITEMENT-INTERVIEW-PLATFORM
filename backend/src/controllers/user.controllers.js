import asyncHandler from "../utils/asynchandler.js";
import otpModel from "../models/otp.model.js";
import apiError from "../utils/apiError.js";
import apiResponse from "../utils/apiResponse.js";
import uploadFile from "../utils/cloudinary.js";
import sendEmail from '../services/email.service.js'
import jobModel from "../models/job.model.js";
import applicationModel from "../models/application.model.js";
import candidateModel from "../models/candidate.model.js"
import companyMemberModel from "../models/companyMember.model.js";
import notificationModel from "../models/notification.model.js"
import userModel from "../models/user.model.js";
import companyModel from "../models/company.model.js";
import { generateOtp, generateHTMLotp } from "../utils/otp.js"
import interviewQuestionModel from "../models/interviewQuestion.model.js"
import interviewModel from "../models/interview.model.js";
import interviewSessionModel from "../models/interviewSession.model.js";
import answerModel from "../models/answer.model.js";
import evaluationModel from "../models/evaluation.model.js";
import jwt from "jsonwebtoken";


const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
}

const Register = asyncHandler(async function (req, res) {
    const { name, email, password, role } = req.body

    if (!email.endsWith('@gmail.com')) {
        throw new apiError(400, "invalid email format")
    }


    if (email != "") {
        const emailExists = await userModel.findOne({
            email: email
        })


        if (emailExists) {
            throw new apiError(400, "email already in use")
        }
    }
    else {
        throw new apiError(400, "email is required")
    }

    let result
    if (req.file) {

        result = await uploadFile(req.file.path)

    }

    if (!password || password.length < 5 || password.length > 20) {
        throw new apiError(400, "password must be between 5 and 20 characters")
    }

    if (!role) {
        throw new apiError(400, "please select your role")
    }


    const user = await userModel.create({
        name: name,
        email: email,
        password: password,
        role: role,
        avatar: req.file ? result.url : ""
    })

    const otp = generateOtp()
    const otpHTML = generateHTMLotp(otp)

    await otpModel.create({
        email,
        user: user._id,
        otp: otp
    })

    await sendEmail(email, "OTP verification", `your otp is ${otp}`, otpHTML)

    const userCreated = await userModel.findById({
        _id: user._id
    }).select("-password -refreshToken")

    if (!userCreated) {
        throw new apiError(500, "something went wrong")
    }

    return res.status(201).json(
        new apiResponse(200, "user registered successfully", userCreated)
    )
})

const verifyOtp = asyncHandler(async function (req, res) {
    const { otp, email } = req.body

    if (!otp) {
        throw new apiError(400, "otp is required")
    }

    const query = { otp: otp }
    if (email) {
        query.email = email
    }

    const otpDoc = await otpModel.findOne(query)

    if (!otpDoc) {
        throw new apiError(400, "invalid or expired otp")
    }

    const foundUser = await userModel.findByIdAndUpdate(
        otpDoc.user,
        { verified: true },
        { new: true }
    ).select("-password -refreshToken")

    await otpModel.deleteMany({
        user: otpDoc.user
    })

    return res.status(200).json(
        new apiResponse(200, "email verified successfully", foundUser)
    )

})

const DefaultLogin = asyncHandler(async function (req, res) {
    const { email, password } = req.body

    if (!email) {
        throw new apiError(400, "email is required")
    }

    const foundUser = await userModel.findOne({
        email: email
    })

    if (!foundUser) {
        throw new apiError(400, "invalid email")
    }

    if (!foundUser.verified) {
        throw new apiError(401, "email is not verified")
    }

    const matched = await foundUser.verifyPassword(password)

    if (!matched) {
        throw new apiError(400, "invalid password")
    }

    const accessToken = foundUser.generateAccessToken()
    const refreshToken = foundUser.generateRefreshToken()

    foundUser.refreshToken = refreshToken
    await foundUser.save({ validateBeforeSave: false })

    const loggedInUser = await userModel.findById(foundUser._id).select("-email -password -refreshToken")

    return res.status(200).cookie("refreshToken", refreshToken, options).json(
        new apiResponse(200, "logged in successfully", { user: loggedInUser, accessToken })
    )
})

const getCurrUser = asyncHandler(async function (req, res) {
    const curr_user_id = req.user._id

    const user = await userModel.findById(curr_user_id).select("-password -refreshToken")

    const authHeader = req.headers.authorization || req.headers.Authorization
    const token = authHeader ? authHeader.split(" ")[1] : null

    return res.status(200).json(
        new apiResponse(200, "user fetched successfully", { user, accessToken: token })
    )
})


const refreshToken = asyncHandler(async function (req, res) {
    const incomingRefreshToken = req.cookies?.refreshToken

    if (!incomingRefreshToken) {
        throw new apiError(401, "unauthorised: refresh token missing")
    }

    try {
        const decoded = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
        const user = await userModel.findById(decoded?._id)

        if (!user) {
            throw new apiError(401, "invalid refresh token: user not found")
        }

        if (user.refreshToken !== incomingRefreshToken) {
            throw new apiError(401, "refresh token is expired or has been used")
        }

        const accessToken = user.generateAccessToken()
        const newRefreshToken = user.generateRefreshToken()

        user.refreshToken = newRefreshToken
        await user.save({ validateBeforeSave: false })

        return res.status(200).cookie("refreshToken", newRefreshToken, options)
            .json(
                new apiResponse(200, "refreshed token successfully", { accessToken })
            )
    } catch (error) {
        throw new apiError(401, error?.message || "invalid refresh token")
    }
})


const logout = asyncHandler(async function (req, res) {
    const curr_user_id = req.user._id

    if (!curr_user_id) {
        throw new apiError(401, "user is not logged in")
    }

    const user = await userModel.findById(curr_user_id)
    if (user) {
        user.refreshToken = null
        await user.save({ validateBeforeSave: false })
    }

    res.clearCookie("refreshToken", options)

    res.status(200).json(
        new apiResponse(200, "logged out successfully")
    )
})

const updateAccount = asyncHandler(async function (req, res) {
    const userId = req.user?._id;

    if (!userId) {
        throw new apiError(401, "unauthorized: user not logged in");
    }

    const { name, email } = req.body;

    const user = await userModel.findById(userId);
    if (!user) {
        throw new apiError(404, "user does'nt exist");
    }

    const updateFields = {};

    if (name && name.trim() !== "") {
        updateFields.name = name.trim();
    }

    if (email && email.trim() !== "" && email !== user.email) {
        if (!email.endsWith("@gmail.com")) {
            throw new apiError(400, "invalid email format");
        }
        const emailExists = await userModel.findOne({ email });
        if (emailExists) {
            throw new apiError(400, "email already in use");
        }
        updateFields.email = email.trim();
    }

    if (req.file) {
        const uploadResult = await uploadFile(req.file.path);
        if (!uploadResult || (!uploadResult.secure_url && !uploadResult.url)) {
            throw new apiError(500, "failed to upload avatar");
        }
        updateFields.avatar = uploadResult.secure_url || uploadResult.url;
    } else if (req.body.avatar) {
        updateFields.avatar = req.body.avatar;
    }

    if (Object.keys(updateFields).length === 0) {
        throw new apiError(400, "no fields provided to update");
    }

    const updatedUser = await userModel.findByIdAndUpdate(
        userId,
        { $set: updateFields },
        { new: true, runValidators: true }
    ).select("-password -refreshToken");

    return res.status(200).json(
        new apiResponse(200, "account updated successfully", updatedUser)
    );
});



const deleteAccount = asyncHandler(async function (req, res) {
    const userId = req.user?._id
    if (!userId) {
        throw new apiError(401, "user is not logged in")
    }

    const user = await userModel.findById(userId)
    if (!user) {
        throw new apiError(404, "account does not exist")
    }

    const memberships = await companyMemberModel.find({ userId }).select("companyId role")
    const ownedCompanyIds = memberships
        .filter((membership) => membership.role === "owner")
        .map((membership) => membership.companyId)

    let recruiterIds = [userId]
    if (ownedCompanyIds.length) {
        const companyMembers = await companyMemberModel
            .find({ companyId: { $in: ownedCompanyIds } })
            .select("userId")
        recruiterIds = [
            ...new Map(
                [userId, ...companyMembers.map((member) => member.userId)]
                    .map((id) => [id.toString(), id])
            ).values()
        ]
    }

    const jobs = user.role === "Recruiter"
        ? await jobModel.find({ postedBy: { $in: recruiterIds } }).select("_id")
        : []
    const jobIds = jobs.map((job) => job._id)

    const interviewConditions = [{ candidateId: userId }]
    if (jobIds.length) interviewConditions.push({ jobId: { $in: jobIds } })
    if (ownedCompanyIds.length) interviewConditions.push({ companyId: { $in: ownedCompanyIds } })
    const interviews = await interviewModel.find({ $or: interviewConditions }).select("_id")
    const interviewIds = interviews.map((interview) => interview._id)

    const sessionConditions = [{ candidateId: userId }]
    if (interviewIds.length) sessionConditions.push({ interviewId: { $in: interviewIds } })
    const sessions = await interviewSessionModel
        .find({ $or: sessionConditions })
        .select("_id")
    const sessionIds = sessions.map((session) => session._id)

    const questions = interviewIds.length
        ? await interviewQuestionModel.find({ interviewId: { $in: interviewIds } }).select("_id")
        : []
    const questionIds = questions.map((question) => question._id)

    const answerConditions = [{ candidateId: userId }]
    if (sessionIds.length) answerConditions.push({ sessionId: { $in: sessionIds } })
    if (questionIds.length) answerConditions.push({ questionId: { $in: questionIds } })

    const evaluationConditions = [{ candidateId: userId }]
    if (sessionIds.length) evaluationConditions.push({ sessionId: { $in: sessionIds } })
    if (interviewIds.length) evaluationConditions.push({ interviewId: { $in: interviewIds } })

    await answerModel.deleteMany({ $or: answerConditions })
    await evaluationModel.deleteMany({ $or: evaluationConditions })
    if (sessionIds.length) {
        await interviewSessionModel.deleteMany({ _id: { $in: sessionIds } })
    }
    if (questionIds.length) {
        await interviewQuestionModel.deleteMany({ _id: { $in: questionIds } })
    }
    if (interviewIds.length) {
        await interviewModel.deleteMany({ _id: { $in: interviewIds } })
    }

    const applicationConditions = [{ candidateId: userId }]
    if (jobIds.length) applicationConditions.push({ jobId: { $in: jobIds } })
    if (ownedCompanyIds.length) applicationConditions.push({ companyId: { $in: ownedCompanyIds } })
    await applicationModel.deleteMany({ $or: applicationConditions })

    if (jobIds.length) {
        await jobModel.deleteMany({ _id: { $in: jobIds } })
    }
    await candidateModel.deleteMany({ userId })
    await notificationModel.deleteMany({ recipientId: userId })
    await otpModel.deleteMany({ user: userId })

    if (ownedCompanyIds.length) {
        await companyModel.deleteMany({ _id: { $in: ownedCompanyIds } })
    }
    await companyMemberModel.deleteMany({
        $or: [
            { userId },
            ...(ownedCompanyIds.length ? [{ companyId: { $in: ownedCompanyIds } }] : [])
        ]
    })

    await userModel.findByIdAndDelete(userId)

    res.clearCookie("refreshToken", options)
    return res.status(200).json(
        new apiResponse(200, "account deleted successfully")
    )
})


export default { Register, DefaultLogin, verifyOtp, getCurrUser, refreshToken, logout, updateAccount, deleteAccount }
