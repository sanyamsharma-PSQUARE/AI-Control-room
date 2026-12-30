CREATE TABLE "places" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"who" text DEFAULT '' NOT NULL,
	"how" text DEFAULT '' NOT NULL,
	"proof" text DEFAULT '' NOT NULL,
	"url" text,
	"status" text DEFAULT 'To check' NOT NULL,
	"enquiries" integer DEFAULT 0 NOT NULL,
	"by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "pieces" ADD COLUMN "place_id" text;--> statement-breakpoint
ALTER TABLE "pieces" ADD CONSTRAINT "pieces_place_id_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."places"("id") ON DELETE set null ON UPDATE no action;