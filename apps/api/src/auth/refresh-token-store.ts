import { createHash } from "node:crypto";

type RefreshRecord = {
  userId: string;
  expiresAt: Date;
};

export class RefreshTokenStore {
  private readonly tokenByHash = new Map<string, RefreshRecord>();

  store(token: string, userId: string, ttlMs: number): void {
    const tokenHash = this.hash(token);
    const expiresAt = new Date(Date.now() + ttlMs);
    this.tokenByHash.set(tokenHash, { userId, expiresAt });
  }

  rotate(oldToken: string, nextToken: string, nextUserId: string, ttlMs: number): boolean {
    const oldHash = this.hash(oldToken);
    const current = this.tokenByHash.get(oldHash);
    if (!current) {
      return false;
    }
    if (current.userId !== nextUserId || current.expiresAt.getTime() < Date.now()) {
      this.tokenByHash.delete(oldHash);
      return false;
    }

    this.tokenByHash.delete(oldHash);
    this.store(nextToken, nextUserId, ttlMs);
    return true;
  }

  revoke(token: string): void {
    this.tokenByHash.delete(this.hash(token));
  }

  hasValid(token: string, userId: string): boolean {
    const record = this.tokenByHash.get(this.hash(token));
    if (!record) {
      return false;
    }
    if (record.userId !== userId) {
      return false;
    }
    if (record.expiresAt.getTime() < Date.now()) {
      this.tokenByHash.delete(this.hash(token));
      return false;
    }
    return true;
  }

  private hash(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
