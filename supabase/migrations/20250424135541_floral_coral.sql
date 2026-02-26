/*
  # Add inventory management tables

  1. New Tables
    - `auvo_config` - Stores AUVO API configuration
      - `id` (uuid, primary key)
      - `api_key` (text, not null)
      - `api_token` (text, not null)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `inventory_items` - Stores inventory items from AUVO
      - `id` (uuid, primary key)
      - `auvo_id` (text, unique)
      - `name` (text, not null)
      - `identifier` (text, not null)
      - `assigned_to` (uuid, references team_members)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `last_sync` (timestamp)

  2. Security
    - Enable RLS
    - Add policies for authenticated users
*/

-- Create auvo_config table
CREATE TABLE IF NOT EXISTS auvo_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key text NOT NULL,
  api_token text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create inventory_items table
CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auvo_id text UNIQUE NOT NULL,
  name text NOT NULL,
  identifier text NOT NULL,
  assigned_to uuid REFERENCES team_members(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  last_sync timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE auvo_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Authenticated users can manage auvo_config"
  ON auvo_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can manage inventory_items"
  ON inventory_items
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create triggers
CREATE TRIGGER update_auvo_config_updated_at
  BEFORE UPDATE ON auvo_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_items_updated_at
  BEFORE UPDATE ON inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();