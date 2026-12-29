/// <reference types="node" />
/**
 * Which punches the card celebrates (src/features/punch-card/model.ts, used by
 * useFreshPunches): one celebration per batch of new punches, none for a
 * refetch with nothing new, none left over after the customer leaves, and a
 * quiet card after a punch is taken back or the card is redeemed.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { endFreshPunches, NO_FRESH_PUNCHES, seeFreshPunches, type FreshPunches } from "../src/features/punch-card/model";

/**
 * The hook in short: `seen` is the count last seen while the card was in view.
 * Counts that arrive while it is hidden are not seen; looking again sees the latest.
 */
function card(stored: number | null) {
  let state: FreshPunches = NO_FRESH_PUNCHES;
  let seen = stored;
  return {
    see(punches: number) {
      state = seeFreshPunches(state, seen, punches);
      seen = punches;
      return state;
    },
    leave() {
      state = endFreshPunches(state);
      return state;
    },
  };
}

describe("new punches on the card", () => {
  it("celebrates nothing on the very first visit", () => {
    assert.deepEqual(card(null).see(3), { ready: true, freshFrom: null, ceremony: 0 });
  });

  it("celebrates nothing when nothing changed since the last visit", () => {
    assert.deepEqual(card(3).see(3), { ready: true, freshFrom: null, ceremony: 0 });
  });

  it("celebrates one new punch from its own slot", () => {
    assert.deepEqual(card(3).see(4), { ready: true, freshFrom: 3, ceremony: 1 });
  });

  it("celebrates several new punches together, once", () => {
    assert.deepEqual(card(3).see(6), { ready: true, freshFrom: 3, ceremony: 1 });
  });

  it("celebrates the tenth punch (the full card) like any other", () => {
    assert.deepEqual(card(9).see(10), { ready: true, freshFrom: 9, ceremony: 1 });
  });

  it("keeps the same celebration, unchanged, when a refetch brings nothing new", () => {
    const shop = card(3);
    const first = shop.see(4);
    assert.equal(shop.see(4), first);
  });

  it("starts a second celebration for a punch made while the card is in view", () => {
    const shop = card(3);
    shop.see(4);
    assert.deepEqual(shop.see(5), { ready: true, freshFrom: 4, ceremony: 2 });
  });

  it("ends quietly when a punch is taken back", () => {
    const shop = card(3);
    shop.see(5);
    assert.deepEqual(shop.see(4), { ready: true, freshFrom: null, ceremony: 1 });
  });

  it("ends quietly after a redemption resets the card", () => {
    const shop = card(9);
    shop.see(10);
    assert.deepEqual(shop.see(0), { ready: true, freshFrom: null, ceremony: 1 });
  });

  it("celebrates again after a redemption, from the first slot", () => {
    const shop = card(10);
    shop.see(0);
    assert.deepEqual(shop.see(1), { ready: true, freshFrom: 0, ceremony: 1 });
  });
});

describe("the customer is away from the card", () => {
  it("does not play a celebration again after leaving and coming back", () => {
    const shop = card(3);
    shop.see(4);
    shop.leave();
    assert.deepEqual(shop.see(4), { ready: true, freshFrom: null, ceremony: 1 });
  });

  it("ends the celebration on leaving, keeping the count of celebrations", () => {
    const shop = card(3);
    shop.see(4);
    assert.deepEqual(shop.leave(), { ready: true, freshFrom: null, ceremony: 1 });
  });

  it("changes nothing on leaving when nothing was being celebrated", () => {
    const shop = card(3);
    const quiet = shop.see(3);
    assert.equal(shop.leave(), quiet);
  });

  it("celebrates punches that arrived while away once, on coming back", () => {
    // Seen 3; the card refetched 4, then 5, behind another tab (not seen); back in view at 5.
    const shop = card(3);
    shop.see(3);
    shop.leave();
    const back = shop.see(5);
    assert.deepEqual(back, { ready: true, freshFrom: 3, ceremony: 1 });
    assert.equal(shop.see(5), back);
  });

  it("stays quiet when a punch made and taken back while away leaves the count as it was", () => {
    const shop = card(3);
    shop.see(3);
    shop.leave();
    assert.deepEqual(shop.see(3), { ready: true, freshFrom: null, ceremony: 0 });
  });
});
