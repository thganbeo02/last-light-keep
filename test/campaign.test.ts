import { describe, expect, it } from "vitest";
import { campaignLevelState, LEVELS } from "../src/content/campaign.ts";
import { MAPS } from "../src/content/maps.ts";

describe("campaign progression", () => {
  const indexOf = (id: string) => LEVELS.findIndex((level) => level.id === id);

  it("uses a single-lane Millbrook tutorial and a separate Fields battle", () => {
    expect(LEVELS[0]).toMatchObject({ id: "1-1", name: "Millbrook Lane", map: "mill" });
    expect(MAPS.find((map) => map.key === "mill")?.paths).toHaveLength(1);
    expect(LEVELS[1]).toMatchObject({ id: "1-2", name: "Millbrook Fields", map: "fields" });
    expect(campaignLevelState(indexOf("1-3"), {})).toBe("locked");
    expect(campaignLevelState(indexOf("1-2"), { mill: 1 })).toBe("open");
    expect(campaignLevelState(indexOf("1-3"), { mill: 1 })).toBe("locked");
    expect(campaignLevelState(indexOf("1-3"), { mill: 1, fields: 1 })).toBe("open");
  });

  it("uses the previous playable battle as the gate and honors saved wins by map key", () => {
    expect(campaignLevelState(indexOf("3-1"), {})).toBe("locked");
    expect(campaignLevelState(indexOf("3-1"), { pass: 1 })).toBe("open");
    expect(campaignLevelState(indexOf("4-1"), { frost: 1 })).toBe("open");
    expect(campaignLevelState(indexOf("1-4"), { thorn: 2 })).toBe("done");
    expect(campaignLevelState(indexOf("4-3"), {}, true)).toBe("soon");
  });
});
