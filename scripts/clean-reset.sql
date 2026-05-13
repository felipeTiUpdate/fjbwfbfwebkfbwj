-- LIMPEZA COMPLETA E RESET TOTAL
-- Execute este script no SQL Editor do Supabase para limpar TUDO e recomeçar

-- 1. Deletar TODOS os team_members (manuais + convenia)
DELETE FROM team_members;

-- 2. Deletar TODOS os departamentos (vamos recriar do zero)
DELETE FROM departments;

-- 3. Resetar sequências se houver
-- (Se estiver usando UUID, não precisa, mas fica como referência)
-- ALTER SEQUENCE team_members_id_seq RESTART WITH 1;
-- ALTER SEQUENCE departments_id_seq RESTART WITH 1;

-- 4. Verificar que está tudo limpo
SELECT 'team_members' as table_name, COUNT(*) as count FROM team_members
UNION ALL
SELECT 'departments' as table_name, COUNT(*) as count FROM departments
UNION ALL
SELECT 'convenia_config' as table_name, COUNT(*) as count FROM convenia_config;

-- 5. Manter apenas tokens Convenia (não deletar convenia_config)
SELECT * FROM convenia_config;

-- AGORA RODE A FUNÇÃO sync-convenia PARA POVOAR TUDO DO ZERO
