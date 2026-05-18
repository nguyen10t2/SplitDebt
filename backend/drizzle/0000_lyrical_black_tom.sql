CREATE TYPE "public"."currency_code" AS ENUM('USD', 'VND');--> statement-breakpoint
CREATE TYPE "public"."group_role" AS ENUM('OWNER', 'ADMIN', 'MEMBER');--> statement-breakpoint
CREATE TYPE "public"."split_type" AS ENUM('EQUAL', 'EXACT', 'PERCENTAGE');--> statement-breakpoint
CREATE TABLE "expense_shares" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expense_id" uuid NOT NULL,
	"id" uuid PRIMARY KEY NOT NULL,
	"share_amount" bigint NOT NULL,
	"share_percentage" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "share_amount_non_negative" CHECK ("expense_shares"."share_amount" >= 0),
	CONSTRAINT "share_percentage_valid" CHECK ("expense_shares"."share_percentage" >= 0 AND "expense_shares"."share_percentage" <= 10000)
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by_id" uuid NOT NULL,
	"currency" "currency_code" NOT NULL,
	"deleted_at" timestamp with time zone,
	"description" varchar(255) NOT NULL,
	"expense_date" timestamp with time zone DEFAULT now() NOT NULL,
	"group_id" uuid NOT NULL,
	"id" uuid PRIMARY KEY NOT NULL,
	"payer_id" uuid NOT NULL,
	"split_type" "split_type" DEFAULT 'EQUAL' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "amount_positive" CHECK ("expenses"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "group_members" (
	"group_id" uuid NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"role" "group_role" DEFAULT 'MEMBER' NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "group_members_group_id_user_id_pk" PRIMARY KEY("group_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "groups" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"default_currency" "currency_code" DEFAULT 'VND' NOT NULL,
	"deleted_at" timestamp with time zone,
	"description" text,
	"id" uuid PRIMARY KEY NOT NULL,
	"invite_code" varchar(10),
	"name" varchar(255) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "groups_invite_code_unique" UNIQUE("invite_code")
);
--> statement-breakpoint
CREATE TABLE "settlements" (
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"currency" "currency_code" NOT NULL,
	"deleted_at" timestamp with time zone,
	"group_id" uuid NOT NULL,
	"id" uuid PRIMARY KEY NOT NULL,
	"receiver_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"settled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settlement_amount_positive" CHECK ("settlements"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"email" varchar(255) NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"full_name" varchar(255) NOT NULL,
	"id" uuid PRIMARY KEY NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"password_hash" text NOT NULL,
	"phone" varchar(16),
	"phone_verified" boolean DEFAULT false NOT NULL,
	"preferred_currency" "currency_code" DEFAULT 'VND' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "expense_shares" ADD CONSTRAINT "expense_shares_expense_id_expenses_id_fk" FOREIGN KEY ("expense_id") REFERENCES "public"."expenses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_shares" ADD CONSTRAINT "expense_shares_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_payer_id_users_id_fk" FOREIGN KEY ("payer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "group_members" ADD CONSTRAINT "group_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_receiver_id_users_id_fk" FOREIGN KEY ("receiver_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlements" ADD CONSTRAINT "settlements_sender_id_users_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_expense_user" ON "expense_shares" USING btree ("expense_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_expense_shares_user" ON "expense_shares" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_expenses_group_created" ON "expenses" USING btree ("group_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_expenses_payer" ON "expenses" USING btree ("payer_id");--> statement-breakpoint
CREATE INDEX "idx_expenses_active" ON "expenses" USING btree ("group_id") WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX "idx_group_members_user" ON "group_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_groups_deleted" ON "groups" USING btree ("deleted_at") WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX "idx_settlements_group_settled" ON "settlements" USING btree ("group_id","settled_at");--> statement-breakpoint
CREATE INDEX "idx_settlements_sender" ON "settlements" USING btree ("sender_id");--> statement-breakpoint
CREATE INDEX "idx_settlements_receiver" ON "settlements" USING btree ("receiver_id");--> statement-breakpoint
CREATE INDEX "idx_settlements_active" ON "settlements" USING btree ("group_id") WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX "idx_users_active" ON "users" USING btree ("is_active") WHERE is_active = true;--> statement-breakpoint
CREATE INDEX "idx_users_deleted" ON "users" USING btree ("deleted_at") WHERE deleted_at IS NULL;