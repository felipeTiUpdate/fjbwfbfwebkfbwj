/*
  # Update assets table with Mar Brasil assets

  1. Changes
    - Add unique constraint on assets name
    - Update existing assets with new URLs
    - Insert new assets if they don't exist
*/

-- Add unique constraint to name column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'assets_name_key'
  ) THEN
    ALTER TABLE assets ADD CONSTRAINT assets_name_key UNIQUE (name);
  END IF;
END $$;

-- Insert or update assets
INSERT INTO assets (name, url, type)
VALUES 
  ('logo', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/logo-mar-brasil.png', 'logo'),
  ('instagram', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/instagram-icon.png', 'social'),
  ('facebook', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/facebook-icon.png', 'social'),
  ('linkedin', 'https://marbrasil.ind.br/wp-content/uploads/2024/03/linkedin-icon.png', 'social')
ON CONFLICT (name) 
DO UPDATE SET 
  url = EXCLUDED.url,
  type = EXCLUDED.type,
  updated_at = now();