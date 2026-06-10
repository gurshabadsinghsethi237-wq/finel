-- ─── Admin Users Table for Authentication ───────────────────────────────
-- Stores a single admin user for the platform.
-- The password is stored in plain text for simplicity per request,
-- but access to the table is restricted via RLS. Verification is
-- done securely via the RPC function below.

CREATE TABLE IF NOT EXISTS admin_users (
  username TEXT PRIMARY KEY,
  password TEXT NOT NULL
);

-- Insert the default admin credentials
INSERT INTO admin_users (username, password)
VALUES ('admin', 'finelai_secure_2026')
ON CONFLICT (username) DO UPDATE SET password = EXCLUDED.password;

-- Enable RLS and deny direct read/write access to everyone
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- ─── Secure Verification RPC ─────────────────────────────────────────────
-- This function can be called by the anon key to verify credentials
-- without exposing the table contents.
CREATE OR REPLACE FUNCTION verify_admin_login(p_username TEXT, p_password TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  is_valid BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM admin_users
    WHERE username = p_username AND password = p_password
  ) INTO is_valid;
  
  RETURN is_valid;
END;
$$;
