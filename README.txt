JARVIS ANDROID STARTER

This is a lightweight browser-based starter for an Android tablet with 3 GB RAM.
It does not require rooting, ADB, or changing IT Admin settings.

WHAT WORKS
- Futuristic responsive dashboard
- Text chat
- Browser speech recognition where supported
- Spoken replies using browser text-to-speech
- Time/date commands
- Open YouTube
- Google search
- PWA manifest and basic offline caching after first hosted visit

IMPORTANT LIMITATIONS
- This first version is a command-based starter, not a full generative AI.
- Speech recognition may require internet and may send audio to the browser/device speech service.
- Speech recognition support varies by Android/Chrome version.
- A full AI brain needs an online AI service or a separately hosted model. Do not put a private API key in app.js.
- Do not bypass IT Admin restrictions. If the tablet blocks hosting, app installation, or microphone permission, ask the administrator.

HOW TO TRY IT ON YOUR TABLET
1. Extract the ZIP on a computer or use a file manager that can extract ZIP files.
2. For a quick local test, open index.html in Chrome. Some browser features require a secure HTTPS website.
3. For installable PWA behavior, host this folder on an HTTPS static host such as GitHub Pages (public repository), then open its URL in Chrome.
4. In Chrome, allow microphone access if prompted.
5. Use Chrome menu > Add to Home screen (or Install app, if shown).

TEST COMMANDS
- What time is it?
- What is today's date?
- Open YouTube
- Search for space news
- Tell me what you can do

VOICE
The initial voice recognizer is set to English (India). To switch the recognizer to Hindi, change:
  recognition.lang = "en-IN";
to:
  recognition.lang = "hi-IN";
in app.js.
