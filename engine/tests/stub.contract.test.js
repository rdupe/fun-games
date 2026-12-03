// Runs the shared contract exam against the stand-in engine.
import { runEngineContract } from "./contract/engine-contract.js";
import { createEngine, PRACTICE_SKILL_ID } from "../stub.js";
import { solvePractice } from "./helpers/practice-solver.js";

runEngineContract("stub", (options) => ({
  engine: createEngine(options),
  skillId: PRACTICE_SKILL_ID,
  solve: solvePractice,
}));
