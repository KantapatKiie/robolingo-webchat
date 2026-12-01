"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import type { Conversation } from "@/domain/chat";
import { describeContent } from "@/lib/client/format";

const STORAGE_KEY = "webchat:alerts";
const listeners = new Set<() => void>();
let audio: AudioContext | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const readPreference = () => window.localStorage.getItem(STORAGE_KEY) === "on";

function chime() {
  if (!audio) return;
  const start = audio.currentTime;
  for (const [offset, frequency] of [
    [0, 880],
    [0.12, 1320],
  ]) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.18, start + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.25);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + 0.3);
  }
}

export function useAlertPreference() {
  const enabled = useSyncExternalStore(subscribe, readPreference, () => false);

  const setEnabled = useCallback(async (next: boolean) => {
    if (next) {
      audio ??= new AudioContext();
      await audio.resume();
      if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    }
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    listeners.forEach((listener) => listener());
    if (next) chime();
  }, []);

  return { enabled, setEnabled };
}

export function useNewMessageAlerts(conversations: Conversation[], enabled: boolean, onOpen: (userId: string) => void) {
  const seen = useRef<Map<string, string> | null>(null);

  useEffect(() => {
    const latest = new Map<string, string>();
    for (const item of conversations) {
      if (item.lastMessage?.direction === "inbound") latest.set(item.contact.userId, item.lastMessage.id);
    }
    const previous = seen.current;
    seen.current = latest;
    if (!previous || !enabled) return;

    const fresh = conversations.filter(
      (item) => item.lastMessage?.direction === "inbound" && previous.get(item.contact.userId) !== item.lastMessage.id,
    );
    if (fresh.length === 0) return;

    if (!audio) audio = new AudioContext();
    if (audio.state === "running") chime();

    if (document.visibilityState === "visible" || !("Notification" in window) || Notification.permission !== "granted") {
      return;
    }
    for (const item of fresh.slice(0, 3)) {
      const notification = new Notification(item.contact.displayName, {
        body: item.lastMessage ? describeContent(item.lastMessage.content) : "",
        icon: item.contact.pictureUrl,
        tag: item.contact.userId,
      });
      notification.onclick = () => {
        window.focus();
        onOpen(item.contact.userId);
        notification.close();
      };
    }
  }, [conversations, enabled, onOpen]);
}
