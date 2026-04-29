-- Zync Database Schema
-- PostgreSQL 15+
-- Run: psql -U <user> -d <database> -f schema.sql

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────
-- USERS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT UNIQUE NOT NULL,
  password   TEXT NOT NULL,           -- bcrypt hash, never plaintext
  avatar_url TEXT,
  bio        TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- REPOSITORIES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS repositories (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL,
  description    TEXT,
  owner_id       UUID REFERENCES users(id) ON DELETE CASCADE,
  is_private     BOOLEAN DEFAULT false,
  default_branch TEXT DEFAULT 'main',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- BRANCHES
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS branches (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  repo_id          UUID REFERENCES repositories(id) ON DELETE CASCADE,
  latest_commit_id UUID,              -- lightweight pointer model
  is_default       BOOLEAN DEFAULT false,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- COMMITS (DAG structure)
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS commits (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repo_id          UUID REFERENCES repositories(id) ON DELETE CASCADE,
  author_id        UUID REFERENCES users(id),
  message          TEXT,
  parent_commit_id UUID,              -- NULL for the very first commit
  snapshot         JSONB,             -- full file tree at this point in time
  hash             TEXT UNIQUE NOT NULL, -- SHA-256 of content + timestamp + authorId
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- PULL REQUESTS
-- ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pull_requests (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repo_id        UUID REFERENCES repositories(id),
  from_branch_id UUID REFERENCES branches(id),
  to_branch_id   UUID REFERENCES branches(id),
  title          TEXT NOT NULL,
  description    TEXT,
  status         TEXT DEFAULT 'open', -- 'open' | 'merged' | 'closed'
  merged_at      TIMESTAMPTZ,
  created_by     UUID REFERENCES users(id),
  created_at     TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────
-- PERFORMANCE INDEXES
-- ─────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_repo_owner      ON repositories(owner_id);
CREATE INDEX IF NOT EXISTS idx_commits_repo    ON commits(repo_id);
CREATE INDEX IF NOT EXISTS idx_commits_hash    ON commits(hash);
CREATE INDEX IF NOT EXISTS idx_branches_repo   ON branches(repo_id);
CREATE INDEX IF NOT EXISTS idx_prs_repo_status ON pull_requests(repo_id, status);
