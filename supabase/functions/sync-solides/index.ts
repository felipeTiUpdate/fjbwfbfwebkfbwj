import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Function to format date from DD/MM/YYYY to YYYY-MM-DD
function formatDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  
  // Check if the date is already in ISO format
  if (dateStr.includes('-')) return dateStr;
  
  try {
    const [day, month, year] = dateStr.split('/');
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  } catch (error) {
    console.error('Error formatting date:', dateStr);
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { token } = await req.json();

    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Token não fornecido' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Configuração da API Solides
    const API_URL = "https://app.solides.com/pt-BR/api/v1/colaboradores";
    const headers = {
      "Authorization": `Token token=${token}`,
      "Accept": "application/json",
      "Content-Type": "application/json"
    };

    // Buscar colaboradores da Solides
    const colaboradores = [];
    let page = 1;
    const pageSize = 100;

    while (true) {
      const params = new URLSearchParams({
        status: "todos",
        page: page.toString(),
        page_size: pageSize.toString()
      });

      const response = await fetch(`${API_URL}?${params}`, { 
        headers,
        method: 'GET'
      });

      if (!response.ok) {
        throw new Error(`Erro na API Solides: ${response.status}`);
      }

      const data = await response.json();
      if (!data || data.length === 0) break;

      colaboradores.push(...data);
      if (data.length < pageSize) break;

      page++;
    }

    // Criar cliente Supabase
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Salvar colaboradores no Supabase
    const { error } = await supabaseClient
      .from('solides_employees')
      .upsert(
        colaboradores.map(c => ({
          solides_id: c.id.toString(),
          name: c.name,
          id_number: c.idNumber,
          email: c.email,
          birth_date: formatDate(c.birthDate),
          education: c.education,
          registration: c.registration,
          gender: c.gender,
          date_admission: formatDate(c.dateAdmission),
          date_dismissal: formatDate(c.dateDismissal),
          reason_dismissal: c.reasonDismissal,
          active: c.active,
          ethnicity: c.ethnicity,
          work_shift: c.workShift,
          type_contract: c.typeContract,
          senior_id: c.senior?.id,
          senior_name: c.senior?.name,
          department_id: c.department?.id,
          department_name: c.department?.name,
          position_id: c.position?.id,
          position_name: c.position?.name,
          position_minimum_wage: c.position?.minimumWage,
          unity_id: c.unity?.id,
          unity_name: c.unity?.name,
          position_brief_description: c.position?.briefDescription,
          position_activities: c.position?.activities,
          last_sync: new Date().toISOString()
        })),
        { onConflict: 'solides_id' }
      );

    if (error) throw error;

    return new Response(
      JSON.stringify({ 
        success: true,
        count: colaboradores.length,
        message: `${colaboradores.length} colaboradores sincronizados com sucesso`
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Erro:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});