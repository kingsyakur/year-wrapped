CREATE TABLE recaps (
  id uuid PRIMARY KEY,
  delete_hash text NOT NULL,
  story jsonb NOT NULL,
  featured boolean NOT NULL DEFAULT false,
  views integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recaps_wall ON recaps (created_at DESC) WHERE featured;

CREATE TABLE daily_limits (
  bucket text NOT NULL,
  day date NOT NULL DEFAULT CURRENT_DATE,
  uses integer NOT NULL DEFAULT 1,
  PRIMARY KEY (bucket, day)
);
