import { users } from "@hiqore/db";
import { eq } from "drizzle-orm";
import { BaseRepository } from "./base.repository.js";

export type PublicUserProfile = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId: string;
  employeeId: string | null;
  lastLogin: Date | null;
  isActive: boolean;
};

export class AuthRepository extends BaseRepository {
  async findByEmail(email: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);
    return user;
  }

  async findByIdGlobal(id: string) {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);
    return user;
  }

  async findById(id: string, tenantId: string) {
    return this.withTenant(tenantId, async () => {
      const [user] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      return user;
    });
  }

  async getPublicProfile(id: string, tenantId: string): Promise<PublicUserProfile | undefined> {
    return this.withTenant(tenantId, async () => {
      const [user] = await this.db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          role: users.role,
          tenantId: users.tenantId,
          employeeId: users.employeeId,
          lastLogin: users.lastLogin,
          isActive: users.isActive,
        })
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      return user;
    });
  }

  async updateRefreshToken(
    userId: string,
    tenantId: string,
    refreshTokenHash: string | null,
  ) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(users)
        .set({ refreshTokenHash })
        .where(eq(users.id, userId))
        .returning(),
    );
  }

  async updateMfaSecret(userId: string, tenantId: string, mfaSecret: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(users)
        .set({ mfaSecret })
        .where(eq(users.id, userId))
        .returning(),
    );
  }

  async updateLastLogin(userId: string, tenantId: string) {
    return this.withTenant(tenantId, async () =>
      this.db
        .update(users)
        .set({ lastLogin: new Date() })
        .where(eq(users.id, userId)),
    );
  }
}
