import mongoose from "mongoose";

const interviewSchema = new mongoose.Schema({
    companyId: {//optional
        type: mongoose.Schema.Types.ObjectId,
        ref: "Company",
        required: function () { return this.mode === "recruitment"; }
    },
    jobId: {//optional
        type: mongoose.Schema.Types.ObjectId,
        ref: "Job"
    },
    candidateId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    mode: {
        type: String,
        enum: ["recruitment", "practice"],
        required: true
    },
    interviewType: {//behavioral, communication, technical etc
        type: String,
        required: true,
        trim: true,
        enum: ["verbal", "technical", "behavioral", "communicational", "situational", "competency-based", "strengths-based", "brain-teasers"]
    },
    difficulty: {
        type: String,
        trim: true
    },
    duration: {
        type: Number,
        required: true,
        min: 1
    },
    answerModes: {
        type: [String],
        default: []
    },
    status: {
        type: String,
        default: "draft",
        enum: ["draft", "active", "completed"],
        trim: true
    },
    scheduledAt: {//optional
        type: Date
    }
}, {
    timestamps: true
});

interviewSchema.index({ companyId: 1, jobId: 1 });
interviewSchema.index({ candidateId: 1, mode: 1 });

const interviewModel = mongoose.model("Interview", interviewSchema);

export default interviewModel;
