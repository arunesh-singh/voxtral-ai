export const runtime = "nodejs"

import { TTS_VOICE, TTS_MODEL, MISTRAL_BASE_URL } from "@/lib/mistral"

let cachedVoiceId: string | null = null

async function getVoiceId(): Promise<string | null> {
  if (cachedVoiceId) return cachedVoiceId
  if (process.env.MISTRAL_TTS_VOICE) {
    cachedVoiceId = process.env.MISTRAL_TTS_VOICE
    return cachedVoiceId
  }
  if (TTS_VOICE) {
    cachedVoiceId = TTS_VOICE
    return cachedVoiceId
  }
  // Auto-discover first available voice
  const res = await fetch(`${MISTRAL_BASE_URL}/v1/audio/voices`, {
    headers: { Authorization: `Bearer ${process.env.MISTRAL_API_KEY}` },
  })
  if (!res.ok) return null
  const data = await res.json()
  const voices: { id: string }[] = data.voices ?? data.data ?? []
  cachedVoiceId = voices[0]?.id ?? null
  return cachedVoiceId
}

export async function POST(request: Request) {
  const { text } = await request.json()

  if (!text || typeof text !== "string") {
    return Response.json({ error: "Missing text" }, { status: 400 })
  }

  const voiceId = await getVoiceId()
  if (!voiceId) {
    return Response.json(
      {
        error:
          "No TTS voice configured. Create a voice at https://console.mistral.ai and set MISTRAL_TTS_VOICE=<id> in .env.local",
      },
      { status: 503 },
    )
  }

  const body: Record<string, unknown> = {
    model: TTS_MODEL,
    input: text,
    voice: voiceId,
    response_format: "mp3",
  }

  const res = await fetch(`${MISTRAL_BASE_URL}/v1/audio/speech`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.text()
    console.error("TTS API error:", res.status, err)
    return Response.json({ error: err }, { status: res.status })
  }

  const data = await res.json()
  const audioData: string = data.audio_data ?? data.audioData
  if (!audioData) {
    console.error("TTS response missing audio_data:", data)
    return Response.json({ error: "No audio data in response" }, { status: 502 })
  }

  return new Response(Buffer.from(audioData, "base64"), {
    headers: { "Content-Type": "audio/mpeg" },
  })
}
