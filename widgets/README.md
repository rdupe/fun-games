# widgets/

One file per question type (`multiple-choice`, `number-entry`, `fraction-bar`, later `number-line` and `bar-model`). A widget draws a question inside the slot a game gives it and reports the player's answer. It knows nothing about the engine. See "Question widget" in `docs/CONTRACTS.md`.

Each widget's logic (shading parts, tidying typed answers, keyboard movement, worked steps) lives in `widgets/lib/` as plain functions with Node tests in `widgets/tests/`. The widget files only draw and pass taps and keys to that logic. Widgets never import from `engine/`.

**Lane:** parent (engine lane).
