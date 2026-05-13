-- Execute este script completo no SQL Editor do Supabase
-- https://supabase.com/dashboard/project/rulxixkgjhmvqmpgvjuj/sql

-- 1. Criar função update_updated_at_column se não existir
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 2. Criar a tabela convenia_config
CREATE TABLE IF NOT EXISTS convenia_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  token text NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. Habilitar RLS
ALTER TABLE convenia_config ENABLE ROW LEVEL SECURITY;

-- 4. Remover políticas antigas se existirem
DROP POLICY IF EXISTS "Authenticated users can manage convenia_config" ON convenia_config;
DROP POLICY IF EXISTS "Authenticated users can read convenia_config" ON convenia_config;

-- 5. Criar políticas
CREATE POLICY "Authenticated users can read convenia_config"
  ON convenia_config FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can manage convenia_config"
  ON convenia_config FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- 6. Trigger para updated_at
DROP TRIGGER IF EXISTS update_convenia_config_updated_at ON convenia_config;
CREATE TRIGGER update_convenia_config_updated_at
  BEFORE UPDATE ON convenia_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 7. Adicionar colunas em team_members
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS employment_type text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS external_id text;

-- 8. Criar índice
CREATE INDEX IF NOT EXISTS team_members_external_id_idx ON team_members(external_id);

-- 9. Inserir tokens iniciais
INSERT INTO convenia_config (name, token, active) VALUES
  ('CLT', '00e33b83-c4cc-40aa-b72d-49c7161eb27c', true),
  ('PJ', 'fb43bf59-849a-4aba-9247-ac6d9a19e5c7', true)
ON CONFLICT DO NOTHING;

-- 10. Verificar se tudo foi criado
SELECT 'Migração aplicada com sucesso!' as status;
SELECT COUNT(*) as total_tokens FROM convenia_config;
