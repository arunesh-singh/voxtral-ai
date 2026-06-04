"use client"

import { SendIcon } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { SpeechInput } from "@/components/ai/speech-input"
import { cn } from "@/lib/utils"

interface ChatInputProps {
  onSend: (text: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [text, setText] = useState("")
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleAudioRecorded = useCallback(async (blob: Blob): Promise<string> => {
    const form = new FormData()
    form.append("audio", blob, "recording.webm")
    const res = await fetch("/api/stt", { method: "POST", body: form })
    const data = await res.json()
    return data.text ?? ""
  }, [])

  const handleTranscription = useCallback(
    (transcript: string) => {
      if (transcript.trim()) {
        onSend(transcript.trim())
      }
    },
    [onSend],
  )

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText("")
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
    }
  }, [text, disabled, onSend])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value)
    const el = e.target
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  }, [])

  return (
    <div className="flex items-end gap-2 rounded-2xl border bg-background px-3 py-2 shadow-sm focus-within:ring-1 focus-within:ring-ring">
      <textarea
        ref={textareaRef}
        className={cn(
          "max-h-40 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground",
          "scrollbar-thin",
        )}
        disabled={disabled}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        placeholder="Message..."
        rows={1}
        value={text}
      />
      <div className="flex shrink-0 items-center gap-1">
        <SpeechInput
          disabled={disabled}
          forceMediaRecorder
          onAudioRecorded={handleAudioRecorded}
          onTranscriptionChange={handleTranscription}
          size="icon-sm"
          variant="ghost"
        />
        <Button
          disabled={disabled || !text.trim()}
          onClick={handleSend}
          size="icon-sm"
          variant="ghost"
        >
          <SendIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}
