ALTER TABLE demanda_observada ADD COLUMN version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0);
