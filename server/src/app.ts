import cors from "cors";
import express from "express";
import multer from "multer";

import { requireUser } from "./auth.js";
import { defaultDocumentContent, plainTextToTiptap } from "./content.js";
import { assertOwner, getAccessibleDocument } from "./documents.js";
import { errorHandler, HttpError } from "./http.js";
import { prisma } from "./prisma.js";
import { serializeDocument } from "./serialize.js";
import {
  createDocumentSchema,
  shareDocumentSchema,
  updateDocumentSchema,
} from "./validation.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024 * 2 },
});

const clientUrl = process.env.CLIENT_URL ?? "http://localhost:5173";

export const app = express();

app.use(
  cors({
    origin: clientUrl,
  }),
);
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_request, response) => {
  response.json({ ok: true });
});

app.get("/users", async (_request, response, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { email: "asc" },
      select: { id: true, email: true, name: true },
    });

    response.json(users);
  } catch (error) {
    next(error);
  }
});

app.use(requireUser);

app.get("/documents", async (request, response, next) => {
  try {
    const userId = request.currentUser!.id;

    const [myDocuments, sharedDocuments] = await Promise.all([
      prisma.document.findMany({
        where: { ownerId: userId },
        orderBy: { updatedAt: "desc" },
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
      }),
      prisma.document.findMany({
        where: {
          shares: {
            some: { userId },
          },
        },
        orderBy: { updatedAt: "desc" },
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
      }),
    ]);

    response.json({
      myDocuments: myDocuments.map(serializeDocument),
      sharedDocuments: sharedDocuments.map(serializeDocument),
    });
  } catch (error) {
    next(error);
  }
});

app.get("/documents/:id", async (request, response, next) => {
  try {
    const document = await getAccessibleDocument(request.params.id, request.currentUser!.id);
    response.json(serializeDocument(document));
  } catch (error) {
    next(error);
  }
});

app.post("/documents", async (request, response, next) => {
  try {
    const payload = createDocumentSchema.parse(request.body);

    const document = await prisma.document.create({
      data: {
        title: payload.title ?? "Untitled Document",
        content: JSON.stringify(payload.content ?? defaultDocumentContent()),
        ownerId: request.currentUser!.id,
      },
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

    response.status(201).json(serializeDocument(document));
  } catch (error) {
    next(error);
  }
});

app.put("/documents/:id", async (request, response, next) => {
  try {
    const payload = updateDocumentSchema.parse(request.body);
    const existing = await getAccessibleDocument(request.params.id, request.currentUser!.id);

    const document = await prisma.document.update({
      where: { id: existing.id },
      data: {
        ...(payload.title !== undefined ? { title: payload.title } : {}),
        ...(payload.content !== undefined ? { content: JSON.stringify(payload.content) } : {}),
      },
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

    response.json(serializeDocument(document));
  } catch (error) {
    next(error);
  }
});

app.delete("/documents/:id", async (request, response, next) => {
  try {
    const existing = await getAccessibleDocument(request.params.id, request.currentUser!.id);
    assertOwner(existing.ownerId, request.currentUser!.id);

    await prisma.document.delete({
      where: { id: existing.id },
    });

    response.status(204).send();
  } catch (error) {
    next(error);
  }
});

app.post("/documents/:id/share", async (request, response, next) => {
  try {
    const payload = shareDocumentSchema.parse(request.body);
    const existing = await getAccessibleDocument(request.params.id, request.currentUser!.id);
    assertOwner(existing.ownerId, request.currentUser!.id);

    if (payload.sharedWithUserId === request.currentUser!.id) {
      throw new HttpError(400, "You already have access to this document");
    }

    const userToShare = await prisma.user.findUnique({
      where: { id: payload.sharedWithUserId },
      select: { id: true },
    });

    if (!userToShare) {
      throw new HttpError(404, "User to share with was not found");
    }

    await prisma.documentShare.upsert({
      where: {
        documentId_userId: {
          documentId: existing.id,
          userId: payload.sharedWithUserId,
        },
      },
      update: {},
      create: {
        documentId: existing.id,
        userId: payload.sharedWithUserId,
      },
    });

    const document = await getAccessibleDocument(existing.id, request.currentUser!.id);
    response.json(serializeDocument(document));
  } catch (error) {
    next(error);
  }
});

app.post("/upload", upload.single("file"), async (request, response, next) => {
  try {
    if (!request.file) {
      throw new HttpError(400, "Please choose a .txt or .md file");
    }

    const allowedTypes = new Set(["text/plain", "text/markdown", "text/x-markdown"]);
    const isSupportedExtension = /\.(txt|md)$/i.test(request.file.originalname);

    if (!isSupportedExtension || (!allowedTypes.has(request.file.mimetype) && request.file.mimetype !== "")) {
      throw new HttpError(400, "Only .txt and .md files are supported");
    }

    const rawText = request.file.buffer.toString("utf-8");
    const title = request.file.originalname.replace(/\.(txt|md)$/i, "") || "Imported Document";

    const document = await prisma.document.create({
      data: {
        title,
        content: JSON.stringify(plainTextToTiptap(rawText)),
        ownerId: request.currentUser!.id,
      },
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

    response.status(201).json(serializeDocument(document));
  } catch (error) {
    next(error);
  }
});

app.use(errorHandler);
