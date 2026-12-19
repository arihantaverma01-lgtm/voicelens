# VoiceLens

> "A screen no one can see should never be a door no one can open."

VoiceLens is a voice-first helper that tells blind and low-vision phone users what is on their screen and what to do next.

ATLAS Hackathon 2026, Prompt to Product. Topic TC3: Accessible Everything. Solo entry.

Live prototype: [(Vercel) link:]
Pitch video: [FILL IN: video link]
builder(me): [Arihanta Verma]

---

## The problem

One unlabeled button or one confusing error pop-up can stop a blind person from paying a bill or filling a form. Screen readers read out the names of items, but they do not always explain what the screen means or what to do next.

## What VoiceLens does

Send it a screenshot or photo and it answers out loud: what kind of screen it is, where the main buttons are, what an error means and how to fix it. Users can also ask follow-up questions by voice, like "Where is the pay button?"

The app is built to be used without sight: one large start button, big high-contrast labeled controls, a typeface made for low vision, and spoken answers.

## Try it

On Android in Chrome:

1. Open the live link and tap anywhere once.
2. Tap "Choose a photo or screenshot" and pick a phone screenshot. VoiceLens speaks the answer.
3. Tap "Ask a question by voice" and ask about the screen.
4. Optional: add the app to the home screen, take a screenshot, then Share it to VoiceLens.

## How it works

The browser sends the image to a small Vercel serverless function. The function calls a vision AI model (default qwen/qwen3.8-27b through Groq) with clear instructions, and the answer is read aloud by the browser's built-in speech. The API key stays on the server. There is no database and no account.

## Built with AI, openly

An AI assistant (Claude) helped plan the project and drafted the first version of the code. I chose the idea, tested, edited and deployed it. Details are in the submitted PDF.

## Limitations

- Works on screenshots and photos, not the live screen.
- The AI can make mistakes, so important actions should be double-checked.
- Voice questions need Chrome. The free AI plan has daily limits.
   

  " The world went digital, but no one should be left standing outside it.....
Independence isn't about seeing the screen. It's about never having to say, 'Can you help me with my phone?"
