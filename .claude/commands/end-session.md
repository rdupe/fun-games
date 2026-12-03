---
description: Finish a build session. Test, log, commit, open a pull request.
---

Wrap up this build session.

1. Run `npm test`. If anything fails, stop and tell me. Don't commit failing tests.
2. Add a new entry to `docs/SESSION-LOG.md` using the template at the top of that file. Include:
   - what got done
   - the number of tests passing
   - decisions made
   - open questions
   - anything under "For the game lane"
   - exactly what the next session should start with
3. Tick off finished items in `docs/ROADMAP.md`.
4. Add any new decisions to `docs/DECISIONS.md`, using the next D-number.
5. If we answered a game-lane request, update its status in `docs/REQUESTS.md`.
6. Show me `git status` and `git diff --stat`, give a plain-English summary of the whole session (5 bullets at most), and propose commit messages.
7. After my OK: commit, push the `session-NN` branch and open a pull request titled `Session NN: <short goal>`.
8. Tell me what to check on GitHub before I merge: the Actions run is green and the files changed look right.
