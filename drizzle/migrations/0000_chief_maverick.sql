CREATE TABLE `bills` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`bill_code` text NOT NULL,
	`bill_seq` integer NOT NULL,
	`ticket_id` integer,
	`ticket_code_snapshot` text NOT NULL,
	`client_id_ref` integer,
	`client_name_snapshot` text NOT NULL,
	`client_curp_snapshot` text,
	`client_email_snapshot` text,
	`client_address_snapshot` text,
	`client_regimen_fiscal_snapshot` text,
	`client_codigo_postal_snapshot` text,
	`product_name_snapshot` text NOT NULL,
	`product_price_snapshot` real NOT NULL,
	`invoice_issuer_name` text,
	`invoice_receiver_name` text,
	`issuer_name` text,
	`issuer_rfc` text,
	`issuer_address` text,
	`issuer_regimen_fiscal` text,
	`issuer_codigo_postal` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`total_amount` real NOT NULL,
	`issued_at` text,
	`created_by_user_id` integer,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bills_bill_code_unique` ON `bills` (`bill_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `bills_bill_seq_unique` ON `bills` (`bill_seq`);--> statement-breakpoint
CREATE TABLE `clients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`client_number` integer NOT NULL,
	`name` text NOT NULL,
	`location` text,
	`email` text,
	`phone` text,
	`curp` text,
	`codigo_postal` text,
	`regimen_fiscal` text,
	`is_deleted` integer DEFAULT false NOT NULL,
	`deleted_at` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clients_client_number_unique` ON `clients` (`client_number`);--> statement-breakpoint
CREATE TABLE `counters` (
	`name` text PRIMARY KEY NOT NULL,
	`value` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`client_id` integer NOT NULL,
	`name` text NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ticket_id` integer NOT NULL,
	`method` text NOT NULL,
	`amount` real NOT NULL,
	`received_by_user_id` integer NOT NULL,
	`paid_at` text DEFAULT (datetime('now')) NOT NULL,
	`paid_date` text NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`ticket_id`) REFERENCES `tickets`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`received_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`price` real NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ticket_code` text NOT NULL,
	`ticket_seq` integer NOT NULL,
	`client_id` integer NOT NULL,
	`created_by_user_id` integer NOT NULL,
	`product_id` integer,
	`product_name_snapshot` text NOT NULL,
	`product_price_snapshot` real NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`created_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tickets_ticket_code_unique` ON `tickets` (`ticket_code`);--> statement-breakpoint
CREATE UNIQUE INDEX `tickets_ticket_seq_unique` ON `tickets` (`ticket_seq`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`username` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'employee' NOT NULL,
	`display_name` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (datetime('now')) NOT NULL,
	`updated_at` text DEFAULT (datetime('now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_unique` ON `users` (`username`);