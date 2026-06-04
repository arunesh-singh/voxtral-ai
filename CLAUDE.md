# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # dev server (turbopack)
npm run build      # production build
npm run lint       # eslint
npm run format     # prettier (ts/tsx)
npm run typecheck  # tsc --noEmit
```

No test runner is configured.

Add shadcn components: `npx shadcn@latest add <component>`

## Architecture

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn/ui (`base-luma` style).

**Directory layout:**
- `app/` — pages/layouts (App Router)
- `components/ui/` — shadcn primitives
- `components/ai/` — custom AI-specific components
- `lib/utils.ts` — `cn()` (clsx + tailwind-merge)
- `hooks/` — custom React hooks (currently empty)

**Theming:** CSS variables (oklch) in `app/globals.css`, toggled via `.dark` class. `next-themes` wraps the app in `ThemeProvider`. Tailwind v4 uses `@import "tailwindcss"` — no `tailwind.config` file.

**`SpeechInput` component** (`components/ai/speech-input.tsx`) has two runtime modes detected on mount:
- `speech-recognition` — uses native `SpeechRecognition`/`webkitSpeechRecognition` API; fires `onTranscriptionChange` with final transcripts
- `media-recorder` — fallback; records audio as `audio/webm` blob, passes it to `onAudioRecorded` callback (caller must do server-side transcription and return the text); `onAudioRecorded` is **required** in this mode

Mode `"none"` disables the button when neither API is available.
