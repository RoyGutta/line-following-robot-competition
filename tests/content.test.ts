import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import * as event from "../content/event.ts";
import { closesAfter } from "../lib/deadline.ts";
import { interestState } from "../lib/interest.ts";

const root = join(import.meta.dirname, "..");
const all = JSON.stringify(event);

test("a last day becomes midnight in New York, in winter, summer and on the days the clocks change", () => {
  const at = (day: string) => closesAfter(day).closes;
  assert.equal(at("2027-01-01"), "2027-01-02T05:00:00.000Z");
  assert.equal(at("2027-07-04"), "2027-07-05T04:00:00.000Z");
  assert.equal(at("2027-03-13"), "2027-03-14T05:00:00.000Z");
  assert.equal(at("2027-03-14"), "2027-03-15T04:00:00.000Z");
  assert.equal(at("2027-11-07"), "2027-11-08T05:00:00.000Z");
  assert.equal(at("2026-12-31"), "2027-01-01T05:00:00.000Z");
  assert.equal(closesAfter("2027-01-15").closesText, "January 15, 2027 at 11:59 PM");
  for (const wrong of ["2027-02-30", "2027-1-5", "January 8", ""]) assert.throws(() => closesAfter(wrong), /not a real day/);
});

test("the page uses that day, and the form closes when it ends", () => {
  assert.deepEqual({ closes: event.INTEREST_FORM.closes, closesText: event.INTEREST_FORM.closesText }, closesAfter(event.INTEREST_LAST_DAY));
  const form = { url: "https://example.com/form", ...closesAfter("2027-01-01") };
  assert.equal(interestState(Date.parse("2027-01-01T23:59:59-05:00"), form), "open");
  assert.equal(interestState(Date.parse("2027-01-02T00:00:00-05:00"), form), "closed");
  assert.equal(interestState(Date.parse("2026-12-29T12:00:00-05:00"), { ...form, url: null }), "no-link");
  assert.equal(interestState(Date.parse("2027-01-02T00:00:00-05:00"), { ...form, url: null }), "closed");
});

test("the confirmed facts are the ones the organizers gave", () => {
  assert.equal(event.PRICE_PER_PERSON, 15);
  assert.equal(event.MAX_TEAM, 3);
  assert.equal(event.INTEREST_LAST_DAY, "2027-01-15");
  assert.equal(event.TENTATIVE_DATES, "February 21 to March 7, 2027");
  assert.match(all, /fully assembled/);
  assert.match(all, /doesn't guarantee a spot/);
  for (const rule of [/grades 7 to 8/, /grades 9 to 12/, /Lithium-ion batteries aren't allowed/, /Up to 10 infrared sensors/, /Any shape, with a size limit/, /confirming the exact size limit/, /each person, subject to change/, /2 inches thick/, /7 meters long, 2 meters wide/, /up to 5 minutes/, /up to 3 runs/, /8 fastest times/, /double elimination/, /5 seconds in Middle School and 10 seconds in High School/, /top two teams in each level/])
    assert.match(all, rule);
  assert.deepEqual(event.DESIGN_SCORE.map((c) => [c.rows.length, c.rows.at(-1)![1]]), [[10, 10], [10, 10], [4, 10]]);
});

test("nothing unconfirmed is stated: no number of spots, room, or college level", () => {
  assert.doesNotMatch(all, /\b(20|40) (teams|spots)|gymnasium|cafeteria|\broom \d|polymer/i);
  assert.deepEqual(all.match(/[^".]*college[^".]*/gi), ["Whether college students can enter", " High School is grades 9 to 12, plus college if applicable"]); // the rules' own words, and still an open question
  for (const open of ["Robot size limit", "Whether college students can enter", "How the design score counts", "What happens after leaving the line or the field", "Number of spots", "Room and entrance", "How to pay"])
    assert.ok(event.AWAITING.some((a) => a.label === open), open);
  assert.match(event.QUESTIONS.find((x) => x.question === "How big can my robot be?")!.answer!, /confirming the exact size limit/);
  assert.doesNotMatch(all, /\b25\b|cm³|cubic/); // no size until the written rules and the organizers agree
  assert.match(event.QUESTIONS.find((x) => x.question === "Where is it held?")!.answer!, /^At Chantilly High School\./);
});

test("a form link, once added, is a plain https address without personal details", () => {
  const { url } = event.INTEREST_FORM;
  if (url) { assert.match(url, /^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//); assert.doesNotMatch(url, /@|\/edit|entry\./); }
});

test("this version has no server code, no database and no form", () => {
  assert.ok(!existsSync(join(root, "app/api")));
  assert.ok(!Object.keys(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies).some((d) => /sql|database|mail|analytics/.test(d)));
  const code = ["app", "components"].flatMap((d) => readdirSync(join(root, d), { recursive: true }).map((f) => join(root, d, String(f)))).filter((f) => f.endsWith(".tsx")).map((f) => readFileSync(f, "utf8")).join("\n");
  assert.doesNotMatch(code, /<form|fetch\(|localStorage|sessionStorage|document\.cookie|sendBeacon/);
});
