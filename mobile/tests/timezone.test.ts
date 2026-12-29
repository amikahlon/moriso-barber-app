/// <reference types="node" />
/**
 * The shop-zone clock (src/utils/timezone.ts): conversions that match the
 * server, and the guard that refuses an Intl engine it cannot trust (a 12-hour
 * clock, a zone silently ignored), checked once when the formatter is made.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createZonedFormatter, DEFAULT_TIME_ZONE, resolveTimeZone, zonedTimeToInstant } from "../src/utils/timezone";

// The phone's own zone (America/New_York): nothing below may depend on it. Set before any
// date is built; the module above creates no dates when it loads.
process.env.TZ = "America/New_York";

const RealDateTimeFormat = Intl.DateTimeFormat;
const iso = (ms: number) => new Date(ms).toISOString();

/** A DateTimeFormat that changes the options it is given, like a faulty engine would. */
function faulty(change: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormatOptions, resolvedZone?: string) {
  return function FaultyDateTimeFormat(locales?: string | string[], options: Intl.DateTimeFormatOptions = {}) {
    const real = new RealDateTimeFormat(locales, change({ ...options }));
    if (!resolvedZone) return real;
    return Object.assign(Object.create(real), {
      formatToParts: real.formatToParts.bind(real),
      resolvedOptions: () => ({ ...real.resolvedOptions(), timeZone: options.timeZone ?? resolvedZone }),
    });
  } as unknown as typeof Intl.DateTimeFormat;
}

describe("zonedTimeToInstant", () => {
  it("summer time in Jerusalem is UTC+3 (the server's own example)", () => {
    assert.equal(iso(zonedTimeToInstant(2026, 5, 1, 10 * 60, "Asia/Jerusalem")), "2026-05-01T07:00:00.000Z");
  });

  it("winter time in Jerusalem is UTC+2", () => {
    assert.equal(iso(zonedTimeToInstant(2026, 12, 28, 10 * 60, "Asia/Jerusalem")), "2026-12-28T08:00:00.000Z");
  });

  it("follows the daylight saving switch days", () => {
    assert.equal(iso(zonedTimeToInstant(2026, 3, 26, 9 * 60, "Asia/Jerusalem")), "2026-03-26T07:00:00.000Z");
    assert.equal(iso(zonedTimeToInstant(2026, 3, 27, 9 * 60, "Asia/Jerusalem")), "2026-03-27T06:00:00.000Z");
    assert.equal(iso(zonedTimeToInstant(2026, 10, 25, 9 * 60, "Asia/Jerusalem")), "2026-10-25T07:00:00.000Z");
  });

  it("reads afternoon and late-evening times right (where a 12-hour clock would be 12 off)", () => {
    assert.equal(iso(zonedTimeToInstant(2026, 12, 28, 17 * 60 + 30, "Asia/Jerusalem")), "2026-12-28T15:30:00.000Z");
    assert.equal(iso(zonedTimeToInstant(2026, 12, 28, 23 * 60 + 45, "Asia/Jerusalem")), "2026-12-28T21:45:00.000Z");
    assert.equal(iso(zonedTimeToInstant(2026, 12, 28, 0, "Asia/Jerusalem")), "2026-12-27T22:00:00.000Z");
  });

  it("does not use the phone's own zone", () => {
    assert.notEqual(zonedTimeToInstant(2026, 12, 28, 10 * 60, "Asia/Jerusalem"), new Date(2026, 11, 28, 10, 0).getTime());
  });
});

describe("createZonedFormatter: trusted engines", () => {
  it("accepts a working engine", () => {
    assert.notEqual(createZonedFormatter("Asia/Jerusalem"), null);
  });

  it("accepts an alias of the asked zone", () => {
    assert.notEqual(createZonedFormatter("Asia/Tel_Aviv"), null);
  });

  it("accepts the phone's own zone when that is the one asked", () => {
    assert.notEqual(createZonedFormatter("America/New_York"), null);
  });

  it("accepts midnight written as 24", () => {
    const midnightAs24 = function (locales?: string | string[], options?: Intl.DateTimeFormatOptions) {
      const real = new RealDateTimeFormat(locales, options);
      return Object.assign(Object.create(real), {
        resolvedOptions: real.resolvedOptions.bind(real),
        formatToParts: (date: Date) =>
          real.formatToParts(date).map((part) => (part.type === "hour" && part.value === "00" ? { ...part, value: "24" } : part)),
      });
    } as unknown as typeof Intl.DateTimeFormat;
    assert.notEqual(createZonedFormatter("Asia/Jerusalem", midnightAs24), null);
  });
});

