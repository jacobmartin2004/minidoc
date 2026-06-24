import { HttpError } from "./http.js";
import { prisma } from "./prisma.js";

export async function getAccessibleDocument(documentId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: {
      owner: {
        select: { id: true, email: true, name: true },
      },
      shares: {
        include: {
          user: {
            select: { id: true, email: true, name: true },
          },
        },
      },
    },
  });

  if (!document) {
    throw new HttpError(404, "Document not found");
  }

  const canAccess =
    document.ownerId === userId || document.shares.some((share) => share.userId === userId);

  if (!canAccess) {
    throw new HttpError(403, "You do not have access to this document");
  }

  return document;
}

export function assertOwner(documentOwnerId: string, userId: string) {
  if (documentOwnerId !== userId) {
    throw new HttpError(403, "Only the owner can perform this action");
  }
}
