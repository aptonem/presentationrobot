import "@fastify/jwt";
import type { AuthUser } from "@presentationrobot/shared";

declare module "@fastify/jwt" {
  interface FastifyJWT {
    payload: {
      sub: string;
      email: string;
      name: string;
      type: "access" | "refresh";
    };
    user: {
      sub: string;
      email: string;
      name: string;
      type: "access" | "refresh";
    };
  }
}

declare module "fastify" {
  interface FastifyRequest {
    authUser?: AuthUser;
  }
}
