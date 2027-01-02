import { describe, expect, it } from "vitest";
import { discovery } from "@truepointers/commerce";
import { listing } from "@truepointers/commerce/testing";
import {
  FACEBOOK_PAGE_URL,
  absoluteUrl,
  jsonLd,
  listingGraph,
  organizationGraph,
  pageMetadata,
} from "./seo";

describe("search metadata", () => {
  it("names Legacybytp, the necklace, and the pendant", () => {
    const meta = pageMetadata({
      title: discovery.homeTitle,
      description: discovery.homeDescription,
      path: "/",
    });
    expect(meta.title).toMatch(/Legacybytp/);
    expect(meta.description).toMatch(/Jesus piece/i);
    expect(meta.keywords).toEqual(
      expect.arrayContaining(["jesus pendant", "tennis necklace", "mens jewelry"]),
    );
    expect(meta.alternates.canonical).toBe("/");
    expect(meta.openGraph.images[0]?.url).toBe("/media/jesus-piece-share.jpg");
  });

  it("publishes the house as a jewelry store at the public origin", () => {
    const house = organizationGraph()["@graph"][0] as {
      alternateName: string[];
      sameAs: string[];
      email: string;
    };
    expect(absoluteUrl("/support")).toBe("https://www.legacybytp.com/support");
    expect(house.alternateName).toContain("Legacybytp");
    expect(house.sameAs).toEqual([FACEBOOK_PAGE_URL]);
    expect(house.email).toBe("realpearapp@icloud.com");
  });

  it("tells search engines the Shopify price and that 5 mm is out of stock", () => {
    const graph = listingGraph(listing());
    expect(graph.name).toBe("Iced Jesus Piece");
    const { offers } = graph;
    expect(offers).toHaveLength(9);
    expect(new Set(offers.map((offer) => offer.price))).toEqual(new Set(["225.00"]));
    const soldOut = offers.filter((offer) => offer.availability.endsWith("OutOfStock"));
    expect(soldOut.map((offer) => offer.name)).toEqual([
      "5 mm / 40 inches",
      "5 mm / 44 inches",
      "5 mm / 48 inches",
    ]);
  });

  it("cannot close the script tag it is written into", () => {
    expect(jsonLd({ name: "</script>" })).not.toContain("</script>");
  });
});
