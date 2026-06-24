import type { DocumentLists, DocumentRecord, User } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

type RequestOptions = {
  body?: BodyInit | null;
  headers?: Record<string, string>;
  method?: string;
  userId?: string;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method: options.method ?? "GET",
    body: options.body,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(options.userId ? { "x-user-id": options.userId } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(payload?.error ?? "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  getUsers: () => request<User[]>("/users"),
  getDocuments: (userId: string) => request<DocumentLists>("/documents", { userId }),
  getDocument: (userId: string, documentId: string) =>
    request<DocumentRecord>(`/documents/${documentId}`, { userId }),
  createDocument: (userId: string) =>
    request<DocumentRecord>("/documents", {
      method: "POST",
      userId,
      body: JSON.stringify({}),
    }),
  updateDocument: (
    userId: string,
    documentId: string,
    payload: Partial<Pick<DocumentRecord, "title" | "content">>,
  ) =>
    request<DocumentRecord>(`/documents/${documentId}`, {
      method: "PUT",
      userId,
      body: JSON.stringify(payload),
    }),
  deleteDocument: (userId: string, documentId: string) =>
    request<void>(`/documents/${documentId}`, {
      method: "DELETE",
      userId,
    }),
  shareDocument: (userId: string, documentId: string, sharedWithUserId: string) =>
    request<DocumentRecord>(`/documents/${documentId}/share`, {
      method: "POST",
      userId,
      body: JSON.stringify({ sharedWithUserId }),
    }),
  uploadDocument: (userId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    return request<DocumentRecord>("/upload", {
      method: "POST",
      userId,
      body: formData,
    });
  },
};
