import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { app } from "../src/app.js";
import { prisma } from "../src/prisma.js";

describe("POST /documents", () => {
  let userId = "";

  beforeAll(async () => {
    await prisma.user.upsert({
      where: { email: "jacob@test.com" },
      update: { name: "Jacob" },
      create: { email: "jacob@test.com", name: "Jacob" },
    });

    await prisma.user.upsert({
      where: { email: "john@test.com" },
      update: { name: "John" },
      create: { email: "john@test.com", name: "John" },
    });

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: "jacob@test.com" },
    });

    userId = user.id;
  });

  beforeEach(async () => {
    await prisma.documentShare.deleteMany();
    await prisma.document.deleteMany();
  });

  it("creates a new document for the current user", async () => {
    const response = await request(app)
      .post("/documents")
      .set("x-user-id", userId)
      .send({ title: "API Test Doc" });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe("API Test Doc");
    expect(response.body.ownerId).toBe(userId);

    const saved = await prisma.document.findFirst({
      where: { title: "API Test Doc" },
    });

    expect(saved).not.toBeNull();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });
});
