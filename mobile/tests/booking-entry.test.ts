/// <reference types="node" />
/**
 * Starting a booking from a button (src/features/booking/entry.ts): each tap is
 * a new request, even for the same service; a request always starts a new form;
 * and the tab bar (no params) or a request already handled changes nothing.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newBookingParams, readBookingEntry } from "../src/features/booking/entry";

describe("starting a new booking", () => {
  it("asks for a new form, with no service, from the main button", () => {
    const params = newBookingParams(undefined, 1000);
    assert.deepEqual(params, { start: "1000" });
    assert.deepEqual(readBookingEntry(params), { serviceId: undefined });
  });

  it("asks for a new form with the tapped service picked", () => {
    const params = newBookingParams("haircut", 1000);
    assert.deepEqual(params, { start: "1000", serviceId: "haircut" });
    assert.deepEqual(readBookingEntry(params), { serviceId: "haircut" });
  });

  it("makes the same service, tapped twice, two different requests", () => {
    assert.notDeepEqual(newBookingParams("haircut", 1000), newBookingParams("haircut", 2000));
  });

  it("makes the main button, tapped twice, two different requests", () => {
    assert.notDeepEqual(newBookingParams(undefined, 1000), newBookingParams(undefined, 2000));
  });
});

describe("the booking screen's params", () => {
  it("changes nothing when the tab is opened from the tab bar", () => {
    assert.equal(readBookingEntry({}), null);
  });

  it("changes nothing once a request was handled and its params cleared", () => {
    assert.equal(readBookingEntry({ start: undefined, serviceId: undefined }), null);
  });

  it("ignores empty values", () => {
    assert.equal(readBookingEntry({ start: "", serviceId: "  " }), null);
    assert.deepEqual(readBookingEntry({ start: "1000", serviceId: "" }), { serviceId: undefined });
  });

  it("still honours a service link without a start token", () => {
    assert.deepEqual(readBookingEntry({ serviceId: "beard" }), { serviceId: "beard" });
  });
});
