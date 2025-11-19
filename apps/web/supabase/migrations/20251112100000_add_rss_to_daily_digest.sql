ALTER TABLE "public"."accounts"
ADD COLUMN "rss_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "rss_feed_url" TEXT;
