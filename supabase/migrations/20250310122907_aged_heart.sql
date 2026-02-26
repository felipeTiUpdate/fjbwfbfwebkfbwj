/*
  # Create RLS Policies for Team Management

  1. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage data
    - Add policies for public users to read data

  2. Changes
    - Add RLS policies for directors table
    - Add RLS policies for departments table
    - Add RLS policies for team_members table
*/

-- Enable RLS on all tables
ALTER TABLE directors ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;

-- Directors table policies
CREATE POLICY "Public users can view directors"
  ON directors
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage directors"
  ON directors
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Departments table policies
CREATE POLICY "Public users can view departments"
  ON departments
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage departments"
  ON departments
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Team members table policies
CREATE POLICY "Public users can view team members"
  ON team_members
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can manage team members"
  ON team_members
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);