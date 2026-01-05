CREATE TABLE "health_readings" (
	"id" serial PRIMARY KEY NOT NULL,
	"heart_rate" integer NOT NULL,
	"spo2" integer NOT NULL,
	"finger_detected" boolean NOT NULL,
	"motion_detected" boolean NOT NULL,
	"motion_count" integer NOT NULL,
	"critical_alert" boolean NOT NULL,
	"last_alert" text NOT NULL,
	"uptime" integer NOT NULL,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