describe("createZonedFormatter: engines it refuses", () => {
  it("a 12-hour clock (hourCycle ignored)", () => {
    const twelveHour = faulty((options) => ({ ...options, hourCycle: "h12" }));
    assert.equal(createZonedFormatter("Asia/Jerusalem", twelveHour), null);
  });

  it("a zone silently replaced by the phone's own", () => {
    const ignoresZone = faulty(({ timeZone: _ignored, ...rest }) => rest);
    assert.equal(createZonedFormatter("Asia/Jerusalem", ignoresZone), null);
  });

  it("a 12-hour clock for the shop's zone only (UTC still reads 24-hour)", () => {
    const twelveHourOutsideUtc = faulty((options) => (options.timeZone === "UTC" ? options : { ...options, hourCycle: "h12" }));
    assert.equal(createZonedFormatter("Asia/Jerusalem", twelveHourOutsideUtc), null);
  });

  it("a zone it does not know, replaced by the phone's own (UTC still works)", () => {
    const onlyUtc = faulty(({ timeZone, ...rest }) => (timeZone === "UTC" ? { ...rest, timeZone } : rest));
    assert.equal(createZonedFormatter("Asia/Jerusalem", onlyUtc), null);
  });

  it("a zone ignored while the engine still reports the name asked", () => {
    const pretends = faulty(({ timeZone: _ignored, ...rest }) => rest, "America/New_York");
    assert.equal(createZonedFormatter("Asia/Jerusalem", pretends), null);
  });

  it("no formatToParts", () => {
    const noParts = function () {
      return { format: () => "", resolvedOptions: () => ({ timeZone: "UTC" }) };
    } as unknown as typeof Intl.DateTimeFormat;
    assert.equal(createZonedFormatter("Asia/Jerusalem", noParts), null);
  });

  it("parts that do not read as numbers", () => {
    const words = function (locales?: string | string[], options?: Intl.DateTimeFormatOptions) {
      const real = new RealDateTimeFormat(locales, options);
      return Object.assign(Object.create(real), {
        resolvedOptions: real.resolvedOptions.bind(real),
        formatToParts: (date: Date) => real.formatToParts(date).map((part) => (part.type === "month" ? { ...part, value: "Jan" } : part)),
      });
    } as unknown as typeof Intl.DateTimeFormat;
    assert.equal(createZonedFormatter("Asia/Jerusalem", words), null);
  });

  it("an unknown zone (the engine throws)", () => {
    assert.equal(createZonedFormatter("Not/AZone"), null);
  });
});

describe("falling back", () => {
  it("resolveTimeZone keeps a usable zone, else the server's default", () => {
    assert.equal(resolveTimeZone("Europe/London"), "Europe/London");
    assert.equal(resolveTimeZone(undefined), DEFAULT_TIME_ZONE);
    assert.equal(resolveTimeZone(""), DEFAULT_TIME_ZONE);
    assert.equal(resolveTimeZone("Not/AZone"), DEFAULT_TIME_ZONE);
  });

  it("an untrusted engine uses the phone's own zone, never a 12-hour-off time", () => {
    // Europe/Rome is first used here, so its formatter is made (and cached) with the faulty engine.
    Intl.DateTimeFormat = faulty((options) => ({ ...options, hourCycle: "h12" }));
    try {
      assert.equal(zonedTimeToInstant(2026, 12, 28, 17 * 60, "Europe/Rome"), new Date(2026, 11, 28, 17, 0).getTime());
    } finally {
      Intl.DateTimeFormat = RealDateTimeFormat;
    }
  });
});
