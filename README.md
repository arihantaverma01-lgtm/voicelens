# VoiceLens

> The world went digital, but no one should be left standing outside it. Independence isn't about seeing the screen. It's about never having to say, “Can you help me with my phone?”

VoiceLens is a voice-first assistant concept for blind and low-vision smartphone users. It explains screenshots aloud and helps users work out the next step.

**ATLAS Hackathon 2026 · Prompt to Product · TC3: Accessible Everything**

## What it does

- Voice welcome and microphone permission after the user activates Start.
- Spoken guidance for choosing or sharing a screenshot.
- Explicit consent before a screenshot is sent to the configured AI service.
- Spoken screen descriptions and follow-up questions.
- Large, high-contrast controls and screen-reader-friendly status updates.
- Android PWA share-target support, subject to device/browser testing.

## Try it

1. Deploy the project to Vercel.
2. Add `LLM_API_KEY` in Vercel Project Settings → Environment Variables.
3. Optionally set `LLM_BASE_URL` and `LLM_MODEL`. Defaults target Groq's OpenAI-compatible API and `qwen/qwen3.8-27b`.
4. Redeploy after setting environment variables.
5. Open the deployed site in a supported browser, activate Start, and allow microphone access.
6. Choose a screenshot or, on a compatible installed Android PWA, share an image to VoiceLens.

## How it works

The browser prepares a selected image and sends it to `/api/describe` only after the user confirms. The Vercel function sends the image and question to the configured vision model. The browser reads the answer aloud using speech synthesis. The API key stays in the server environment; never put it in browser code or commit it to GitHub.

## Important limitations

- This is screenshot-based assistance, not live access to other apps. It cannot see a changing screen, hear TalkBack, or tap controls in other apps.
- Android share-target behavior varies by browser and device and must be tested on the actual phone.
- Browser speech recognition is not supported consistently everywhere. Buttons remain available as a fallback.
- AI can misread screens. Verify important information and make consequential choices yourself.
- Hosting and AI providers may have usage limits or charges. Check the current provider terms and usage before deploying; free usage is not guaranteed indefinitely.

## AI development disclosure

Update this section to accurately describe the tools and assistance used during your actual development and testing.
