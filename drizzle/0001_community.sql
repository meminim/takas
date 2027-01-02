ALTER TABLE participants ADD COLUMN received INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE listings ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE reviews (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 room TEXT NOT NULL REFERENCES rooms(id),
 author INTEGER NOT NULL REFERENCES members(id),
 recipient INTEGER NOT NULL REFERENCES members(id),
 stars INTEGER NOT NULL CHECK(stars BETWEEN 1 AND 5),
 body TEXT NOT NULL,
 hidden INTEGER NOT NULL DEFAULT 0,
 created INTEGER NOT NULL DEFAULT (unixepoch()),
 UNIQUE(room,author),
 CHECK(author!=recipient)
);
--> statement-breakpoint
CREATE INDEX reviews_by_member ON reviews(recipient,hidden);
--> statement-breakpoint
CREATE TABLE reports (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 reporter INTEGER NOT NULL REFERENCES members(id),
 kind TEXT NOT NULL CHECK(kind IN ('listing','review','message')),
 target INTEGER NOT NULL,
 reason TEXT NOT NULL,
 detail TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','hidden','dismissed','restored')),
 moderator INTEGER REFERENCES members(id),
 note TEXT NOT NULL DEFAULT '',
 created INTEGER NOT NULL DEFAULT (unixepoch()),
 decided INTEGER,
 UNIQUE(reporter,kind,target)
);
--> statement-breakpoint
CREATE INDEX report_status ON reports(status,id);
--> statement-breakpoint
CREATE TABLE blocked_terms (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 term TEXT UNIQUE NOT NULL,
 creator INTEGER NOT NULL REFERENCES members(id)
);
--> statement-breakpoint
CREATE TABLE decisions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 report INTEGER NOT NULL REFERENCES reports(id),
 moderator INTEGER NOT NULL REFERENCES members(id),
 action TEXT NOT NULL,
 note TEXT NOT NULL,
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
