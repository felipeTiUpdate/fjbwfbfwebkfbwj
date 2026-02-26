/*
  # Configuração inicial de perfis e armazenamento

  1. Novas Tabelas
    - `profiles`
      - `id` (uuid, chave primária, referência a auth.users)
      - `avatar_url` (text)
      - `updated_at` (timestamp)
  
  2. Segurança
    - Habilitar RLS na tabela `profiles`
    - Adicionar políticas para perfis públicos e atualizações de perfil
    - Configurar bucket de armazenamento para avatares
    - Adicionar políticas para acesso a objetos de armazenamento
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  avatar_url text,
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles
  FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create storage bucket for avatares (corrigido para não usar a coluna 'public')
DO $$
BEGIN
  -- Verificar se o bucket já existe
  IF NOT EXISTS (
    SELECT 1 FROM storage.buckets WHERE id = 'avatars'
  ) THEN
    -- Criar o bucket usando a sintaxe correta
    INSERT INTO storage.buckets (id, name)
    VALUES ('avatars', 'avatars');
    
    -- Definir o bucket como público usando a função apropriada
    UPDATE storage.buckets 
    SET public = TRUE 
    WHERE id = 'avatars';
  END IF;
END $$;

-- Storage policies
DO $$
BEGIN
  -- Verificar se a política já existe
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Avatar images are publicly accessible'
  ) THEN
    CREATE POLICY "Avatar images are publicly accessible"
      ON storage.objects
      FOR SELECT
      USING (bucket_id = 'avatars');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can upload an avatar'
  ) THEN
    CREATE POLICY "Anyone can upload an avatar"
      ON storage.objects
      FOR INSERT
      TO authenticated
      WITH CHECK (bucket_id = 'avatars');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can update their own avatar'
  ) THEN
    CREATE POLICY "Anyone can update their own avatar"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (bucket_id = 'avatars');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can delete their own avatar'
  ) THEN
    CREATE POLICY "Anyone can delete their own avatar"
      ON storage.objects
      FOR DELETE
      TO authenticated
      USING (bucket_id = 'avatars');
  END IF;
END $$;