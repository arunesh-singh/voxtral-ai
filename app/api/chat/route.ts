export const runtime = "nodejs"

import { CHAT_MODEL, MISTRAL_BASE_URL } from "@/lib/mistral"

const SYSTEM_PROMPT =
  "You are a helpful voice assistant. Keep responses concise and conversational. " +
  "Avoid markdown formatting, bullet points, or code blocks — your responses will be spoken aloud. " +
  "Respond in 1-3 short sentences unless the user explicitly asks for more detail."

const MAX_HISTORY = 20

export async function POST(request: Request) {
  const { messages } = await request.json()
  const trimmed = messages
    .slice(-MAX_HISTORY)
    .map(({ role, content }: { role: string; content: string }) => ({ role, content }))

  const res = await fetch(`${MISTRAL_BASE_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.MISTRAL_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: CHAT_MODEL,
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...trimmed],
      stream: true,
    }),
  })

  if (!res.ok) {
    return Response.json({ error: await res.text() }, { status: res.status })
  }

  const encoder = new TextEncoder()
  const readable = new ReadableStream({
    async start(controller) {
      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buf = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split("\n")
        buf = lines.pop() ?? ""
        for (const line of lines) {
          const trimmed = line.replace(/^data:\s*/, "")
          if (!trimmed || trimmed === "[DONE]") continue
          try {
            const json = JSON.parse(trimmed)
            const delta = json.choices?.[0]?.delta?.content
            if (typeof delta === "string" && delta) {
              controller.enqueue(encoder.encode(delta))
            }
          } catch {
            // skip malformed SSE lines
          }
        }
      }
      controller.close()
    },
  })

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
