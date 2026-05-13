/*
  # Add inventory management tables

    - `inventory_items` - Stores inventory items
      - `id` (uuid, primary key)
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

-- Create inventory_items table
CREATE TABLE IF NOT EXISTS inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  identifier text NOT NULL,
  assigned_to uuid REFERENCES team_members(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  last_sync timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Authenticated users can manage inventory_items"
  ON inventory_items
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create triggers
CREATE TRIGGER update_inventory_items_updated_at
  BEFORE UPDATE ON inventory_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();