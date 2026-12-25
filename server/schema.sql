CREATE TABLE IF NOT EXISTS accounts (
    id uuid PRIMARY KEY,
    username text UNIQUE NOT NULL,
    password_hash bytea NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
    token_hash bytea PRIMARY KEY,
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_expires_at ON sessions(expires_at);
CREATE TABLE IF NOT EXISTS backups (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS shares (
    id uuid PRIMARY KEY,
    secret_hash bytea NOT NULL,
    report jsonb NOT NULL,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS shares_expires_at ON shares(expires_at);
