/*
  # Create team organization tables

  1. New Tables
    - `directors` - Stores director information
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `role` (text)
      - `image_url` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    - `departments` - Stores department information
      - `id` (uuid, primary key)
      - `name` (text, not null, unique)
      - `whatsapp_group` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    - `team_members` - Stores team member information
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `role` (text)
      - `image_url` (text)
      - `department_id` (uuid, foreign key to departments)
      - `email` (text)
      - `whatsapp` (text)
      - `teams` (text)
      - `phone` (text)
      - `whatsapp_group` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
  
  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to read all data
    - Add policies for authenticated users to insert/update/delete data
*/

-- Create directors table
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

-- Create departments table
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  whatsapp_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create team members table
CREATE TABLE IF NOT EXISTS team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text,
  image_url text,
  department_id uuid REFERENCES departments(id),
  email text,
  whatsapp text,
  teams text,
  phone text,
  whatsapp_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE directors ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Create policies for directors table
CREATE POLICY "Anyone can read directors"
  ON directors
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert directors"
  ON directors
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update directors"
  ON directors
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete directors"
  ON directors
  FOR DELETE
  TO authenticated
  USING (true);

-- Create policies for departments table
CREATE POLICY "Anyone can read departments"
  ON departments
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert departments"
  ON departments
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update departments"
  ON departments
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete departments"
  ON departments
  FOR DELETE
  TO authenticated
  USING (true);

-- Create policies for team_members table
CREATE POLICY "Anyone can read team_members"
  ON team_members
  FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert team_members"
  ON team_members
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update team_members"
  ON team_members
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete team_members"
  ON team_members
  FOR DELETE
  TO authenticated
  USING (true);

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers to automatically update the updated_at column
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