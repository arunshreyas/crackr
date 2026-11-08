# Prisma Migration Safety Reference

## 1. Strictly Prohibited Commands
The following operations are destructive and are strictly prohibited in Crackrr environments:
- `prisma migrate reset` (Drops the entire database and reapplies all migrations).
- `prisma db push --force-reset` (Drops all data if any schema conflict exists).
- Manual SQL executing `DROP DATABASE`, `DROP SCHEMA`, or unapproved `DROP TABLE`.

## 2. Non-Destructive Schema Evolution Patterns

### Adding a Required Column
- **Unsafe**: `ALTER TABLE "UserProfile" ADD COLUMN "newField" TEXT NOT NULL;` (Fails if table has existing rows).
- **Safe**: Provide a default value:
  ```prisma
  newField String @default("") @db.VarChar(255)
  ```
  Or make the field optional:
  ```prisma
  newField String? @db.VarChar(255)
  ```

### Removing a Column
1. Phase 1: Deprecate field in code; stop reading/writing to it.
2. Phase 2: Make field optional in `schema.prisma`. Deploy to production.
3. Phase 3: Create migration to drop column once verified no code accesses it.

### Adding a Unique Constraint to Populated Tables
1. Ensure existing data does not contain duplicates before applying:
   ```sql
   SELECT "userId", "conceptKey", COUNT(*)
   FROM "RevisionRecord"
   GROUP BY "userId", "conceptKey"
   HAVING COUNT(*) > 1;
   ```
2. Deduplicate or reconcile before applying `@@unique([userId, conceptKey])`.

## 3. Post-Migration Verification
- Verify `pg_stat_activity` to confirm no hanging connection locks.
- Verify queries in `lib/server/` reflect updated fields.
