"use client"

import { SpeechInput } from "@/components/ai/speech-input"
import { Button } from "@/components/ui/button"
import { useState } from "react"

export default function Page() {
  const [transcript, setTranscript] = useState("")
  return (
    <div className="flex w-full items-center justify-center">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 p-4">
        <SpeechInput
          size="lg"
          onTranscriptionChange={(text) =>
            setTranscript((prev) => `${prev} ${text}`)
          }
        />
        <div className="w-full rounded-lg border bg-muted/50 p-4">
          <p className="text-sm text-muted-foreground">
            {transcript || "Click the microphone to start recording..."}
          </p>
        </div>
      </div>
    </div>
  )
}
