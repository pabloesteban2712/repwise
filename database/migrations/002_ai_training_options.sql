ALTER TABLE skills
  ADD COLUMN IF NOT EXISTS is_ai_generated boolean NOT NULL DEFAULT false;

UPDATE skills
SET active = false
WHERE slug IN ('python', 'sql');
