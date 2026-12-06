CREATE TABLE profile_completion (
  user_id TEXT NOT NULL,
  activity TEXT NOT NULL,
  PRIMARY KEY (user_id, activity)
);
