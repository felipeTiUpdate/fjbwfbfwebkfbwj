/*
  # Add display order to members and directors

  1. Changes
    - Add display_order column to directors table
    - Add display_order column to team_members table
    - Add indexes for efficient ordering
*/

-- Add display_order to directors
ALTER TABLE directors ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 0;
CREATE INDEX IF NOT EXISTS directors_display_order_idx ON directors(display_order);

-- Add display_order to team_members
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 0;
CREATE INDEX IF NOT EXISTS team_members_display_order_idx ON team_members(display_order);

-- Initialize display_order based on existing order
DO $$
DECLARE
  r RECORD;
  counter INTEGER;
BEGIN
  -- Initialize directors order
  counter := 0;
  FOR r IN SELECT id FROM directors ORDER BY created_at
  LOOP
    UPDATE directors SET display_order = counter WHERE id = r.id;
    counter := counter + 1;
  END LOOP;

  -- Initialize team_members order
  counter := 0;
  FOR r IN SELECT id FROM team_members ORDER BY created_at
  LOOP
    UPDATE team_members SET display_order = counter WHERE id = r.id;
    counter := counter + 1;
  END LOOP;
END $$;