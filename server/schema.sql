-- Taj Chat PostgreSQL / Relational Database Schema
-- Ready for migration from the built-in FileDatabaseAdapter to PostgreSQL, Supabase, or Cloud SQL.

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY,
  username VARCHAR(32) UNIQUE NOT NULL,
  display_name VARCHAR(64) NOT NULL,
  phone VARCHAR(20) UNIQUE,
  secondary_phone VARCHAR(20) UNIQUE,
  phone_verified BOOLEAN NOT NULL DEFAULT FALSE,
  allow_find_by_phone BOOLEAN NOT NULL DEFAULT TRUE,
  bio VARCHAR(240) DEFAULT '',
  avatar_url TEXT DEFAULT '',
  avatar_color VARCHAR(16) NOT NULL,
  password_hash TEXT NOT NULL,
  password_updated_at TIMESTAMPTZ,
  is_directory_only BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_username ON users (LOWER(username));
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users (phone) WHERE phone IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_secondary_phone ON users (secondary_phone) WHERE secondary_phone IS NOT NULL;

CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY,
  type VARCHAR(16) NOT NULL CHECK (type IN ('direct', 'group', 'saved')),
  title VARCHAR(80) DEFAULT '',
  avatar_color VARCHAR(16) DEFAULT '#7C3AED',
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_participants (
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (chat_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_participants_user ON chat_participants (user_id);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY,
  chat_id UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(16) NOT NULL CHECK (type IN ('text', 'image', 'voice', 'call')),
  text TEXT DEFAULT '',
  media_url TEXT,
  media_mime VARCHAR(64),
  duration_sec INTEGER,
  call_type VARCHAR(16),
  call_status VARCHAR(16),
  reactions JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_by JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_chat_created ON messages (chat_id, created_at ASC);
