// The fractions skill pack. The teaching method, mistakes and hints come from LESSON.md in this folder
// (approved by the parent as written, D-023). Lesson content is CC BY-SA 4.0 (lessons/LICENSE.md).

import { equivalent } from "./skills/equivalent.js";
import { compareSkill } from "./skills/compare.js";

/** @type {import("../../engine/types.js").SkillPack} */
export default {
  schemaVersion: 1,
  id: "fractions",
  title: "Fractions",
  grade: 5,
  lesson: "LESSON.md",
  skills: [equivalent, compareSkill],
};
