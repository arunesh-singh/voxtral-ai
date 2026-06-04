"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export interface Message {
  id: string
  role: "user" | "assistant"
  content: string
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [isMuted, setIsMuted] = useState(false)

  const messagesRef = useRef<Message[]>([])
  const abortControllerRef = useRef<AbortController | null>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const currentAudioUrlRef = useRef<string | null>(null)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  const playTTS = useCallback(async (text: string, signal: AbortSignal) => {
    if (signal.aborted) return
    setIsPlayingAudio(true)
    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal,
      })
      if (!res.ok) throw new Error("TTS unavailable")

      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      if (currentAudioUrlRef.current) URL.revokeObjectURL(currentAudioUrlRef.current)
      currentAudioUrlRef.current = url

      const audio = audioRef.current
      if (audio) {
        audio.src = url
        audio.onended = () => setIsPlayingAudio(false)
        audio.play()
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setIsPlayingAudio(false)
        return
      }
      // Server TTS unavailable — fall back to browser synthesis
      if (typeof window !== "undefined" && window.speechSynthesis) {
        const utt = new SpeechSynthesisUtterance(text)
        utt.onend = () => setIsPlayingAudio(false)
        utt.onerror = () => setIsPlayingAudio(false)
        window.speechSynthesis.cancel()
        window.speechSynthesis.speak(utt)
      } else {
        setIsPlayingAudio(false)
      }
    }
  }, [])

  const sendMessage = useCallback(
    async (text: string) => {
      abortControllerRef.current?.abort()
      if (currentAudioUrlRef.current) {
        URL.revokeObjectURL(currentAudioUrlRef.current)
        currentAudioUrlRef.current = null
      }
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current.src = ""
      }
      setIsPlayingAudio(false)

      const controller = new AbortController()
      abortControllerRef.current = controller

      const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: text }
      const asstMsg: Message = { id: crypto.randomUUID(), role: "assistant", content: "" }
      const asstId = asstMsg.id

      const apiMessages = [...messagesRef.current, userMsg]
      setMessages((prev) => [...prev, userMsg, asstMsg])
      setIsStreaming(true)

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: apiMessages }),
          signal: controller.signal,
        })

        if (!res.ok) throw new Error(`Chat failed: ${res.status}`)

        const reader = res.body!.getReader()
        const decoder = new TextDecoder()
        let fullText = ""

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          fullText += decoder.decode(value, { stream: true })
          const snapshot = fullText
          setMessages((prev) =>
            prev.map((m) => (m.id === asstId ? { ...m, content: snapshot } : m)),
          )
        }

        setIsStreaming(false)

        if (!isMuted && fullText) {
          await playTTS(fullText, controller.signal)
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return
        console.error("Chat error:", err)
        setIsStreaming(false)
      }
    },
    [isMuted, playTTS],
  )

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort()
    setIsStreaming(false)
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ""
    }
    if (typeof window !== "undefined") window.speechSynthesis?.cancel()
    setIsPlayingAudio(false)
  }, [])

  const toggleMute = useCallback(() => setIsMuted((m) => !m), [])

  return {
    messages,
    isStreaming,
    isPlayingAudio,
    isMuted,
    toggleMute,
    sendMessage,
    stopGeneration,
    audioRef,
  }
}
