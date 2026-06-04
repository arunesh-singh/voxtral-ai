"use client"

import { Volume2Icon, VolumeXIcon } from "lucide-react"
import { useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { ChatInput } from "@/components/ai/chat-input"
import { Message } from "@/components/ai/message"
import { useChat } from "@/hooks/use-chat"

export function Chat() {
  const { messages, isStreaming, isMuted, toggleMute, sendMessage, audioRef } = useChat()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b px-4 py-3">
        <span className="text-sm font-medium">Voxtral</span>
        <Button onClick={toggleMute} size="icon-sm" variant="ghost">
          {isMuted ? <VolumeXIcon className="size-4" /> : <Volume2Icon className="size-4" />}
        </Button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Say something or type a message to start.
            </p>
          </div>
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-3">
            {messages.map((msg, i) => (
              <Message
                content={msg.content}
                isStreaming={isStreaming && i === messages.length - 1 && msg.role === "assistant"}
                key={msg.id}
                role={msg.role}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </main>

      <footer className="border-t px-4 py-3">
        <div className="mx-auto max-w-2xl">
          <ChatInput disabled={isStreaming} onSend={sendMessage} />
        </div>
      </footer>

      <audio className="hidden" ref={audioRef} />
    </div>
  )
}
