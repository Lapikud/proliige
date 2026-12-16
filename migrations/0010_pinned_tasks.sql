CREATE TABLE "pinned_tasks" (
	"user_id" uuid NOT NULL,
	"task_id" uuid NOT NULL,
	"times" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "pinned_tasks_user_id_task_id_pk" PRIMARY KEY("user_id","task_id"),
	CONSTRAINT "pinned_tasks_times_check" CHECK ("pinned_tasks"."times" >= 1)
);
--> statement-breakpoint
ALTER TABLE "pinned_tasks" ADD CONSTRAINT "pinned_tasks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pinned_tasks" ADD CONSTRAINT "pinned_tasks_task_id_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pinned_tasks_task_idx" ON "pinned_tasks" USING btree ("task_id");