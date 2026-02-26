/*
  # Create Solides integration tables

  1. New Tables
    - solides_config: Stores API configuration
    - solides_employees: Stores employee data from Solides
  
  2. Security
    - Enable RLS
    - Add policies for authenticated users
*/

-- Create solides_config table
CREATE TABLE IF NOT EXISTS solides_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create solides_employees table
CREATE TABLE IF NOT EXISTS solides_employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  solides_id text NOT NULL UNIQUE,
  name text NOT NULL,
  id_number text,
  email text,
  birth_date date,
  education text,
  registration text,
  gender text,
  date_admission date,
  date_dismissal date,
  reason_dismissal text,
  active boolean DEFAULT true,
  ethnicity text,
  work_shift text,
  type_contract text,
  senior_id text,
  senior_name text,
  department_id text,
  department_name text,
  position_id text,
  position_name text,
  position_minimum_wage numeric,
  unity_id text,
  unity_name text,
  position_brief_description text,
  position_activities text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  last_sync timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE solides_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE solides_employees ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$ 
BEGIN
  DROP POLICY IF EXISTS "Authenticated users can manage solides_config" ON solides_config;
  DROP POLICY IF EXISTS "Authenticated users can manage solides_employees" ON solides_employees;
EXCEPTION
  WHEN undefined_object THEN NULL;
END $$;

-- Create policies
CREATE POLICY "Authenticated users can manage solides_config"
  ON solides_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can manage solides_employees"
  ON solides_employees
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS update_solides_config_updated_at ON solides_config;
DROP TRIGGER IF EXISTS update_solides_employees_updated_at ON solides_employees;

-- Create triggers
CREATE TRIGGER update_solides_config_updated_at
  BEFORE UPDATE ON solides_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_solides_employees_updated_at
  BEFORE UPDATE ON solides_employees
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();