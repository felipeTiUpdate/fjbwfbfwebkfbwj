  import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey'
};

const API_BASE_URL = 'https://public-api.convenia.com.br/api/v3';
const PHOTO_CSV_URL = 'https://res.cloudinary.com/dabtrx6c6/raw/upload/v1772894221/links_fotos_cvehh3.csv';
const CLOUDINARY_BASE_URL = 'https://res.cloudinary.com/dabtrx6c6/image/upload';
const PHOTO_FOLDER = 'aniversariantes';

const PAGE_SIZE = 100;
const PAGE_DELAY_MS = 1500; // Intervalo maior entre chamadas de lista
const DETAIL_DELAY_MS = 2000; // ~1 req a cada 2s para evitar 429
const DETAIL_RETRY_LIMIT = 3;
const MAX_RETRIES = 5;
const RETRY_BASE_DELAY_MS = 2000;

type ConveniaListResponse = {
  data?: Array<{ id: string }>;
  next_page_url?: string | null;
};

type ConveniaDetailResponse = {
  data?: any;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const fetchJson = async (url: string, token: string) => {
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    const response = await fetch(url, {
      headers: {
        token
      }
    });

    if (response.ok) {
      return response.json();
    }

    const text = await response.text();

    if (response.status === 429 || response.status >= 500) {
      const backoff = RETRY_BASE_DELAY_MS * attempt;
      console.warn(
        `Convenia API ${response.status} (tentativa ${attempt}). Aguardando ${backoff}ms...`
      );
      await wait(backoff);
      continue;
    }

    throw new Error(`Convenia API error ${response.status}: ${text}`);
  }

  throw new Error('Convenia API error: limite de tentativas excedido');
};

const fetchAllEmployees = async (token: string) => {
  let page = 1;
  const ids: string[] = [];

  while (true) {
    const url = `${API_BASE_URL}/employees?page=${page}&per_page=${PAGE_SIZE}`;
    const data: ConveniaListResponse = await fetchJson(url, token);

    if (!data?.data || data.data.length === 0) {
      break;
    }

    return chunks;
  };

  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL');
      const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

      if (!supabaseUrl || !serviceRoleKey) {
        throw new Error('Supabase environment variables are not configured');
      }

      const supabaseClient = createClient(supabaseUrl, serviceRoleKey);

      // Buscar tokens ativos
      const { data: tokens, error: tokensError } = await supabaseClient
        .from('convenia_config')
        .select('id, name, token')
        .eq('active', true);

      if (tokensError) throw tokensError;

      if (!tokens || tokens.length === 0) {
        return new Response(
          JSON.stringify({ message: 'Nenhum token Convenia ativo encontrado.' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Buscar departamentos existentes PRIMEIRO
      const { data: existingDepartments, error: departmentsError } = await supabaseClient
        .from('departments')
        .select('id, name, display_order')
        .order('display_order', { ascending: true });

      if (departmentsError) throw departmentsError;

      const departmentMap = new Map<string, string>();
      const currentDepartmentCount = existingDepartments?.length ?? 0;

      existingDepartments?.forEach((dept: any) => {
        if (dept.name && dept.id) {
          departmentMap.set(dept.name, dept.id);
        }
      });

      const photoMap = await buildPhotoMap();

      const membersMap = new Map<string, ReturnType<typeof mapEmployee>>();

      for (const credential of tokens) {
        const employeeIds = await fetchAllEmployees(credential.token);

        for (const employeeId of employeeIds) {
          let attempts = 0;
          let detail;

          while (attempts < DETAIL_RETRY_LIMIT) {
            try {
              detail = await fetchEmployeeDetail(credential.token, employeeId);
              break;
            } catch (error) {
              attempts++;
              await wait(DETAIL_DELAY_MS * attempts * 2); // Increased delay
            }
          }

          if (!detail) {
            console.error(`Failed to fetch employee detail for ${employeeId} after ${DETAIL_RETRY_LIMIT} attempts`);
            continue;
          }

          const mapped = mapEmployee(detail, departmentMap, photoMap);

          if (mapped) {
            // Se o nível ou emprego não vier, aproveita o nome do token (CLT/PJ) como fallback
            if (!mapped.employment_type && credential.name) {
              mapped.employment_type = credential.name;
            }

            membersMap.set(mapped.id, mapped);
          }
        }
      }

      const members = Array.from(membersMap.values());

      if (members.length === 0) {
        return new Response(
          JSON.stringify({ message: 'Nenhum colaborador retornado da Convenia.' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Criar departamentos que não existem
      const uniqueDepartments = Array.from(new Set(members.map((member) => {
        const dept = member as any;
        // Get department name from the original mapping before conversion
        return dept.departmentName || 'Sem Departamento';
      })));
      const missingDepartments = uniqueDepartments.filter((dept) => !departmentMap.has(dept));

      if (missingDepartments.length > 0) {
        const inserts = missingDepartments.map((name, index) => ({
          name,
          display_order: currentDepartmentCount + index
        }));

        const { data: insertedDepartments, error: insertDeptError } = await supabaseClient
          .from('departments')
          .insert(inserts)
          .select('id, name');

        if (insertDeptError) throw insertDeptError;

        insertedDepartments?.forEach((dept: any) => {
          if (dept.name && dept.id) {
            departmentMap.set(dept.name, dept.id);
          }
        });

        // Atualizar department_id para os membros com departamentos recém-criados
        for (const member of members) {
          const memberWithDept = member as any;
          if (memberWithDept.departmentName) {
            memberWithDept.department_id = departmentMap.get(memberWithDept.departmentName) || null;
          }
        }
      }

      // Remover membros antigos sincronizados pela Convenia APENAS
      const chunkSize = 100;
      const chunks = chunkArray(members, chunkSize);

      for (const chunk of chunks) {
        const { error: deleteMembersError } = await supabaseClient
          .from('team_members')
          .delete()
          .eq('source', 'convenia'); // Deletar apenas registros do Convenia

        if (deleteMembersError) throw deleteMembersError;

        await wait(PAGE_DELAY_MS * 2); // Increased delay
      }

      // Preparar membros para inserção (remover departmentName que não existe na tabela)
      const membersForInsert = members.map((member: any) => {
        const { departmentName, ...memberForDb } = member;
        return memberForDb;
      });

      // Inserir membros novos
      const insertChunks = chunkArray(membersForInsert, chunkSize);
      for (const chunk of insertChunks) {
        const { error: insertMembersError } = await supabaseClient
          .from('team_members')
          .insert(chunk);

        if (insertMembersError) throw insertMembersError;

        await wait(PAGE_DELAY_MS * 2); // Increased delay
      }

      return new Response(
        JSON.stringify({
          success: true,
          count: members.length,
          message: `${members.length} colaboradores sincronizados com sucesso`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } catch (error) {
      console.error('Erro na sync-convenia:', error);
      return new Response(
        JSON.stringify({ error: (error as Error).message || 'Erro desconhecido ao sincronizar Convenia' }),
        {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
  });