# VoiceLens

> The world went digital, but no one should be left standing outside it. Independence isn't about seeing the screen. It's about never having to say, "Can you help me with my phone?"

**A voice that explains the screen.**

VoiceLens helps blind and low-vision phone users understand what is on their screen and what to do next. Send it a an image/screenshot of text or products or poster website screenshot ect , and it answers out loud and guide .

**Live demo: https://voicelens-self.vercel.app/**

ATLAS Hackathon 2026 · TC3: Accessible Everything · Solo entry by Arihanta

## Why it matters

A screen reader tells you what is on the screen. But one unlabeled button or one confusing error box can still stop a blind person and force them to ask for help. VoiceLens explains what the screen means and what to do next.

## Try it

1. Open the live demo in Chrome on Android and tap Start.
2. Allow the microphone and say what you need help with.
3. Double tap to choose a screenshot. The newest picture is usually first.
4. Confirm, and VoiceLens speaks the answer. Ask follow-up questions by voice, or use the buttons.

## How it works

The browser sends the screenshot to a small Vercel function, only after the user confirms. The function asks a vision AI model to explain it, and the browser reads the answer aloud. The API key stays on the server.

## MVP limits

- Works on screenshots, not the live screen. A website cannot watch other apps. A native Android app is the next step.
- Sharing from Android and voice recognition depend on the phone and browser, so buttons are always available.
- The AI can misread a screen. Check important things, like payments, yourself.

## Built with AI, openly

Claude helped plan the project a little  and draft the first code. ChatGPT was used for many later edits. And finnally The idea, decisions, testing and deployment were done by the builder(me)(arihanta). Details are in the PDF.