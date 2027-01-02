CREATE TABLE watches(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 member INTEGER NOT NULL REFERENCES members(id),
 query TEXT NOT NULL,
 terms TEXT NOT NULL,
 city TEXT NOT NULL,
 district TEXT NOT NULL,
 radius INTEGER NOT NULL CHECK(radius IN (25,50,100,250)),
 UNIQUE(member,terms,city,district,radius)
);
--> statement-breakpoint
ALTER TABLE alerts ADD COLUMN nearby INTEGER NOT NULL DEFAULT 0;
