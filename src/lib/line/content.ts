import type { webhook } from "@line/bot-sdk";
import type { MediaSource, MessageContent } from "@/domain/chat";

function mediaSource(provider: webhook.ContentProvider): MediaSource {
  if (provider.type === "external" && provider.originalContentUrl) {
    return { provider: "external", url: provider.originalContentUrl, previewUrl: provider.previewImageUrl };
  }
  return { provider: "line" };
}

const ANIMATED_STICKERS = new Set(["ANIMATION", "ANIMATION_SOUND", "POPUP", "POPUP_SOUND"]);

export function toMessageContent(message: webhook.MessageContent): MessageContent {
  switch (message.type) {
    case "text":
      return { type: "text", text: message.text };
    case "sticker":
      return {
        type: "sticker",
        packageId: message.packageId,
        stickerId: message.stickerId,
        animated: ANIMATED_STICKERS.has(message.stickerResourceType),
        keywords: message.keywords?.slice(0, 5),
      };
    case "image":
      return { type: "image", source: mediaSource(message.contentProvider) };
    case "video":
      return { type: "video", source: mediaSource(message.contentProvider), durationMs: message.duration };
    case "audio":
      return { type: "audio", source: mediaSource(message.contentProvider), durationMs: message.duration };
    case "file":
      return { type: "file", fileName: message.fileName, fileSize: message.fileSize };
    case "location":
      return {
        type: "location",
        title: message.title,
        address: message.address,
        latitude: message.latitude,
        longitude: message.longitude,
      };
    default:
      return { type: "unsupported", original: (message as { type: string }).type };
  }
}

export function markAsReadTokenOf(message: webhook.MessageContent) {
  return "markAsReadToken" in message ? message.markAsReadToken : undefined;
}
