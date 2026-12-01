import type { ChatMessage, Conversation, OutgoingContent, Thread } from "@/domain/chat";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(input: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  } catch {
    throw new ApiError(0, "network", "ไม่มีการเชื่อมต่ออินเทอร์เน็ต");
  }
  if (response.status === 204) return undefined as T;

  const body = (await response.json().catch(() => null)) as { error?: { code: string; message: string } } | null;
  if (!response.ok) {
    throw new ApiError(response.status, body?.error?.code ?? "unknown", body?.error?.message ?? "เกิดข้อผิดพลาด");
  }
  return body as T;
}

export const endpoints = {
  conversations: "/api/conversations",
  thread: (userId: string) => `/api/conversations/${userId}/messages`,
  read: (userId: string) => `/api/conversations/${userId}/read`,
  content: (messageId: string) => `/api/line/content/${messageId}`,
};

export const api = {
  get: <T>(url: string) => request<T>(url),
  conversations: () => request<Conversation[]>(endpoints.conversations),
  thread: (userId: string) => request<Thread>(endpoints.thread(userId)),
  send: (userId: string, input: { id: string; content: OutgoingContent }) =>
    request<ChatMessage>(endpoints.thread(userId), { method: "POST", body: JSON.stringify(input) }),
  markRead: (userId: string) => request<void>(endpoints.read(userId), { method: "POST" }),
  login: (credentials: { username: string; password: string }) =>
    request<void>("/api/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  register: (credentials: { username: string; password: string }) =>
    request<void>("/api/auth/register", { method: "POST", body: JSON.stringify(credentials) }),
  logout: () => request<void>("/api/auth/logout", { method: "POST" }),
};
