/*
  # Add sub-departments support

  1. New Tables
    - `sub_departments` - Stores sub-departments for Operational department
      - `id` (uuid, primary key)
      - `name` (text, not null)
      - `parent_department_id` (uuid, references departments)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `display_order` (integer)

    - `sub_department_members` - Stores members of sub-departments
      - `id` (uuid, primary key)
      - `sub_department_id` (uuid, references sub_departments)
      - `member_id` (uuid, references team_members)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `display_order` (integer)

  2. Security
    - Enable RLS
    - Add policies for authenticated users
*/

-- Create sub_departments table
CREATE TABLE IF NOT EXISTS sub_departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  parent_department_id uuid REFERENCES departments(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  display_order integer DEFAULT 0,
  UNIQUE(name, parent_department_id)
);

-- Create sub_department_members table
CREATE TABLE IF NOT EXISTS sub_department_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sub_department_id uuid REFERENCES sub_departments(id) ON DELETE CASCADE,
  member_id uuid REFERENCES team_members(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  display_order integer DEFAULT 0,
  UNIQUE(sub_department_id, member_id)
);

-- Enable RLS
ALTER TABLE sub_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE sub_department_members ENABLE ROW LEVEL SECURITY;

-- Create policies for sub_departments
CREATE POLICY "Authenticated users can manage sub_departments"
  ON sub_departments
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public users can view sub_departments"
  ON sub_departments
  FOR SELECT
  TO public
  USING (true);

-- Create policies for sub_department_members
CREATE POLICY "Authenticated users can manage sub_department_members"
  ON sub_department_members
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public users can view sub_department_members"
  ON sub_department_members
  FOR SELECT
  TO public
  USING (true);

-- Create triggers for updated_at
CREATE TRIGGER update_sub_departments_updated_at
  BEFORE UPDATE ON sub_departments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sub_department_members_updated_at
  BEFORE UPDATE ON sub_department_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();