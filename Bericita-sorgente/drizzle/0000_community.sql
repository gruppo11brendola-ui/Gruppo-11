CREATE TABLE community_post (
 id TEXT PRIMARY KEY, created INTEGER NOT NULL, author TEXT NOT NULL, town TEXT NOT NULL,
 kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, rating INTEGER, route TEXT,
 photo TEXT, secret TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE community_reply (
 id TEXT PRIMARY KEY, post_id TEXT NOT NULL REFERENCES community_post(id) ON DELETE CASCADE,
 created INTEGER NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, secret TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX community_reply_post ON community_reply(post_id, created);
