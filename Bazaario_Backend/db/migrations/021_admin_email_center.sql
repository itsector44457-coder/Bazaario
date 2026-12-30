-- Migration 021: Super Admin Email Center
-- 1) admin_email_settings — Super Admin apni email ID (connect@bazaario.online) yahin se connect kar sakta hai.
--    Password hamesha encrypted (AES-256-GCM) store hota hai, plain kabhi nahi.
-- 2) admin_email_logs — Super Admin ne kis shop/user ko, kab, kaunsa template bheja — poora history.

CREATE TABLE IF NOT EXISTS admin_email_settings (
  id                    SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  smtp_host             VARCHAR(255),
  smtp_port             INT NOT NULL DEFAULT 465,
  smtp_secure           BOOLEAN NOT NULL DEFAULT true,
  smtp_user             VARCHAR(255),
  smtp_pass_encrypted   TEXT,
  from_name             VARCHAR(120) NOT NULL DEFAULT 'Bazaario',
  from_address          VARCHAR(255) NOT NULL DEFAULT 'connect@bazaario.online',
  reply_to              VARCHAR(255) NOT NULL DEFAULT 'connect@bazaario.online',
  is_enabled            BOOLEAN NOT NULL DEFAULT true,
  updated_by            UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_email_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id         UUID REFERENCES shops(id) ON DELETE SET NULL,
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  recipient_email VARCHAR(255) NOT NULL,
  recipient_name  VARCHAR(255),
  template_id     VARCHAR(80),
  subject         VARCHAR(512),
  status          VARCHAR(20) NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'failed', 'test')),
  error_message   TEXT,
  sender_email    VARCHAR(255),
  sent_by         UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_email_logs_shop_id      ON admin_email_logs (shop_id);
CREATE INDEX IF NOT EXISTS idx_admin_email_logs_created_at   ON admin_email_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_email_logs_recipient    ON admin_email_logs (recipient_email);
