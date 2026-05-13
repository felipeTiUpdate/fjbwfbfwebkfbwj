-- LIMPEZA DE DADOS DUPLICADOS E REORGANIZAÇÃO
-- Execute este script no SQL Editor do Supabase para limpar a bagunça

-- 1. Remover todos os registros duplicados do Convenia
DELETE FROM team_members WHERE source = 'convenia';

-- 2. Remover departamentos duplicados criados pelo Convenia
-- (mantendo apenas os departamentos originais)
DELETE FROM departments 
WHERE name IN (
    'Tecnologia', 'Technology', 'Informatica'
) AND id NOT IN (
    SELECT MIN(id) 
    FROM departments 
    WHERE name IN ('TI', 'Tecnologia', 'Technology', 'Informatica')
    GROUP BY COALESCE(NULLIF(name, 'TI'), 'TI')
);

-- 3. Padronizar nome do departamento TI para manter consistência
UPDATE departments 
SET name = 'TI' 
WHERE name IN ('Tecnologia', 'Technology', 'Informatica');

-- 4. Verificar departamentos atuais
SELECT 
    id,
    name,
    display_order,
    created_at
FROM departments 
ORDER BY display_order, name;

-- 5. Verificar team members atuais (apenas manuais)
SELECT 
    id,
    name,
    role,
    department_id,
    d.name as department_name,
    source,
    created_at
FROM team_members tm
LEFT JOIN departments d ON tm.department_id = d.id
ORDER BY tm.created_at;
