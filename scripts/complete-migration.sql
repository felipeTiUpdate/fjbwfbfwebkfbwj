-- MIGRAÇÃO COMPLETA PARA SUPABASE
-- Execute este script completo no SQL Editor do Supabase
-- https://supabase.com/dashboard/project/rulxixkgjhmvqmpgvjuj/sql

-- ============================================
-- PARTE 1: CRIAR TABELAS PRINCIPAIS
-- ============================================

-- Criar tabela de diretores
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
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de departamentos
CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  whatsapp_group text,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar tabela de membros da equipe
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
  display_order integer DEFAULT 0,
  level text,
  employment_type text,
  source text DEFAULT 'manual',
  external_id text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Criar índice para external_id
CREATE INDEX IF NOT EXISTS team_members_external_id_idx ON team_members(external_id);

-- ============================================
-- PARTE 2: CRIAR TABELA CONVENIA
-- ============================================

-- Criar tabela de configuração Convenia
CREATE TABLE IF NOT EXISTS convenia_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  token text NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- PARTE 3: HABILITAR RLS
-- ============================================

ALTER TABLE directors ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE convenia_config ENABLE ROW LEVEL SECURITY;

-- ============================================
-- PARTE 4: CRIAR POLÍTICAS
-- ============================================

-- Políticas para directors
DROP POLICY IF EXISTS "Allow public read access to directors" ON directors;
DROP POLICY IF EXISTS "Allow authenticated users to manage directors" ON directors;

CREATE POLICY "Allow public read access to directors"
  ON directors FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to manage directors"
  ON directors FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Políticas para departments
DROP POLICY IF EXISTS "Allow public read access to departments" ON departments;
DROP POLICY IF EXISTS "Allow authenticated users to manage departments" ON departments;

CREATE POLICY "Allow public read access to departments"
  ON departments FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to manage departments"
  ON departments FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Políticas para team_members
DROP POLICY IF EXISTS "Allow public read access to team_members" ON team_members;
DROP POLICY IF EXISTS "Allow authenticated users to manage team_members" ON team_members;

CREATE POLICY "Allow public read access to team_members"
  ON team_members FOR SELECT TO public USING (true);

CREATE POLICY "Allow authenticated users to manage team_members"
  ON team_members FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Políticas para convenia_config
DROP POLICY IF EXISTS "Authenticated users can read convenia_config" ON convenia_config;
DROP POLICY IF EXISTS "Authenticated users can manage convenia_config" ON convenia_config;

CREATE POLICY "Authenticated users can read convenia_config"
  ON convenia_config FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can manage convenia_config"
  ON convenia_config FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ============================================
-- PARTE 5: CRIAR FUNÇÃO E TRIGGERS
-- ============================================

-- Criar função de atualização
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers para directors
DROP TRIGGER IF EXISTS update_directors_updated_at ON directors;
CREATE TRIGGER update_directors_updated_at
  BEFORE UPDATE ON directors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Triggers para departments
DROP TRIGGER IF EXISTS update_departments_updated_at ON departments;
CREATE TRIGGER update_departments_updated_at
  BEFORE UPDATE ON departments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Triggers para team_members
DROP TRIGGER IF EXISTS update_team_members_updated_at ON team_members;
CREATE TRIGGER update_team_members_updated_at
  BEFORE UPDATE ON team_members
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Triggers para convenia_config
DROP TRIGGER IF EXISTS update_convenia_config_updated_at ON convenia_config;
CREATE TRIGGER update_convenia_config_updated_at
  BEFORE UPDATE ON convenia_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- PARTE 6: INSERIR TOKENS CONVENIA
-- ============================================

INSERT INTO convenia_config (name, token, active) VALUES
  ('CLT', '00e33b83-c4cc-40aa-b72d-49c7161eb27c', true),
  ('PJ', 'fb43bf59-849a-4aba-9247-ac6d9a19e5c7', true)
ON CONFLICT DO NOTHING;

-- ============================================
-- PARTE 7: VERIFICAÇÃO
-- ============================================

SELECT 'Migração completa aplicada com sucesso!' as status;
SELECT 'Tabelas criadas:' as info;
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('directors', 'departments', 'team_members', 'convenia_config');

SELECT 'Tokens Convenia cadastrados:' as info;
SELECT name, active FROM convenia_config;
