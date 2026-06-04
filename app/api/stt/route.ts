export const runtime = "nodejs"

import { STT_MODEL, MISTRAL_STT_BASE_URL, MISTRAL_STT_API_KEY } from "@/lib/mistral"

export async function POST(request: Request) {
  const formData = await request.formData()
  const audioBlob = formData.get("audio") as Blob | null

  if (!audioBlob) {
    return Response.json({ error: "Missing audio field" }, { status: 400 })
  }

  // Materialize blob data before forwarding — undici can't stream a Blob
  // whose internal body source was consumed by request.formData()
  const arrayBuffer = await audioBlob.arrayBuffer()
  const audioFile = new File([arrayBuffer], "recording.webm", {
    type: audioBlob.type || "audio/webm",
  })

  const outForm = new FormData()
  outForm.append("file", audioFile)
  outForm.append("model", STT_MODEL)

  const res = await fetch(`${MISTRAL_STT_BASE_URL}/v1/audio/transcriptions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${MISTRAL_STT_API_KEY}` },
    body: outForm,
  })

  if (!res.ok) {
    return Response.json({ error: await res.text() }, { status: res.status })
  }

  const data = await res.json()
  return Response.json({ text: data.text })
}
