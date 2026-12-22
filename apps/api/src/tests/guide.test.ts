import assert from "node:assert/strict";
import { test } from "node:test";
import { ask, factSheet, isGrounded, type AskInput } from "../modules/astrology/ask.js";
import { RASHI_KEYS } from "../modules/astrology/names.js";
import type { LlmProvider } from "../providers/llm/index.js";

/** Tomorrow in India, so the day's windows and slots are always still to come whenever the tests run. */
const tomorrow = new Date(Date.now() + 330 * 60_000 + 86_400_000).toISOString().slice(0, 10);

const input: AskInput = {
  question: "When should I sign the agreement?", locale: "en", day: tomorrow,
  city: { name: "Bhubaneswar", lat: 20.2961, lng: 85.8245 }, rashi: "vrishabha",
};
const facts = factSheet(input);
/** A time that is certainly in the facts: the day's sunrise. */
const sunrise = /Sunrise (\d{1,2}:\d{2} [AP]M)/.exec(facts)![1]!;

/** A stand-in for the language model: says whether the question is in scope, then gives a fixed answer. */
const model = (inScope: boolean, answer: string): LlmProvider => ({
  name: "stand-in",
  complete: async ({ json }) => (json ? JSON.stringify({ in_scope: inScope, english: input.question }) : answer),
});

test("the facts carry the day's calculated times and the person's rashi", () => {
  assert.match(facts, /Rahu Kaal: \d{1,2}:\d{2} [AP]M to \d{1,2}:\d{2} [AP]M/);
  assert.match(facts, /FAVOURABLE SLOTS STILL TO COME/);
  assert.match(facts, /TODAY'S OBSERVANCE/);
  assert.match(facts, /vrishabha/);
});

test("an answer may only use clock times that are in the facts", () => {
  assert.equal(isGrounded(`Sunrise is at ${sunrise}.`, facts), true);
  assert.equal(isGrounded("The best time is 4:44 PM.", facts), false, "an invented time is rejected");
  assert.equal(isGrounded("सबसे अच्छा समय ४:४४ है।", facts), false, "an invented time in Devanagari digits is rejected");
  assert.equal(isGrounded("ସବୁଠୁ ଭଲ ସମୟ ୪:୪୪।", facts), false, "an invented time in Odia digits is rejected");
});

test("an answer may not name a rashi that is not in the facts, nor quote a price", () => {
  assert.equal(isGrounded("Your Moon is in vrishabha.", facts), true);
  // A rashi the facts do not mention (they name the person's rashi and wherever the Moon is that day).
  const absent = RASHI_KEYS.find((rashi) => !facts.includes(rashi))!;
  assert.equal(isGrounded(`Your Moon is in ${absent}.`, facts), false);
  assert.equal(isGrounded("The puja costs ₹501.", facts), false);
  assert.equal(isGrounded("It costs Rs. 501.", facts), false);
  assert.equal(isGrounded("Pay 501 rupees.", facts), false);
});

test("a question outside astrology is turned away before any answer is written", async () => {
  const reply = await ask({ ...input, question: "Write me a poem about cricket" }, model(false, "A poem."));
  assert.deepEqual(reply, { ok: false, reason: "out_of_scope" });
});

test("an answer with an invented time or a price never reaches the devotee", async () => {
  assert.deepEqual(await ask(input, model(true, "Sign it at 4:44 PM.")), { ok: false, reason: "ungrounded" });
  assert.deepEqual(await ask(input, model(true, "The fee is ₹2,100.")), { ok: false, reason: "ungrounded" });
  assert.deepEqual(await ask(input, model(true, "")), { ok: false, reason: "ungrounded" });
});

test("an answer in the wrong script is rejected, and a sound answer is passed on", async () => {
  assert.deepEqual(await ask(input, model(true, "आज का दिन अच्छा है।")), { ok: false, reason: "ungrounded" });
  const good = await ask(input, model(true, `A good time is after sunrise at ${sunrise}.`));
  assert.deepEqual(good, { ok: true, answer: `A good time is after sunrise at ${sunrise}.`, locale: "en" });
});

test("a question in Hindi or Odia is answered in English while the model is trusted with English only", async () => {
  const reply = await ask({ ...input, locale: "or", question: "ଆଜି କେଉଁ ସମୟ ଭଲ?" }, model(true, "The morning is favourable."));
  assert.equal(reply.ok && reply.locale, "en");
});

test("times that have already passed are left out of the facts, so they cannot be recommended", () => {
  // A day long gone: every window and slot is over.
  const past = factSheet({ ...input, day: "2020-01-07" });
  assert.match(past, /No named windows remain today/);
  assert.match(past, /No favourable slots remain today/);
  assert.doesNotMatch(past, /Rahu Kaal:/);
  assert.equal(isGrounded("A good time is 10:23 AM.", past), false, "a slot that is over is rejected if the model names it anyway");
});
