CREATE TABLE alerts(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 member INTEGER NOT NULL REFERENCES members(id),
 kind TEXT NOT NULL CHECK(kind IN ('match','message','offer','accepted','cancelled','vote')),
 room TEXT REFERENCES rooms(id),
 item INTEGER REFERENCES listings(id),
 seen INTEGER NOT NULL DEFAULT 0,
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX member_alerts ON alerts(member,id);
--> statement-breakpoint
CREATE TABLE devices(
 endpoint TEXT PRIMARY KEY NOT NULL,
 member INTEGER NOT NULL REFERENCES members(id),
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX device_member ON devices(member);
