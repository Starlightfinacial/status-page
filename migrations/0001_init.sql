-- Every site to check. One that's removed keeps its row without a URL, so its history can come back.
CREATE TABLE services (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  url           TEXT,
  position      INTEGER NOT NULL DEFAULT 0,
  -- Slower than this is degraded. Checks give up after 10 seconds.
  degraded_ms   INTEGER NOT NULL DEFAULT 1000 CHECK (degraded_ms BETWEEN 1 AND 10000),
  -- Set by hand in /admin and shown instead of what the checks say. Null means automatic.
  chosen_status TEXT CHECK (chosen_status IN ('operational', 'degraded', 'outage', 'maintenance', 'offline', 'unknown'))
);

-- Latest result for each site.
CREATE TABLE current (
  service    TEXT PRIMARY KEY,
  status     TEXT NOT NULL CHECK (status IN ('operational', 'degraded', 'outage')),
  latency_ms INTEGER NOT NULL,
  checked_at INTEGER NOT NULL
);

-- One row per site per day, in the TIME_ZONE setting, so history stays small.
CREATE TABLE daily (
  service  TEXT NOT NULL,
  day      TEXT NOT NULL,
  total    INTEGER NOT NULL DEFAULT 0,
  degraded INTEGER NOT NULL DEFAULT 0,
  outage   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (service, day)
);

-- Response times for the last three hours. `bucket` is a minute.
CREATE TABLE latency (
  service  TEXT NOT NULL,
  bucket   INTEGER NOT NULL,
  total_ms INTEGER NOT NULL,
  checks   INTEGER NOT NULL,
  PRIMARY KEY (service, bucket)
) WITHOUT ROWID;

CREATE TABLE incidents (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  service        TEXT NOT NULL,
  -- The worst seen during the incident.
  status         TEXT NOT NULL CHECK (status IN ('degraded', 'outage')),
  started_at     INTEGER NOT NULL,
  resolved_at    INTEGER,
  -- When the site last came back, or null while it's still having trouble.
  up_since       INTEGER,
  -- Opened by a person, so the checker doesn't close it when the site answers normally.
  manual         INTEGER NOT NULL DEFAULT 0,
  -- Opened or taken over because someone chose the site's status, so changing that again updates or closes it.
  follows_status INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX incidents_one_open ON incidents (service) WHERE resolved_at IS NULL;
CREATE INDEX incidents_started ON incidents (started_at);

-- Each incident's timeline.
CREATE TABLE incident_updates (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents (id),
  status      TEXT NOT NULL CHECK (status IN ('reported', 'investigating', 'identified', 'maintenance', 'monitoring', 'resolved')),
  message     TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  -- What a person changed the message to. The original stays in `message`, which the checker reads to avoid repeating itself.
  edited      TEXT,
  -- Deleted by a person. Kept for the same reason.
  hidden      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX incident_updates_incident ON incident_updates (incident_id);

-- Who gets alert emails, and the time zone theirs use. Never shown on the page.
CREATE TABLE alert_emails (
  email    TEXT PRIMARY KEY,
  timezone TEXT NOT NULL DEFAULT 'UTC'
);
