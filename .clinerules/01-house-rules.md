# Arcade rules for Cline

## Who we are
- Explain plans and changes in simple words a 10-year-old can follow.
- Before changing anything, give a short plan (3–5 steps) and wait for approval.

## How games are built
- Each game lives in its own folder: games/<game-name>/index.html
- Each game is ONE self-contained index.html file (HTML, CSS and JavaScript inside).
- No external libraries, fonts, images or links unless we ask. Draw graphics with CSS, canvas or emoji.
- Design for Chromebook and laptop first (keyboard and mouse are fine).
- Where practical, also make games playable by touch on a tablet or phone (on-screen buttons instead of keys only). If a game idea really needs a keyboard, tell us and show a friendly "best on a computer" message on phones.
- Use big buttons and readable text.
- Add short, friendly code comments explaining what each part does.

## Saving data
- Save each player's progress (levels, badges, settings) on their own device with localStorage.
- Shared leaderboards: only send a nickname and score to OUR approved leaderboard (a Google Sheet via Apps Script). Never send anything else.
- Nicknames only: max 12 characters, letters and numbers, with a basic filter for rude words. Remind players not to use their real name.
- Check scores are in a sensible range before sending them.
- No free-text messages, chat or comments between players.

## Working style
- Make small, focused changes. Only edit the parts that need changing; never rewrite a whole file unless asked.
- Only touch the game we are working on. Never change other games' folders.
- Ask before deleting any file or large section of code.
- After a change, tell us exactly what to test.
- If a bug isn't fixed after two tries, say so and suggest a different approach.

## Safety (this repository is PUBLIC)
- Never put API keys, passwords or secrets in any file.
- Never include real names, schools, locations, photos or other personal information.
- No ads, tracking or chat. The only data that leaves the device is a nickname and score sent to our approved leaderboard.
- Keep all content kind, age-appropriate and encouraging.

## End of session
- When asked to "commit and push", write a short, clear commit message describing what we built.