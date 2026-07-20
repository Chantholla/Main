/*
  Warnings:

  - Added the required column `criteriaParams` to the `Challenge` table without a default value. This is not possible if the table is not empty.
  - Added the required column `criteriaType` to the `Challenge` table without a default value. This is not possible if the table is not empty.
  - Added the required column `durationDays` to the `Challenge` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Challenge" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "icon" TEXT NOT NULL,
    "target" INTEGER NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "criteriaType" TEXT NOT NULL,
    "criteriaParams" TEXT NOT NULL,
    "badgeId" TEXT NOT NULL,
    CONSTRAINT "Challenge_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Challenge" ("badgeId", "description", "icon", "id", "key", "target", "theme", "title") SELECT "badgeId", "description", "icon", "id", "key", "target", "theme", "title" FROM "Challenge";
DROP TABLE "Challenge";
ALTER TABLE "new_Challenge" RENAME TO "Challenge";
CREATE UNIQUE INDEX "Challenge_key_key" ON "Challenge"("key");
CREATE UNIQUE INDEX "Challenge_badgeId_key" ON "Challenge"("badgeId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
