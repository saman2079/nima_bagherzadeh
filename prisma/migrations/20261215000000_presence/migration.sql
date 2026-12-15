-- CreateTable
CREATE TABLE "Presence" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "seat" INTEGER NOT NULL,
    "color" TEXT NOT NULL,
    "lastSeen" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Presence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Presence_videoId_lastSeen_idx" ON "Presence"("videoId", "lastSeen");

-- CreateIndex
CREATE UNIQUE INDEX "Presence_videoId_visitorId_key" ON "Presence"("videoId", "visitorId");

-- CreateIndex
CREATE UNIQUE INDEX "Presence_videoId_seat_key" ON "Presence"("videoId", "seat");
