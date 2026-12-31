// Smoke tests for the shared game engine, against the rules in HOWTOPLAY.md.
// Each rule has a play that must be accepted and one that must be refused.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as eng from "../shared/game-engine/index.ts";

let n = 0;
const card = (rank: string, suit = "♠") =>
  ({ id: `t${n++}`, rank, suit: rank === "Joker" ? "" : suit, isWild: rank === "2" || rank === "Joker" });

test("the deck is three decks plus six jokers, all ids unique", () => {
  const deck = eng.createDeck();
  assert.equal(deck.length, 3 * 52 + 6);
  assert.equal(new Set(deck.map((c: any) => c.id)).size, deck.length);
  assert.equal(deck.filter((c: any) => c.rank === "Joker").length, 6);
});

test("sets: three of a rank, wilds allowed", () => {
  assert.equal(eng.validateSet([card("K"), card("K", "♦"), card("K", "♣")]).valid, true);
  assert.equal(eng.validateSet([card("K"), card("K", "♦"), card("2")]).valid, true);
});

test("sets: refused when ranks differ, too short, or all wild", () => {
  assert.equal(eng.validateSet([card("K"), card("Q"), card("K", "♦")]).valid, false);
  assert.equal(eng.validateSet([card("K"), card("K", "♦")]).valid, false);
  assert.equal(eng.validateSet([card("2"), card("2", "♥"), card("Joker")]).valid, false);
});

test("runs: four in a row of one suit, wilds fill gaps", () => {
  assert.equal(eng.validateRun(["5", "6", "7", "8"].map(r => card(r, "♥"))).valid, true);
  assert.equal(eng.validateRun([card("5", "♥"), card("Joker"), card("7", "♥"), card("8", "♥")]).valid, true);
});

test("runs: refused when suits mix, too short, or not in sequence", () => {
  assert.equal(eng.validateRun([card("5", "♥"), card("6", "♠"), card("7", "♥"), card("8", "♥")]).valid, false);
  assert.equal(eng.validateRun(["5", "6", "7"].map(r => card(r, "♥"))).valid, false);
  assert.equal(eng.validateRun(["5", "6", "9", "10"].map(r => card(r, "♥"))).valid, false);
});

test("points left in hand match HOWTOPLAY.md", () => {
  const points = (r: string) => eng.getCardPoints(card(r));
  assert.deepEqual(["Joker", "2", "A", "10", "J", "Q", "K", "3", "9"].map(points), [50, 20, 15, 10, 10, 10, 10, 5, 5]);
});
