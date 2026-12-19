import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api, { asyncHandler } from '../api/axios'
import AiInterviewerAvatar from '../components/AiInterviewerAvatar.jsx'
import InterviewRecorder from "../components/InterviewRecorder.jsx"

function formatClock(totalSeconds) {
    const safe = Math.max(0, Number(totalSeconds) || 0)
    const hrs = Math.floor(safe / 3600)
    const mins = Math.floor((safe % 3600) / 60)
    const secs = safe % 60
    return [hrs, mins, secs].map((value) => String(value).padStart(2, '0')).join(':')
}

function JobInterviewSession() {
    const { interviewId } = useParams()
    const navigate = useNavigate()

    //initial intervew loading states
    const [interview, setInterview] = useState(null)
    const [session, setSession] = useState(null)
    const [questions, setQuestions] = useState([])
    const [currentIndex, setCurrentIndex] = useState(0)
    const [loading, setLoading] = useState(true)

    //answer states
    const [submitting, setSubmitting] = useState(false)
    const [evaluating, setEvaluating] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [timeLeft, setTimeLeft] = useState(null)
    const [textAnswer, setTextAnswer] = useState('')
    const [codeAnswer, setCodeAnswer] = useState('')
    const [isRecording, setIsRecording] = useState(false)

    //video recording state
    const [videoRecording, setVideoRecording] = useState(false)
    const [stopVideoRequested, setStopVideoRequested] = useState(false)
    const [status, setStatus] = useState(null)

    //fullcreen tracking states
    const [fullscreenExitCount, setFullscreenExitCount] = useState(0)
    const [showFullscreenWarning, setShowFullscreenWarning] = useState(false)
    const [fullscreenCountdownSeconds, setFullscreenCountdownSeconds] = useState(0)
    const [isAbandoning, setIsAbandoning] = useState(false)
    const [abandonFailed, setAbandonFailed] = useState(false)
    const [fullscreenTrackingReady, setFullscreenTrackingReady] = useState(false)

    const recognitionRef = useRef(null)
    const autoFinishRef = useRef(false)
    const abandoningRef = useRef(false)
    const wasFullscreenRef = useRef(false)
    const recordedVideoBlobRef = useRef(null)
    const finishAfterRecordingRef = useRef(false)

    const currentQuestion = questions[currentIndex] || null
    const isCodingQuestion = currentQuestion?.answerType === 'coding' ||
        currentQuestion?.type === 'coding' || Boolean(currentQuestion?.starterCode?.trim())

    //loads session and interview details
    useEffect(() => {
        let mounted = true
        let timer = null
        const loadSession = async () => {
            setLoading(true)
            setErrorMsg('')
            try {
                await asyncHandler(async () => {
                    const response = await api.post(`/interview/practice/${interviewId}/start`, {})
                    const data = response?.data?.data

                    if (!mounted || !data) return

                    const loadedQuestions = Array.isArray(data.questions) ? data.questions : []
                    const savedIndex = Number(data.session?.currentQuestionIndex) || 0
                    const safeIndex = Math.min(
                        Math.max(savedIndex, 0),
                        Math.max(loadedQuestions.length - 1, 0)
                    )

                    setInterview(data.interview)
                    setSession(data.session || null)
                    setQuestions(loadedQuestions)
                    setCurrentIndex(safeIndex)
                    setTimeLeft(Math.max(0, Number(data.interview?.duration) || 20) * 60)
                    setCodeAnswer(loadedQuestions[safeIndex]?.starterCode || '')
                    if (loadedQuestions.length === 0) {
                        setErrorMsg('No questions were found for this interview.')
                    }

                    if (data.session) {
                        timer = setTimeout(() => {
                            if (!mounted) return

                            wasFullscreenRef.current = Boolean(document.fullscreenElement)
                            setFullscreenTrackingReady(true)
                            setShowFullscreenWarning(false)
                            setFullscreenCountdownSeconds(0)
                            setAbandonFailed(false)
                            setVideoRecording(true)
                        }, 2000)
                    }

                })
            } catch (error) {
                if (mounted) {
                    setErrorMsg(error?.response?.data?.message || 'Failed to start interview session')
                }
            } finally {
                if (mounted) setLoading(false)
            }
        }

        if (interviewId) loadSession()

        return () => {
            mounted = false
            if (timer !== null) {
                clearTimeout(timer)
            }
            recognitionRef.current?.stop()
        }
    }, [interviewId])


    const resumeFullScreen = async () => {
        try {
            await document.documentElement.requestFullscreen()
            setFullscreenCountdownSeconds(0)
            setShowFullscreenWarning(false)
            setAbandonFailed(false)
            setErrorMsg('')
        } catch {
            setErrorMsg('Fullscreen could not start. Please try again.')
        }
    }

    const abandonSession = useCallback(async () => {
        if (abandoningRef.current) return
        abandoningRef.current = true //no duplicate requests

        setIsAbandoning(true)
        setAbandonFailed(false)

        try {
            await asyncHandler(async () => {
                await api.patch(`/interview/abandon-interview/${interviewId}`, {})
            })
            navigate('/candidate/interviews', { replace: true })
        } catch (error) {
            abandoningRef.current = false
            setIsAbandoning(false)
            setAbandonFailed(true)
            setErrorMsg(error?.response?.data?.message || 'Could not save the abandoned interview. Please retry.')
        }
    }, [interviewId, navigate])


    //runs initialy aftern session loads 
    useEffect(() => {
        if (loading || !fullscreenTrackingReady || evaluating || !session?._id) return

        const handleFullScreenChange = () => {
            if (document.fullscreenElement) {
                setShowFullscreenWarning(false)
                setFullscreenCountdownSeconds(0)
                setAbandonFailed(false)
                wasFullscreenRef.current = true
                return
            }

            const exitedFullScreen = wasFullscreenRef.current
            wasFullscreenRef.current = false

            if (!exitedFullScreen) return

            setShowFullscreenWarning(true)
            setFullscreenExitCount((prev) => prev + 1)
            setFullscreenCountdownSeconds(0)
        }


        document.addEventListener('fullscreenchange', handleFullScreenChange)

        return () => {
            document.removeEventListener('fullscreenchange', handleFullScreenChange)
        }
    }, [fullscreenTrackingReady, loading, evaluating, session?._id])


    //runs after previous useffect if user is not on fullscreen mode
    useEffect(() => {
        if (
            fullscreenExitCount >= 2 || !fullscreenTrackingReady ||
            loading || evaluating || !session?._id || !showFullscreenWarning ||
            document.fullscreenElement || fullscreenCountdownSeconds >= 60//add count of exit max = 2
        ) return

        const timer = window.setInterval(() => {
            setFullscreenCountdownSeconds((seconds) => Math.min(seconds + 1, 60))
        }, 1000)

        return () => window.clearInterval(timer)
    }, [fullscreenTrackingReady, loading, evaluating, session?._id, showFullscreenWarning, fullscreenCountdownSeconds, fullscreenExitCount])


    useEffect(() => {
        if ((fullscreenCountdownSeconds >= 60 && showFullscreenWarning && !document.fullscreenElement) || (fullscreenExitCount >= 2)) {
            const timeout = window.setTimeout(() => abandonSession(), 0)
            return () => window.clearTimeout(timeout)
        }
    }, [fullscreenCountdownSeconds, showFullscreenWarning, abandonSession, fullscreenExitCount])


    const completeInterview = useCallback(async () => {
        if (!session?._id || evaluating) return

        setEvaluating(true)
        recognitionRef.current?.stop()
        setIsRecording(false)

        try {
            await asyncHandler(async () => {
                await api.post(`/interview/recruitment/${interviewId}/complete`, {})
            })
            navigate(-1)

        } catch (error) {
            setErrorMsg(error?.response?.data?.message || 'Failed to finish interview')
            setEvaluating(false)
        }
    }, [session?._id, evaluating, interviewId, navigate])


    const handleFinishInterview = () => {
        if (!session?._id || finishAfterRecordingRef.current) return

        if (status !== 'recording') {
            abandonSession()
            return
        }

        finishAfterRecordingRef.current = true
        setStopVideoRequested(true)//requests for stoping and storing video recording in ref
    }


    const uploadRecording = (blob) => {
        const extension = blob.type.includes("mp4") ? "mp4" : "webm"
        const formdata = new FormData()
        formdata.append("recording", blob, `interview.${extension}`)

        return asyncHandler(() => api.post(`/interview/sessions/${session._id}/recording`, formdata))
    }


    const handleRecordingReady = async (blob) => {
        recordedVideoBlobRef.current = blob

        if (!finishAfterRecordingRef.current || !blob?.size) {
            abandonSession()
            return
        }
        try {
            await uploadRecording(blob)
            await completeInterview()
        } catch (err) {
            setErrorMsg(err?.response?.data?.message || 'The interview recording could not be saved.')
        }
    }

    useEffect(() => {
        if (loading || evaluating || timeLeft === null) return

        if (timeLeft <= 0) {
            if (!autoFinishRef.current && session?._id) {
                autoFinishRef.current = true
                handleFinishInterview()
            }
            return
        }

        const timer = window.setInterval(() => {
            setTimeLeft((previous) => Math.max(0, (Number(previous) || 0) - 1))
        }, 1000)

        return () => window.clearInterval(timer)
    }, [loading, evaluating, timeLeft, session?._id, handleFinishInterview])


    const toggleRecording = () => {
        if (isRecording) {
            recognitionRef.current?.stop()
            setIsRecording(false)
            return
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

        if (!SpeechRecognition) {
            setErrorMsg('Speech recognition is not supported in this browser. Please type your answer.')
            return
        }

        const recognition = new SpeechRecognition()
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = 'en-US'

        let finalTranscript = textAnswer ? `${textAnswer} ` : ''

        recognition.onresult = (event) => {
            let interim = ''

            for (let index = event.resultIndex; index < event.results.length; index += 1) {
                const transcript = event.results[index][0]?.transcript || ''

                if (event.results[index].isFinal) finalTranscript += `${transcript} `
                else interim += transcript
            }

            setTextAnswer(`${finalTranscript}${interim}`.trim())
        }

        recognition.onerror = () => setIsRecording(false)
        recognition.onend = () => setIsRecording(false)
        recognitionRef.current = recognition
        recognition.start()
        setIsRecording(true)
    }

    const onSubmitAnswer = async () => {
        if (!session?._id || !currentQuestion?._id || submitting) return

        setSubmitting(true)
        setErrorMsg('')
        recognitionRef.current?.stop()
        setIsRecording(false)

        try {
            let nextQuestionIndex
            let isLastQuestion = false

            const answerType = currentQuestion.answerType || (isCodingQuestion ? 'coding' : 'text')

            await asyncHandler(async () => {
                const response = await api.post(
                    `/interview/${session._id}/submit-answer/${currentQuestion._id}`,
                    {
                        answerType,
                        writtenText: !isCodingQuestion ? textAnswer : '',
                        audioTranscript: answerType === 'audio' ? textAnswer : '',
                        submittedCode: isCodingQuestion ? codeAnswer : '',
                    }
                )

                const data = response?.data?.data
                nextQuestionIndex = data?.NextQuestionNumber
                isLastQuestion = data?.isLastQuestion === true

                if (!Number.isInteger(nextQuestionIndex)) {
                    throw new Error('The answer response did not contain a valid next question index.')
                }
            })

            if (isLastQuestion || nextQuestionIndex >= questions.length) {
                handleFinishInterview()
            } else if (questions[nextQuestionIndex]) {
                setCurrentIndex(nextQuestionIndex)
                setTextAnswer('')
                setCodeAnswer(questions[nextQuestionIndex].starterCode || '')
            } else {
                throw new Error('The next question returned by the server was not found.')
            }
        } catch (error) {
            setErrorMsg(error?.response?.data?.message || error.message || 'Failed to submit answer')
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-[#fdeaea] flex items-center justify-center p-6">
                <div className="bg-white rounded-2xl border border-[#f7d6d6] p-8 text-center shadow-sm max-w-sm w-full">
                    <div className="w-10 h-10 rounded-full border-4 border-rose-200 border-t-rose-600 animate-spin mx-auto mb-4" />
                    <h2 className="text-sm font-bold text-slate-900">Preparing AI Interview Room...</h2>
                    <p className="text-xs text-slate-500 mt-1">Loading questions and starting your session.</p>
                </div>
            </div>
        )
    }

    if (evaluating) {
        return (
            <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-6">
                <div className="bg-slate-800 rounded-2xl border border-slate-700 p-10 text-center max-w-md w-full shadow-xl">
                    <div className="w-12 h-12 rounded-full border-4 border-rose-500/30 border-t-rose-500 animate-spin mx-auto mb-5" />
                    <h2 className="text-lg font-extrabold">
                        {interview?.mode === 'practice' ? 'Evaluating Your Interview' : 'Finishing Your Interview'}
                    </h2>
                    <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                        {interview?.mode === 'practice'
                            ? 'NexHire AI is reviewing your responses and generating your scorecard.'
                            : 'Saving your completed interview session.'}
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-[#fdeaea] flex flex-col font-sans">
            <header className="bg-slate-900 text-white border-b border-slate-800 px-4 sm:px-8 py-3.5">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">

                        <div>
                            <h1 className="text-sm font-bold">{interview?.title || 'AI Interview'}</h1>
                            <p className="text-[11px] text-slate-400">
                                {interview?.interviewType} {interview?.difficulty && `• ${interview.difficulty}`}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <span className="text-xs font-bold text-slate-300 bg-slate-800 px-3 py-1.5 rounded-xl border border-slate-700">
                            Question {questions.length ? Math.min(currentIndex + 1, questions.length) : 0} of {questions.length}
                        </span>
                        <span className="px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold border bg-slate-800 text-emerald-300 border-slate-700">
                            {formatClock(timeLeft)}
                        </span>
                    </div>
                </div>
            </header>

            {session?._id && status !== 'recording' && !stopVideoRequested && !isAbandoning && (
                <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-8">
                    <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                        <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-600 text-xs font-extrabold text-white">!</span>
                        <p>
                            <span className="font-bold">Video recording is not active.</span>{' '}
                            Your interview will not be considered if recording is unavailable when you finish. Please allow camera and microphone access when prompted.
                        </p>
                    </div>
                </div>
            )}

            {showFullscreenWarning && (
                <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4">
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="fullscreen-warning-title"
                        className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl"
                    >
                        <h2 id="fullscreen-warning-title" className="text-lg font-bold text-slate-900">
                            {fullscreenExitCount >= 2
                                ? 'You exited fullscreen again'
                                : 'The interview is still in progress'}
                        </h2>

                        <p className="mt-2 text-sm text-slate-600">
                            {isAbandoning
                                ? 'Saving your session as abandoned…'
                                : abandonFailed
                                    ? 'We could not save the abandoned status. Retry to finish ending this interview.'
                                    : fullscreenExitCount >= 2
                                        ? 'Repeated fullscreen exits may affect your interview.'
                                        : 'Please return to fullscreen to continue your interview.'}
                        </p>
                        {!isAbandoning && !abandonFailed && (
                            <p className="mt-2 text-xs font-semibold text-rose-700">
                                enter fullscreen within {Math.max(0, 60 - fullscreenCountdownSeconds)} seconds.
                            </p>
                        )}

                        <button
                            type="button"
                            onClick={abandonFailed ? abandonSession : resumeFullScreen}
                            disabled={isAbandoning}
                            className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                        >
                            {isAbandoning ? 'Ending interview…' : abandonFailed ? 'Retry ending interview' : 'Resume fullscreen'}
                        </button>
                    </div>
                </div>
            )}

            {errorMsg && (
                <div role="alert" className="max-w-7xl w-full mx-auto px-4 sm:px-8 pt-4">
                    <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-xs font-semibold">
                        {errorMsg}
                    </div>
                </div>
            )}

            <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-5 flex flex-col gap-5">
                    <div className="relative isolate overflow-hidden rounded-3xl border border-rose-100 bg-gradient-to-br from-white via-rose-50 to-rose-100 p-6 text-slate-900 shadow-lg shadow-rose-200/40">
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-rose-200/50 blur-3xl"
                        />

                        <div className="relative flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-rose-700">
                                    Your interviewer
                                </p>
                                <p className="mt-1 text-xs text-slate-500">NexHire AI</p>
                            </div>
                            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                Live
                            </span>
                        </div>

                        <div className="relative my-6 flex justify-center">
                            <AiInterviewerAvatar
                                questionId={currentQuestion?._id}
                                questionText={currentQuestion?.questionText}
                            />
                            {videoRecording && (
                                <InterviewRecorder
                                    startRequested={videoRecording}
                                    stopRequested={stopVideoRequested}
                                    onRecordingReady={handleRecordingReady}
                                    onStatusChange={setStatus}
                                />
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs flex-1 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                                Q{currentQuestion?.questionNumber || currentIndex + 1} • {currentQuestion?.type || 'Technical'}
                            </span>
                            {currentQuestion?.answerType && (
                                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold">
                                    Mode: {currentQuestion.answerType}
                                </span>
                            )}
                        </div>

                        <h2 className="text-base font-bold text-slate-900 leading-relaxed">
                            {currentQuestion?.questionText || 'No question loaded.'}
                        </h2>

                        {currentQuestion?.testCases && (
                            <pre className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-mono">
                                {currentQuestion.testCases}
                            </pre>
                        )}
                    </div>
                </section>

                <section className="lg:col-span-7 bg-white rounded-2xl border border-[#f7d6d6] p-6 shadow-xs flex flex-col justify-between gap-5">
                    <div className="space-y-4 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div>
                                <h3 className="text-sm font-extrabold text-slate-900">Your Answer</h3>
                                <p className="text-xs text-slate-500">
                                    {isCodingQuestion
                                        ? 'Write your solution in the code editor below.'
                                        : 'Use the microphone or type your response.'}
                                </p>
                            </div>

                            {!isCodingQuestion && (
                                <button
                                    type="button"
                                    onClick={toggleRecording}
                                    disabled={submitting}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold ${isRecording ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'
                                        } disabled:opacity-50`}
                                >
                                    {isRecording ? 'Stop Recording' : 'Start Speaking'}
                                </button>
                            )}
                        </div>

                        <textarea
                            value={isCodingQuestion ? codeAnswer : textAnswer}
                            onChange={(event) =>
                                isCodingQuestion
                                    ? setCodeAnswer(event.target.value)
                                    : setTextAnswer(event.target.value)
                            }
                            placeholder={
                                isCodingQuestion
                                    ? '// Write your code here...'
                                    : 'Your spoken transcript or written response will appear here...'
                            }
                            disabled={!currentQuestion || submitting}
                            className={`flex-1 min-h-[320px] w-full p-4 rounded-xl text-sm leading-relaxed outline-none border resize-none ${isCodingQuestion
                                ? 'bg-slate-900 text-emerald-300 font-mono border-slate-800'
                                : 'bg-[#fff9f9] text-slate-800 border-[#f7d6d6]'
                                }`}
                        />
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                        <span className="text-[11px] text-slate-400 font-medium">
                            Note: Answers cannot be edited once submitted.
                        </span>
                        <button
                            type="button"
                            onClick={onSubmitAnswer}
                            disabled={submitting || !currentQuestion}
                            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold"
                        >
                            {submitting
                                ? 'Submitting...'
                                : currentIndex + 1 >= questions.length
                                    ? interview?.mode === 'practice'
                                        ? 'Finish & Get Report'
                                        : 'Finish Interview'
                                    : 'Submit Answer & Next →'}
                        </button>
                    </div>
                </section>
            </main>
        </div>
    )
}

export default JobInterviewSession
