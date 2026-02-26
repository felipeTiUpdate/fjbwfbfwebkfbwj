/*
  # Create Initial Schema with Safety Checks

  1. Tables
    - directors
    - departments
    - team_members

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
    - Add policies for public access

  3. Changes
    - Added existence checks for all objects
    - Safely handles existing triggers and functions
*/

-- Create tables if they don't exist
CREATE TABLE IF NOT EXISTS directors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text,
  image_url text,
  email text,
  whatsapp text,
  teams text,
  phone text,
  whatsapp_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  whatsapp_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text,
  image_url text,
  department_id uuid REFERENCES departments(id) ON DELETE CASCADE,
  email text,
  whatsapp text,
  teams text,
  phone text,
  whatsapp_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS if not already enabled
DO $$ 
BEGIN
  EXECUTE format('ALTER TABLE directors ENABLE ROW LEVEL SECURITY');
  EXECUTE format('ALTER TABLE departments ENABLE ROW LEVEL SECURITY');
  EXECUTE format('ALTER TABLE team_members ENABLE ROW LEVEL SECURITY');
EXCEPTION 
  WHEN others THEN NULL;
END $$;

-- Drop existing policies before creating new ones
DO $$ 
BEGIN
  -- Directors policies
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to directors" ON directors';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to manage directors" ON directors';
  
  -- Departments policies
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to departments" ON departments';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to manage departments" ON departments';
  
  -- Team members policies
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to team_members" ON team_members';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to manage team_members" ON team_members';
END $$;

-- Create policies
CREATE POLICY "Allow public read access to directors"
  ON directors
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage directors"
  ON directors
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public read access to departments"
  ON departments
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage departments"
  ON departments
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public read access to team_members"
  ON team_members
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage team_members"
  ON team_members
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create or replace the updated_at function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing triggers before creating new ones
DO $$ 
BEGIN
  EXECUTE 'DROP TRIGGER IF EXISTS update_directors_updated_at ON directors';
  EXECUTE 'DROP TRIGGER IF EXISTS update_departments_updated_at ON departments';
  EXECUTE 'DROP TRIGGER IF EXISTS update_team_members_updated_at ON team_members';
END $$;

-- Create triggers
CREATE TRIGGER update_directors_updated_at
  BEFORE UPDATE ON directors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_departments_updated_at
  BEFORE UPDATE ON departments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_team_members_updated_at
  BEFORE UPDATE ON team_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();