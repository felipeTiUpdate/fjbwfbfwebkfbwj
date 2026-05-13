-- Script para configurar tokens Convenia diretamente no banco
-- Execute este script no SQL Editor do Supabase

-- Inserir os dois tokens fornecidos
INSERT INTO convenia_config (name, token, active) VALUES
  ('CLT', '00e33b83-c4cc-40aa-b72d-49c7161eb27c', true),
  ('PJ', 'fb43bf59-849a-4aba-9247-ac6d9a19e5c7', true)
ON CONFLICT DO NOTHING;
