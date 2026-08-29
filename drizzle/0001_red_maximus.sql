CREATE TABLE `events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` varchar(128) NOT NULL,
	`timestamp` timestamp NOT NULL,
	`sourceType` enum('vision','telemetry','diagnostics') NOT NULL,
	`severity` enum('info','warning','error','critical') NOT NULL,
	`headline` varchar(512) NOT NULL,
	`payload` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `events_id` PRIMARY KEY(`id`),
	CONSTRAINT `events_eventId_unique` UNIQUE(`eventId`)
);
--> statement-breakpoint
CREATE TABLE `stream_sources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` varchar(128) NOT NULL,
	`sourceType` enum('vision','telemetry','diagnostics') NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`isActive` enum('true','false') NOT NULL DEFAULT 'true',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `stream_sources_id` PRIMARY KEY(`id`),
	CONSTRAINT `stream_sources_sourceId_unique` UNIQUE(`sourceId`)
);
