/*
  # Configurar bucket para logos e imagens corporativas

  1. Storage
    - Criar bucket 'logos' para armazenar logos e imagens corporativas
    - Configurar políticas de acesso público para leitura
    - Configurar políticas de escrita para usuários autenticados
*/

-- Criar bucket para logos
INSERT INTO storage.buckets (id, name, public)
VALUES ('logos', 'logos', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de acesso ao storage
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Logos são publicamente acessíveis'
  ) THEN
    CREATE POLICY "Logos são publicamente acessíveis"
      ON storage.objects
      FOR SELECT
      USING (bucket_id = 'logos');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Usuários autenticados podem fazer upload de logos'
  ) THEN
    CREATE POLICY "Usuários autenticados podem fazer upload de logos"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'logos');
  END IF;
END $$;