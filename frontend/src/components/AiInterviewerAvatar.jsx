import { useEffect, useRef, useState } from 'react'
import { TalkingHead } from '@met4citizen/talkinghead'


function AiInterviewerAvatar({ isSpeaking }) {
  const containerRef = useRef(null)
  const headRef = useRef(null)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    let isMounted = true

    async function loadAvatar() {
      try {

        const head = new TalkingHead(containerRef.current, {
          lipsyncModules: ["en", "fi"],
          lipsyncLang: "en",
          modelMovementFactor: 1,
          cameraView: "upper"
        });

        headRef.current = head

        await head.showAvatar({
          url: '/avatars/julia.glb',
          body: 'F',
          avatarMood: 'neutral',
          ttsLang: "en-GB",
          ttsVoice: "en-GB-Standard-A",
          lipsyncLang: 'en',
          avatarIdleEyeContact: 0.2,
          avatarSpeakingEyeContact: 0.5,
          avatarSpeakingHeadMove: 0.5,
          baseline: {
            // Adjust Avaturn head angle and eye lids
            headRotateX: -0.05,
            eyeBlinkLeft: 0.15,
            eyeBlinkRight: 0.15
          }
        });

        if (!isMounted) head.stop()
      } catch (error) {
        console.log("failed to load avatar", error);
        if (isMounted) setLoadError(true)
      }
    }

    loadAvatar()

    return () => {
      isMounted = false
      headRef.current.stop()
      containerRef.current.replaceChildren()
    }
  }, [])

  return (
    <div
      className={`relative h-40 w-40 shrink-0 overflow-hidden rounded-full border-2 bg-slate-800 ${isSpeaking ? 'border-rose-500' : 'border-slate-700'
        }`}
      role="img"
      aria-label="Julia, AI interviewer"
    >
      <div ref={containerRef} className="h-full w-full" aria-hidden="true" />
      {loadError && (
        <div
          role="alert"
          className="absolute inset-0 flex items-center justify-center bg-slate-900 p-3 text-center text-xs text-rose-200"
        >
          Could not load Julia’s avatar.
        </div>
      )}
    </div>
  )
}

export default AiInterviewerAvatar
