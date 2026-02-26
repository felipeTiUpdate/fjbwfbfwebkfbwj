/*
  # Add display_order column to departments table

  1. Changes
    - Add display_order column to departments table
    - Set initial display_order values based on existing order
*/

-- Add display_order column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'departments' AND column_name = 'display_order'
  ) THEN
    ALTER TABLE departments ADD COLUMN display_order integer DEFAULT 0;
  END IF;
END $$;

-- Update existing departments with sequential display_order
WITH numbered_departments AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY created_at) - 1 as row_num
  FROM departments
)
UPDATE departments
SET display_order = numbered_departments.row_num
FROM numbered_departments
WHERE departments.id = numbered_departments.id;