import { refTable, refValue } from "@hiqore/db";
import { and, asc, eq } from "drizzle-orm";
import { BaseRepository } from "./base.repository.js";

export class ReferenceRepository extends BaseRepository {
  async listTables() {
    return this.db.select().from(refTable).where(eq(refTable.refActive, true));
  }

  async listValues(refTableId: string) {
    return this.listActiveValues(refTableId);
  }

  async listActiveValues(refTableId: string) {
    return this.db
      .select()
      .from(refValue)
      .where(and(eq(refValue.refTableId, refTableId), eq(refValue.refActive, true)))
      .orderBy(asc(refValue.refOrder));
  }
}
