import { useEffect, useRef } from 'react'
import { useReactMediaRecorder } from 'react-media-recorder'

function InterviewRecorder({ startRequested, stopRequested, onRecordingReady, onStatusChange }) {
    const previewRef = useRef(null)
    const {
        status,
        startRecording,
        stopRecording,
        previewStream,
        error
    } =
        useReactMediaRecorder({
            video: true,
            audio: true,
            onStop: (_blobUrl, blob) => onRecordingReady(blob),
        })

    useEffect(() => {
        if (previewRef.current) {
            previewRef.current.srcObject = previewStream || null
        }
    }, [previewStream])

    useEffect(() => {
        onStatusChange?.(status)
    }, [status, onStatusChange])

    useEffect(() => {
        if (stopRequested) {
            if (status === 'recording') stopRecording()
            return
        }

        if (startRequested && (status === 'idle' || status === 'stopped')) {
            startRecording()
        }
    }, [startRequested, stopRequested, status, startRecording, stopRecording])


    return (
        <div className="absolute -bottom-3 right-0 z-20 w-28 sm:w-32">
            <div className="relative aspect-video overflow-hidden rounded-xl border-2 border-white bg-slate-900 shadow-lg">
                <video
                    ref={previewRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                    aria-label="Your live camera preview"
                />
                {!previewStream && (
                    <div className="absolute inset-0 flex items-center justify-center px-2 text-center text-[10px] font-medium text-white">
                        Camera preview
                    </div>
                )}
                {status === 'recording' && (
                    <span className="absolute left-1.5 top-1.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[8px] font-bold text-white">
                        REC
                    </span>
                )}
            </div>

            {error && (
                <p className="mt-1 rounded bg-white/95 p-1 text-[9px] font-medium text-rose-700 shadow">
                    Camera/microphone error: {error}
                </p>
            )}
        </div>
    )
}

export default InterviewRecorder
