import type { RequestHandler } from "express";

import { HttpError } from "./http.js";
import { prisma } from "./prisma.js";

declare global {
  namespace Express {
    interface Request {
      currentUser?: {
        id: string;
        email: string;
        name: string;
      };
    }
  }
}

export const requireUser: RequestHandler = async (request, _response, next) => {
  try {
    const userId = request.header("x-user-id");

    if (!userId) {
      throw new HttpError(401, "Missing x-user-id header");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      throw new HttpError(401, "User not found");
    }

    request.currentUser = user;
    next();
  } catch (error) {
    next(error);
  }
};
