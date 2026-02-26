/*
  # Update assets table with Mar Brasil images

  1. Changes
    - Add unique constraint to name column
    - Insert or update logo and social media icons
    - Add proper error handling
*/

-- First ensure the assets table exists
CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text NOT NULL,
  type text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Add unique constraint to name column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'assets_name_key' 
    AND conrelid = 'assets'::regclass
  ) THEN
    ALTER TABLE assets ADD CONSTRAINT assets_name_key UNIQUE (name);
  END IF;
END $$;

-- Delete existing records to avoid conflicts
DELETE FROM assets WHERE name IN ('logo', 'instagram', 'facebook', 'linkedin');

-- Insert new records
INSERT INTO assets (name, url, type)
VALUES 
  ('logo', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/logo-mar-brasil.png', 'logo'),
  ('instagram', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/instagram-icon.png', 'social'),
  ('facebook', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/facebook-icon.png', 'social'),
  ('linkedin', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/linkedin-icon.png', 'social');