/*
  # Convenia integration support

  1. New Tables
    - convenia_config: stores API tokens (multiple accounts)

  2. team_members enhancements
    - Add level, employment_type, source and external_id columns to track Convenia metadata

  3. Security
    - Enable RLS and add policies for convenia_config
*/

-- Create update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create convenia_config table if it does not exist
CREATE TABLE IF NOT EXISTS convenia_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  token text NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE convenia_config ENABLE ROW LEVEL SECURITY;

-- Recreate policies safely
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'convenia_config'
      AND policyname = 'Authenticated users can manage convenia_config'
  ) THEN
    DROP POLICY "Authenticated users can manage convenia_config" ON convenia_config;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'convenia_config'
      AND policyname = 'Authenticated users can read convenia_config'
  ) THEN
    DROP POLICY "Authenticated users can read convenia_config" ON convenia_config;
  END IF;
END $$;

CREATE POLICY "Authenticated users can read convenia_config"
  ON convenia_config
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage convenia_config"
  ON convenia_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_convenia_config_updated_at ON convenia_config;
CREATE TRIGGER update_convenia_config_updated_at
  BEFORE UPDATE ON convenia_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Extend team_members with Convenia metadata
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS employment_type text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS external_id text;

CREATE INDEX IF NOT EXISTS team_members_external_id_idx ON team_members(external_id);

-- Insert initial Convenia tokens
INSERT INTO convenia_config (name, token, active) VALUES
  ('CLT', '00e33b83-c4cc-40aa-b72d-49c7161eb27c', true),
  ('PJ', 'fb43bf59-849a-4aba-9247-ac6d9a19e5c7', true)
ON CONFLICT DO NOTHING;
