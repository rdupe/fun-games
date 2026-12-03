// Runs the shared contract exam against the real engine, with the fractions pack.
import { runEngineContract } from "./contract/engine-contract.js";
import { createEngine } from "../index.js";
import fractions from "../../lessons/fractions/pack.js";
import { solveFractions } from "./helpers/fractions-solver.js";

runEngineContract("engine", (options) => ({
  engine: createEngine({ packs: [fractions], ...options }),
  skillId: "fractions.equivalent",
  solve: solveFractions,
}));
