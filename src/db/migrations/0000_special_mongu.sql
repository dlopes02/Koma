CREATE TYPE "public"."entry_status" AS ENUM('watching', 'completed', 'planned', 'dropped');--> statement-breakpoint
CREATE TYPE "public"."media_source" AS ENUM('tmdb', 'anilist');--> statement-breakpoint
CREATE TYPE "public"."media_type" AS ENUM('movie', 'tv', 'anime');--> statement-breakpoint
CREATE TABLE "media_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"external_id" text NOT NULL,
	"source" "media_source" NOT NULL,
	"type" "media_type" NOT NULL,
	"title" text NOT NULL,
	"poster_url" text,
	"release_year" smallint,
	"total_episodes" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_items_total_episodes_positive" CHECK ("media_items"."total_episodes" IS NULL OR "media_items"."total_episodes" > 0)
);
--> statement-breakpoint
CREATE TABLE "user_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"media_item_id" uuid NOT NULL,
	"status" "entry_status" DEFAULT 'planned' NOT NULL,
	"progress" integer DEFAULT 0 NOT NULL,
	"score" smallint,
	"review" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_entries_progress_non_negative" CHECK ("user_entries"."progress" >= 0),
	CONSTRAINT "user_entries_score_range" CHECK ("user_entries"."score" IS NULL OR ("user_entries"."score" >= 1 AND "user_entries"."score" <= 10))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"username" text NOT NULL,
	"email" text NOT NULL,
	"avatar_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_entries" ADD CONSTRAINT "user_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_entries" ADD CONSTRAINT "user_entries_media_item_id_media_items_id_fk" FOREIGN KEY ("media_item_id") REFERENCES "public"."media_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "media_items_source_external_type_unique_idx" ON "media_items" USING btree ("source","external_id","type");--> statement-breakpoint
CREATE INDEX "media_items_type_idx" ON "media_items" USING btree ("type");--> statement-breakpoint
CREATE UNIQUE INDEX "user_entries_user_media_unique_idx" ON "user_entries" USING btree ("user_id","media_item_id");--> statement-breakpoint
CREATE INDEX "user_entries_user_status_idx" ON "user_entries" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "user_entries_user_updated_at_idx" ON "user_entries" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_unique_idx" ON "users" USING btree ("username");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "users_username_lower_unique_idx" ON "users" USING btree (lower("username"));