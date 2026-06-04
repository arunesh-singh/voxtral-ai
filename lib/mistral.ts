// Server-only — never import from client components
import { Mistral } from "@mistralai/mistralai"

export const MISTRAL_BASE_URL = process.env.MISTRAL_BASE_URL ?? "https://api.mistral.ai"
// STT can run on a separate local endpoint (e.g. oMLX) while chat/TTS use the cloud
export const MISTRAL_STT_BASE_URL = process.env.MISTRAL_STT_BASE_URL ?? MISTRAL_BASE_URL
export const MISTRAL_STT_API_KEY = process.env.MISTRAL_STT_API_KEY ?? process.env.MISTRAL_API_KEY ?? "local"

export const mistral = new Mistral({
  apiKey: process.env.MISTRAL_API_KEY ?? "local",
  serverURL: MISTRAL_BASE_URL,
})

export const STT_MODEL = process.env.MISTRAL_STT_MODEL ?? "voxtral-mini-latest"
export const CHAT_MODEL = process.env.MISTRAL_CHAT_MODEL ?? "mistral-small-latest"
export const TTS_MODEL = process.env.MISTRAL_TTS_MODEL ?? "mistral-tts-latest"
export const TTS_VOICE = process.env.MISTRAL_TTS_VOICE ?? undefined
