CREATE TABLE `blocks` (
	`actor` text NOT NULL,
	`subject` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`actor`, `subject`)
);
--> statement-breakpoint
CREATE TABLE `reports` (
	`session` text PRIMARY KEY NOT NULL,
	`reporter` text NOT NULL,
	`reported` text NOT NULL,
	`reason` text NOT NULL,
	`submitted` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `flagged` ON `reports` (`reported`,`submitted`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`browser` text NOT NULL,
	`lane` text NOT NULL,
	`partner` text,
	`initiator` integer DEFAULT 0 NOT NULL,
	`created` integer NOT NULL,
	`seen` integer NOT NULL,
	`ended` integer,
	`packets` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `available` ON `sessions` (`lane`,`ended`,`partner`,`seen`);--> statement-breakpoint
CREATE INDEX `joined` ON `sessions` (`browser`,`created`);--> statement-breakpoint
CREATE INDEX `active` ON `sessions` (`seen`);--> statement-breakpoint
CREATE INDEX `paired` ON `sessions` (`partner`);--> statement-breakpoint
CREATE TABLE `signals` (
	`seq` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`sender` text NOT NULL,
	`serial` integer NOT NULL,
	`payload` text NOT NULL,
	`sent` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `packet` ON `signals` (`sender`,`serial`);--> statement-breakpoint
CREATE INDEX `expiry` ON `signals` (`sent`);