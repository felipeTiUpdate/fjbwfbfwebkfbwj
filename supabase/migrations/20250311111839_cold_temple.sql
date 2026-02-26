/*
  # Add display_order to departments table

  1. Changes
    - Add display_order column to departments table
    - Set initial display_order values based on existing order
    - Ensure Financeiro department has correct order position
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
WITH department_order AS (
  SELECT 
    id,
    name,
    CASE
      WHEN name = 'Financeiro' THEN 3  -- Financeiro fixed position
      WHEN name = 'Operacional' THEN 4  -- Operacional after Financeiro
      ELSE ROW_NUMBER() OVER (
        ORDER BY 
          CASE 
            WHEN name = 'Financeiro' THEN 2
            WHEN name = 'Operacional' THEN 3
            ELSE 1 
          END,
          name
      )
    END as new_order
  FROM departments
)
UPDATE departments
SET display_order = department_order.new_order
FROM department_order
WHERE departments.id = department_order.id;