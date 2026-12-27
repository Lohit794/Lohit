CREATE TABLE `pdf_requests` (
	`email` text PRIMARY KEY NOT NULL,
	`requested_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `by_request_time` ON `pdf_requests` (`requested_at`);