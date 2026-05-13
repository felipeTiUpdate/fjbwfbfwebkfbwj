# Instruções para Completar a Integração Convenia

## 1. Aplicar a Migração no Supabase

Acesse o **SQL Editor** do seu projeto Supabase em:
https://rulxixkgjhmvqmpgvjuj.supabase.co

Execute o seguinte SQL:

```sql
-- Create convenia_config table if it does not exist
CREATE TABLE IF NOT EXISTS convenia_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  token text NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE convenia_config ENABLE ROW LEVEL SECURITY;

-- Recreate policies safely
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'convenia_config'
      AND policyname = 'Authenticated users can manage convenia_config'
  ) THEN
    DROP POLICY "Authenticated users can manage convenia_config" ON convenia_config;
  END IF;

  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'convenia_config'
      AND policyname = 'Authenticated users can read convenia_config'
  ) THEN
    DROP POLICY "Authenticated users can read convenia_config" ON convenia_config;
  END IF;
END $$;

CREATE POLICY "Authenticated users can read convenia_config"
  ON convenia_config
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can manage convenia_config"
  ON convenia_config
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_convenia_config_updated_at ON convenia_config;
CREATE TRIGGER update_convenia_config_updated_at
  BEFORE UPDATE ON convenia_config
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Extend team_members with Convenia metadata
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS employment_type text;
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';
ALTER TABLE team_members ADD COLUMN IF NOT EXISTS external_id text;

CREATE INDEX IF NOT EXISTS team_members_external_id_idx ON team_members(external_id);

-- Insert initial Convenia tokens
INSERT INTO convenia_config (name, token, active) VALUES
  ('CLT', '00e33b83-c4cc-40aa-b72d-49c7161eb27c', true),
  ('PJ', 'fb43bf59-849a-4aba-9247-ac6d9a19e5c7', true)
ON CONFLICT DO NOTHING;
```

## 2. Deploy da Edge Function

No terminal do Supabase, execute:

```bash
supabase functions deploy sync-convenia
```

Ou faça upload manual da função `supabase/functions/sync-convenia/index.ts` no painel do Supabase.

## 3. Testar a Sincronização

1. Faça login no site
2. Clique em "Integrações" (ícone de engrenagem)
3. Vá na aba "Convenia"
4. Clique em "Sincronizar Convenia"
5. Aguarde a sincronização completar

A sincronização irá:
- Buscar todos os colaboradores das duas contas (CLT e PJ)
- Extrair nome do campo "Representante Legal" (ou usar nome padrão)
- Mapear níveis: Operacional, Tático, Estratégico
- Criar departamentos automaticamente baseados nos setores da Convenia
- Salvar todos os dados no Supabase

## 4. Verificar os Dados

Após a sincronização, os colaboradores da Convenia aparecerão no site com:
- Setores vindos da Convenia como departamentos
- Níveis (Operacional/Tático/Estratégico) visíveis nas visualizações
- Tipo de vínculo (CLT/PJ)
- Source = 'convenia' para diferenciar de dados manuais

## Próximos Passos (Opcional)

Para melhorar ainda mais a visualização:
- Adaptar MonochromeBubbleView para agrupar por nível
- Adicionar filtros por tipo de vínculo (CLT/PJ)
- Mostrar badges de nível nos cards dos membros
