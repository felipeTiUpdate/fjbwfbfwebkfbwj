import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { apiKey, apiToken } = await req.json();

    if (!apiKey || !apiToken) {
      return new Response(
        JSON.stringify({ error: 'API Key e Token são obrigatórios' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Configuração da API AUVO
    const API_URL = "https://api.auvo.com.br/v2";
    
    // Autenticação
    const loginUrl = `${API_URL}/login/?apiKey=${apiKey}&apiToken=${apiToken}`;
    const loginResponse = await fetch(loginUrl);
    
    if (!loginResponse.ok) {
      throw new Error(`Erro na autenticação AUVO: ${loginResponse.status}`);
    }

    const loginData = await loginResponse.json();
    if (!loginData.result?.authenticated) {
      throw new Error('Falha na autenticação AUVO');
    }

    const accessToken = loginData.result.accessToken;

    // Buscar equipamentos
    const equipamentos = [];
    let page = 1;
    const pageSize = 100;

    while (true) {
      const url = `${API_URL}/equipments?page=${page}&pageSize=${pageSize}`;
      const response = await fetch(url, {
        headers: {
          "Authorization": `Bearer ${accessToken}`,
          "Accept": "application/json"
        }
      });

      if (response.status === 404) break;
      if (!response.ok) {
        throw new Error(`Erro ao buscar equipamentos: ${response.status}`);
      }

      const data = await response.json();
      const items = data.result?.entityList || [];
      
      if (items.length === 0) break;

      const tiEquipamentos = items.filter(eq => 
        eq.identifier && eq.identifier.trim().startsWith("TI - ")
      );

      equipamentos.push(...tiEquipamentos);
      
      if (items.length < pageSize) break;
      page++;
    }

    // Criar cliente Supabase
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Salvar configuração
    await supabaseClient
      .from('auvo_config')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000');

    await supabaseClient
      .from('auvo_config')
      .insert({ api_key: apiKey, api_token: apiToken });

    // Salvar equipamentos
    const { error } = await supabaseClient
      .from('inventory_items')
      .upsert(
        equipamentos.map(eq => ({
          auvo_id: eq.id.toString(),
          name: eq.name,
          identifier: eq.identifier,
          last_sync: new Date().toISOString()
        })),
        { onConflict: 'auvo_id' }
      );

    if (error) throw error;

    return new Response(
      JSON.stringify({ 
        success: true,
        count: equipamentos.length,
        message: `${equipamentos.length} equipamentos sincronizados com sucesso`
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