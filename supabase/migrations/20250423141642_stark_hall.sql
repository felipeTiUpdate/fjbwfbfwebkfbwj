/*
  # Add assets table for storing images and logos

  1. New Tables
    - `assets` - Stores application assets like logos and icons
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `url` (text, not null)
      - `type` (text, not null)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS
    - Add policies for public read access
    - Add policies for authenticated users to manage assets
*/

CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text NOT NULL,
  type text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Public users can view assets"
  ON assets
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage assets"
  ON assets
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Insert initial assets
INSERT INTO assets (name, url, type) VALUES
('logo', 'https://raw.githubusercontent.com/willianmarbr/marbr/main/src/assets/logo.png', 'logo'),
('instagram', 'https://raw.githubusercontent.com/willianmarbr/marbr/main/src/assets/instagram.png', 'social'),
('facebook', 'https://raw.githubusercontent.com/willianmarbr/marbr/main/src/assets/facebook.png', 'social'),
('linkedin', 'https://raw.githubusercontent.com/willianmarbr/marbr/main/src/assets/linkedin.png', 'social')
ON CONFLICT DO NOTHING;