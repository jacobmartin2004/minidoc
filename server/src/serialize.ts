import type { Document, DocumentShare, User } from "../generated/prisma/client.js";

import { normalizeStoredContent } from "./content.js";

type DocumentWithRelations = Document & {
  owner?: Pick<User, "id" | "email" | "name">;
  shares?: Array<DocumentShare & { user: Pick<User, "id" | "email" | "name"> }>;
};

export function serializeDocument(document: DocumentWithRelations) {
  return {
    id: document.id,
    title: document.title,
    content: normalizeStoredContent(document.content),
    ownerId: document.ownerId,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    owner: document.owner,
    shares:
      document.shares?.map((share: DocumentShare & { user: Pick<User, "id" | "email" | "name"> }) => ({
        id: share.id,
        userId: share.userId,
        createdAt: share.createdAt,
        user: share.user,
      })) ?? [],
  };
}
