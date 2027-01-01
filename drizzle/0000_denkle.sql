CREATE TABLE members(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 identity TEXT NOT NULL UNIQUE,
 name TEXT NOT NULL,
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE TABLE listings(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner INTEGER NOT NULL REFERENCES members(id),
 title TEXT NOT NULL, kind TEXT NOT NULL, cat INTEGER NOT NULL, condition INTEGER NOT NULL,
 city TEXT NOT NULL, district TEXT NOT NULL, wants TEXT NOT NULL,
 description TEXT NOT NULL, photo TEXT,
 state TEXT NOT NULL DEFAULT 'open' CHECK(state IN ('open','taken','removed')),
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX listing_owner ON listings(owner,state);
--> statement-breakpoint
CREATE TABLE favorites(member INTEGER NOT NULL REFERENCES members(id),item INTEGER NOT NULL REFERENCES listings(id), PRIMARY KEY(member,item));
--> statement-breakpoint
CREATE TABLE rooms(
 id TEXT PRIMARY KEY NOT NULL,
 creator INTEGER NOT NULL REFERENCES members(id),
 topic INTEGER REFERENCES listings(id),
 signature TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('chat','pending','accepted','cancelled','expired')),
 created INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE UNIQUE INDEX active_room ON rooms(signature) WHERE status IN ('chat','pending');
--> statement-breakpoint
CREATE TABLE participants(
 room TEXT NOT NULL REFERENCES rooms(id),
 member INTEGER NOT NULL REFERENCES members(id),
 slot INTEGER NOT NULL,
 item INTEGER REFERENCES listings(id),
 approved INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(room,member),
 UNIQUE(room,slot)
);
--> statement-breakpoint
CREATE INDEX participant_item ON participants(item);
--> statement-breakpoint
CREATE INDEX member_rooms ON participants(member,room);
--> statement-breakpoint
CREATE TABLE messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 room TEXT NOT NULL REFERENCES rooms(id),
 sender INTEGER NOT NULL REFERENCES members(id),
 body TEXT NOT NULL,
 sent INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX room_messages ON messages(room,id);
--> statement-breakpoint
CREATE INDEX message_rate ON messages(sender,sent);
