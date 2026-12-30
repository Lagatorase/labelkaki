-- daily totals only, nothing about who visited
CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, name TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, name));
-- only what someone typed and chose to send
CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, lang TEXT NOT NULL, text TEXT NOT NULL);
