import { test } from "node:test";
import assert from "node:assert/strict";
import { createEvents, EVENT_NAMES } from "../events.js";

test("the allowed event names are exactly the ones in CONTRACTS.md section 4", () => {
  assert.deepEqual(EVENT_NAMES, ["question", "correct", "wrong", "hint", "retry", "levelUp", "levelDown", "mastered", "roundEnd"]);
});

test("on() hears emitted events, and the off switch it returns stops them", () => {
  const events = createEvents();
  const heard = [];
  const off = events.on("levelUp", (payload) => heard.push(payload));
  events.emit("levelUp", { skillId: "fractions.compare", from: 1, to: 2 });
  off();
  events.emit("levelUp", { skillId: "fractions.compare", from: 2, to: 3 });
  assert.deepEqual(heard, [{ skillId: "fractions.compare", from: 1, to: 2 }]);
  off(); // a second call does nothing
});

test("off() also works, and only removes that one listener", () => {
  const events = createEvents();
  const heard = [];
  const a = () => heard.push("a");
  const b = () => heard.push("b");
  events.on("question", a);
  events.on("question", b);
  events.off("question", a);
  events.emit("question", {});
  assert.deepEqual(heard, ["b"]);
});

test("listeners run in the order they were added, and only for their own event", () => {
  const events = createEvents();
  const heard = [];
  events.on("correct", () => heard.push("first"));
  events.on("correct", () => heard.push("second"));
  events.on("wrong", () => heard.push("wrong"));
  events.emit("correct", {});
  assert.deepEqual(heard, ["first", "second"]);
});

test("unknown event names are caught straight away", () => {
  const events = createEvents();
  assert.throws(() => events.on("levelup", () => {}), /"levelup" isn't an engine event.*levelUp/);
  assert.throws(() => events.emit("finished", {}), /"finished" isn't an engine event/);
  assert.throws(() => events.on("question", "not a function"), /needs a function/);
});

test("a crashing listener is reported, and the other listeners still hear the event (D-033)", () => {
  const reported = [];
  const events = createEvents((event, error) => reported.push([event, error.message]));
  const heard = [];
  events.on("hint", () => heard.push("before"));
  events.on("hint", () => { throw new Error("oops"); });
  events.on("hint", () => heard.push("after"));
  assert.doesNotThrow(() => events.emit("hint", {}));
  assert.deepEqual(heard, ["before", "after"]);
  assert.deepEqual(reported, [["hint", "oops"]]);
});

test("a listener can switch itself off while the event is being announced", () => {
  const events = createEvents();
  const heard = [];
  const off = events.on("question", () => { heard.push("once"); off(); });
  events.on("question", () => heard.push("always"));
  events.emit("question", {});
  events.emit("question", {});
  assert.deepEqual(heard, ["once", "always", "always"]);
});
