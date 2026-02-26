/*
  # Criação do Esquema Inicial com Verificações de Segurança

  1. Tabelas
    - directors (diretores)
    - departments (departamentos)
    - team_members (membros da equipe)

  2. Segurança
    - Habilitar RLS em todas as tabelas
    - Adicionar políticas para usuários autenticados
    - Adicionar políticas para acesso público

  3. Alterações
    - Adicionadas verificações de existência para todos os objetos
    - Tratamento seguro para triggers e funções existentes
*/

-- Criar tabelas se não existirem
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

CREATE TABLE IF NOT EXISTS departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  whatsapp_group text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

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
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Habilitar RLS se ainda não estiver habilitado
DO $$ 
BEGIN
  EXECUTE format('ALTER TABLE directors ENABLE ROW LEVEL SECURITY');
  EXECUTE format('ALTER TABLE departments ENABLE ROW LEVEL SECURITY');
  EXECUTE format('ALTER TABLE team_members ENABLE ROW LEVEL SECURITY');
EXCEPTION 
  WHEN others THEN NULL;
END $$;

-- Remover políticas existentes antes de criar novas
DO $$ 
BEGIN
  -- Políticas para diretores
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to directors" ON directors';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to manage directors" ON directors';
  
  -- Políticas para departamentos
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to departments" ON departments';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to manage departments" ON departments';
  
  -- Políticas para membros da equipe
  EXECUTE 'DROP POLICY IF EXISTS "Allow public read access to team_members" ON team_members';
  EXECUTE 'DROP POLICY IF EXISTS "Allow authenticated users to manage team_members" ON team_members';
END $$;

-- Criar políticas
CREATE POLICY "Allow public read access to directors"
  ON directors
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage directors"
  ON directors
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public read access to departments"
  ON departments
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage departments"
  ON departments
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public read access to team_members"
  ON team_members
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow authenticated users to manage team_members"
  ON team_members
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Criar ou substituir a função de atualização
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Verificar e criar triggers apenas se não existirem
DO $$
BEGIN
  -- Verificar e criar trigger para directors
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_directors_updated_at'
  ) THEN
    CREATE TRIGGER update_directors_updated_at
      BEFORE UPDATE ON directors
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Verificar e criar trigger para departments
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_departments_updated_at'
  ) THEN
    CREATE TRIGGER update_departments_updated_at
      BEFORE UPDATE ON departments
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;

  -- Verificar e criar trigger para team_members
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'update_team_members_updated_at'
  ) THEN
    CREATE TRIGGER update_team_members_updated_at
      BEFORE UPDATE ON team_members
      FOR EACH ROW
      EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;