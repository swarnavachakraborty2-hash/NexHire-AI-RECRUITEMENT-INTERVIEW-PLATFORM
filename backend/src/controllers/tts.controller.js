import asyncHandler from "../utils/asynchandler.js";
import apiError from "../utils/apiError.js";
import apiResponse from "../utils/apiResponse.js";

const synthesizeQuestion = asyncHandler(async function (req, res) {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";

    // Reject empty or unusually long input to avoid accidental API usage.
    if (!text || text.length > 1000) {
        throw new apiError(400, "Text must be between 1 and 1000 characters.");
    }

    const apiKey = process.env.ELEVENLABS_API_KEY;
    const voiceId = process.env.ELEVENLABS_VOICE_ID;

    if (!apiKey || !voiceId) {
        throw new apiError(500, "ElevenLabs key or voice ID is not configured.");
    }

    const url =
        `https://api.elevenlabs.io/v1/text-to-speech/` +
        `${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`;

    let elevenLabsResponse;
    let result;
    try {
        elevenLabsResponse = await fetch(url, {
            method: "POST",
            headers: {
                "xi-api-key": apiKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                text,
                model_id: "eleven_flash_v2_5",
                language_code: "en",
            }),
        });
        result = await elevenLabsResponse.json();
    } catch (error) {
        console.error("ElevenLabs TTS request failed:", error.message);
        throw new apiError(502, "Could not reach ElevenLabs to generate speech.");
    }

    if (!elevenLabsResponse.ok) {
        // Keep provider details in the server log, but don't expose them to the browser.
        console.error("ElevenLabs TTS request failed:", elevenLabsResponse.status, result?.detail?.message || result?.detail?.status || "Unknown provider error");
        throw new apiError(502, "ElevenLabs could not generate speech. Check the backend log for provider details.");
    }

    if (!result.audio_base64 || !result.alignment) {
        throw new apiError(502, "ElevenLabs returned incomplete speech data.");
    }

    return res.status(200).json(
        new apiResponse(200, "Speech generated successfully.", {
            audioBase64: result.audio_base64,
            alignment: result.alignment,
        })
    );

});

export default { synthesizeQuestion }
