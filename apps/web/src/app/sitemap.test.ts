import { describe, expect, it } from "vitest";
import { retiredRoutes } from "@/lib/retired-routes";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the one listing and leaves out the cart and retired pages", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain("https://www.legacybytp.com");
    expect(urls.join(" ")).not.toMatch(/\/cart|\/products|\/flawless|\/the-drop/);
  });

  it("sends every retired page to the listing", () => {
    expect(retiredRoutes.map((route) => route.source)).toEqual(["/flawless", "/the-drop"]);
    for (const route of retiredRoutes) expect(route.destination).toBe("/");
  });
});
