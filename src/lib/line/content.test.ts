import { describe, expect, it } from "vitest";
import { toMessageContent } from "./content";

describe("toMessageContent", () => {
  it("keeps sticker ids and flags animated stickers", () => {
    expect(
      toMessageContent({
        type: "sticker",
        id: "1",
        packageId: "446",
        stickerId: "1988",
        stickerResourceType: "ANIMATION",
        keywords: ["happy", "smile", "yay", "joy", "fun", "extra"],
        quoteToken: "q",
      }),
    ).toEqual({ type: "sticker", packageId: "446", stickerId: "1988", animated: true, keywords: ["happy", "smile", "yay", "joy", "fun"] });
  });

  it("serves LINE-hosted media through the proxy and external media directly", () => {
    expect(toMessageContent({ type: "image", id: "2", contentProvider: { type: "line" }, quoteToken: "q" })).toEqual({
      type: "image",
      source: { provider: "line" },
    });
    expect(
      toMessageContent({
        type: "image",
        id: "3",
        contentProvider: { type: "external", originalContentUrl: "https://cdn.example/a.jpg", previewImageUrl: "https://cdn.example/a_s.jpg" },
        quoteToken: "q",
      }),
    ).toEqual({
      type: "image",
      source: { provider: "external", url: "https://cdn.example/a.jpg", previewUrl: "https://cdn.example/a_s.jpg" },
    });
  });

  it("keeps location details", () => {
    expect(
      toMessageContent({ type: "location", id: "4", title: "Robolingo", address: "Bangkok", latitude: 13.7, longitude: 100.5 }),
    ).toEqual({ type: "location", title: "Robolingo", address: "Bangkok", latitude: 13.7, longitude: 100.5 });
  });

  it("falls back for message types the webchat does not render", () => {
    expect(toMessageContent({ type: "poll", id: "5" } as never)).toEqual({ type: "unsupported", original: "poll" });
  });
});
