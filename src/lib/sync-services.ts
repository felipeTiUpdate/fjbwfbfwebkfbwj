/**
 * Serviços de sincronização
 * - Convenia: informações dos colaboradores
 * - Complementa: fotos dos colaboradores
 */

import { db, collection, getDocs, getDoc, doc, setDoc, query, where, orderBy, writeBatch, deleteDoc } from './firebase';

// Type declaration for debug flag
declare global {
  interface Window {
    __conveniaDebugLogged?: boolean;
  }
}

// ==================== COMPLEMENTA (FOTOS) ====================

const COMPLEMENTA_API_URL = 'http://85.31.63.53:3001/api/external/photos';
const COMPLEMENTA_TOKEN = 'comxconformarbr0555';

interface PhotoLinks {
  [employeeId: string]: string;
}

/**
 * Busca a lista de links de fotos disponíveis na API Complementa
 * Nota: Esta API pode ter restrições CORS, então usamos mode: 'no-cors' 
 * e tratamos erros silenciosamente
 */
export async function fetchPhotoLinks(): Promise<PhotoLinks> {
  try {
    // Tentar com no-cors primeiro (não retorna dados legíveis, mas evita erros CORS)
    const response = await fetch(COMPLEMENTA_API_URL, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${COMPLEMENTA_TOKEN}`
      }
    });

    if (!response.ok) {
      console.warn(`[Complementa] API retornou status ${response.status}`);
      return {};
    }

    const data = await response.json();
    console.log(`[Complementa] Fotos encontradas: ${Object.keys(data.links || {}).length}`);
    return data.links || {};
  } catch (error: any) {
    // Erros CORS são esperados em desenvolvimento local
    if (error.message?.includes('Failed to fetch') || error.message?.includes('CORS')) {
      console.warn('[Complementa] Erro CORS esperado em localhost - fotos não disponíveis');
    } else {
      console.warn('[Complementa] Erro ao buscar fotos:', error.message);
    }
    // Retornar objeto vazio para não bloquear o fluxo
    return {};
  }
}

/**
 * Retorna a URL da foto de um colaborador específico
 */
export function getPhotoUrl(employeeId: string): string {
  return `${COMPLEMENTA_API_URL}/${employeeId}`;
}

/**
 * Retorna os headers necessários para buscar uma foto
 */
export function getPhotoHeaders(): HeadersInit {
  return {
    'Authorization': `Bearer ${COMPLEMENTA_TOKEN}`
  };
}

/**
 * Retorna o nome do colaborador prioritariamente do representante legal
 * Se não tiver, concatena nome + sobrenome
 */
function getEmployeeName(emp: ConveniaEmployee): string {
  // Prioridade 1: legal_representative.name (campo direto)
  if (emp.legal_representative?.name) {
    return emp.legal_representative.name;
  }
  // Prioridade 2: payer.name
  if (emp.payer?.name) {
    return emp.payer.name;
  }
  // Prioridade 3: contractor.name
  if (emp.contractor?.name) {
    return emp.contractor.name;
  }
  // Prioridade 4: custom_fields "Representante Legal"
  if (emp.custom_fields && Array.isArray(emp.custom_fields)) {
    const repField = emp.custom_fields.find(
      field => field.name?.toLowerCase().includes('representante legal')
    );
    if (repField?.value && repField.value.trim()) {
      return repField.value.trim();
    }
  }
  // Fallback: concatenar nome + sobrenome
  const firstName = emp.name || '';
  const lastName = emp.surname || emp.last_name || '';
  if (firstName && lastName) {
    return `${firstName} ${lastName}`;
  }
  return firstName || lastName || '';
}

/**
 * Extrai o nível do colaborador dos custom_fields
 * Procura pelo campo "Nível do Colaborador"
 */
function extractLevelFromCustomFields(emp: ConveniaEmployee): string | undefined {
  if (!emp.custom_fields || !Array.isArray(emp.custom_fields)) {
    return undefined;
  }
  
  const levelField = emp.custom_fields.find(
    field => field.name?.toLowerCase().includes('nível') || 
             field.name?.toLowerCase().includes('nivel')
  );
  
  return levelField?.value || undefined;
}

// ==================== CONVENIA (INFORMAÇÕES) ====================

interface CustomField {
  id?: string;
  custom_field_id?: string;
  name?: string;
  value?: string | null;
}

interface ConveniaEmployee {
  id: string;
  name: string;
  surname?: string;
  last_name?: string;
  email?: string;
  department?: { name: string };
  position?: { name: string };
  status?: string;
  level?: string;
  custom_fields?: CustomField[];
  // Campos de representante (prioridade para nome)
  legal_representative?: { name: string } | null;
  payer?: { name: string } | null;
  contractor?: { name: string } | null;
}

interface ConveniaEmployeeDetail extends ConveniaEmployee {
  level?: string;
  employment_type?: string;
  address?: {
    street?: string;
    number?: string;
    complement?: string;
    neighborhood?: string;
    city?: string;
    state?: string;
    zip_code?: string;
  };
  birth_date?: string;
  admission_date?: string;
  resignation_date?: string | null;
  branch?: { name: string };
  cost_center?: { name: string };
  job_function?: { name: string };
  work_shift?: { name: string };
  // Mais campos podem estar disponíveis
}

/**
 * Busca detalhes de um colaborador específico com retry
 * Nota: 403 = sem permissão (não tentar novamente)
 *       429 = rate limit (tentar novamente com delay)
 */
async function fetchEmployeeDetail(
  employeeId: string, 
  token: string, 
  maxRetries = 3
): Promise<ConveniaEmployeeDetail | null> {
  const API_BASE_URL = 'https://public-api.convenia.com.br/api/v3';
  const url = `${API_BASE_URL}/employees/${employeeId}`;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'token': token,
          'x-api-token': token
        }
      });

      // 403 Forbidden = sem permissão para este endpoint, não adianta tentar novamente
      if (response.status === 403) {
        console.warn(`[SyncConvenia] 403 Forbidden - Token sem permissão para ${employeeId}`);
        return null;
      }

      // 429 Rate Limited - aguardar e tentar novamente
      if (response.status === 429) {
        const waitTime = 5000 * attempt; // 5s, 10s, 15s - mais conservador
        console.log(`[SyncConvenia] Rate limit (429) ao buscar ${employeeId}, aguardando ${waitTime}ms...`);
        await delay(waitTime);
        continue;
      }

      // Outros erros 4xx - não tentar novamente
      if (response.status >= 400 && response.status < 500) {
        console.warn(`[SyncConvenia] Erro ${response.status} ao buscar ${employeeId} - pulando`);
        return null;
      }

      // Erros 5xx - pode tentar novamente
      if (!response.ok) {
        console.warn(`[SyncConvenia] Erro ${response.status} ao buscar ${employeeId}`);
        if (attempt < maxRetries) {
          await delay(2000 * attempt);
          continue;
        }
        return null;
      }

      const responseData = await response.json();
      // A resposta vem como { message, data: { ...funcionario... }, success }
      // ou direto { id, name, ... }
      const employeeData = responseData.data || responseData;
      
      // Debug: mostrar campos disponíveis no detalhe (primeiro apenas)
      if (!window.__conveniaDebugLogged) {
        window.__conveniaDebugLogged = true;
        console.log('[SyncConvenia] Campos do detalhe:', Object.keys(employeeData));
        console.log('[SyncConvenia] custom_fields:', employeeData.custom_fields);
        const repField = employeeData.custom_fields?.find(
          (f: any) => f.name?.toLowerCase().includes('representante legal')
        );
        console.log('[SyncConvenia] Representante legal (custom_field):', repField);
      }
      
      return employeeData;
    } catch (error) {
      console.warn(`[SyncConvenia] Tentativa ${attempt} falhou para ${employeeId}:`, error);
      if (attempt < maxRetries) {
        await delay(2000 * attempt);
      }
    }
  }
  
  return null;
}

/**
 * Aguarda um tempo específico
 */
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function syncConvenia(userId: string): Promise<{ success: boolean; count: number; message: string }> {
  const API_BASE_URL = 'https://public-api.convenia.com.br/api/v3';
  
  try {
    console.log(`[SyncConvenia] Iniciando sincronização para usuário ${userId}...`);
    
    // Limpar dados de exemplo primeiro (apenas deste usuário)
    console.log('[SyncConvenia] Limpando dados de exemplo...');
    await cleanupExampleData(userId);
    
    // Buscar tokens ativos do Firebase (deste usuário ou sem user_id para compatibilidade)
    const tokensRef = collection(db, 'convenia_config');
    const tokensSnapshot = await getDocs(query(tokensRef, where('active', '==', true)));
    
    // Filtrar tokens: apenas deste usuário ou sem user_id (dados antigos)
    const userTokens = tokensSnapshot.docs.filter(doc => {
      const data = doc.data();
      return !data.user_id || data.user_id === userId;
    });
    
    console.log(`[SyncConvenia] Tokens ativos encontrados: ${userTokens.length} (de ${tokensSnapshot.size} total)`);
    
    if (userTokens.length === 0) {
      throw new Error('Nenhum token Convenia ativo encontrado');
    }

    // Estrutura para rastrear qual token trouxe cada funcionário
    const employeeTokenMap = new Map<string, { token: string; tokenName: string }>();
    const allEmployees: ConveniaEmployee[] = [];

    for (const tokenDoc of userTokens) {
      const { token, name } = tokenDoc.data();
      const tokenName = name || tokenDoc.id;
      console.log(`[SyncConvenia] Buscando com token: ${tokenName}`);
      
      let page = 1;
      const pageSize = 100;

      while (true) {
        const url = `${API_BASE_URL}/employees?page=${page}&per_page=${pageSize}`;
        console.log(`[SyncConvenia] [${tokenName}] Buscando página ${page}...`);
        
        const response = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'token': token,
            'x-api-token': token
          }
        });

        if (!response.ok) {
          if (response.status === 429) {
            console.log(`[SyncConvenia] [${tokenName}] Rate limited, aguardando...`);
            await delay(2000);
            continue;
          }
          const errorText = await response.text();
          console.error(`[SyncConvenia] [${tokenName}] Erro API: ${response.status}`, errorText);
          throw new Error(`Erro na API Convenia [${tokenName}]: ${response.status}`);
        }

        const data = await response.json();
        const pageCount = data?.data?.length || 0;
        console.log(`[SyncConvenia] [${tokenName}] Página ${page}: ${pageCount} colaboradores`);
        
        if (!data?.data || data.data.length === 0) break;

        // Associar cada funcionário desta página ao token atual
        for (const emp of data.data) {
          if (emp.id) {
            employeeTokenMap.set(emp.id.toString(), { token, tokenName });
            // Debug: mostrar campos disponíveis para o primeiro funcionário
            if (allEmployees.length === 0 && data.data.indexOf(emp) === 0) {
              console.log('[SyncConvenia] Campos do funcionário (lista):', Object.keys(emp));
              console.log('[SyncConvenia] Exemplo funcionário:', { 
                id: emp.id, 
                name: emp.name, 
                surname: emp.surname, 
                last_name: emp.last_name,
                legal_representative: emp.legal_representative?.name,
                full_name: emp.fullName || emp.full_name
              });
            }
          }
        }

        allEmployees.push(...data.data);
        
        if (!data.next_page_url) break;
        page++;
      }
    }
    
    console.log(`[SyncConvenia] Total de colaboradores encontrados: ${allEmployees.length}`);
    console.log(`[SyncConvenia] Mapa de tokens: ${employeeTokenMap.size} colaboradores mapeados`);
    console.log('[SyncConvenia] Iniciando busca de detalhes individuais...');

    // Buscar detalhes de cada colaborador - PROCESSAMENTO SEQUENCIAL para evitar rate limit
    const detailedEmployees: ConveniaEmployeeDetail[] = [];
    const DELAY_BETWEEN_REQUESTS = 3000; // 3 segundos entre cada requisição
    
    console.log(`[SyncConvenia] Buscando detalhes de ${allEmployees.length} colaboradores (1 a cada ${DELAY_BETWEEN_REQUESTS}ms)...`);
    
    // O employeeTokenMap já foi criado durante a listagem inicial
    
    let processedCount = 0;
    
    for (const emp of allEmployees) {
      processedCount++;
      const employeeId = emp.id.toString();
      const tokenInfo = employeeTokenMap.get(employeeId);
      
      if (!tokenInfo) {
        console.warn(`[SyncConvenia] Sem token para ${employeeId}`);
        detailedEmployees.push({ ...emp, level: undefined } as ConveniaEmployeeDetail);
        continue;
      }
      
      const displayName = getEmployeeName(emp);
      console.log(`[SyncConvenia] [${processedCount}/${allEmployees.length}] Buscando detalhes de ${displayName} (token: ${tokenInfo.tokenName})...`);
      
      try {
        const detail = await fetchEmployeeDetail(employeeId, tokenInfo.token);
        
        if (detail) {
          detailedEmployees.push(detail);
        } else {
          // Se falhou, usar dados básicos
          detailedEmployees.push({ ...emp, level: undefined } as ConveniaEmployeeDetail);
        }
        
        // Contar erros específicos
        // (os erros já foram logados na função fetchEmployeeDetail)
      } catch (error) {
        console.error(`[SyncConvenia] Erro inesperado ao buscar ${employeeId}:`, error);
        detailedEmployees.push({ ...emp, level: undefined } as ConveniaEmployeeDetail);
      }
      
      // Sempre aguardar antes da próxima requisição (exceto se for a última)
      if (processedCount < allEmployees.length) {
        await delay(DELAY_BETWEEN_REQUESTS);
      }
    }
    
    // Contar quantos têm detalhes vs apenas dados básicos
    const withDetails = detailedEmployees.filter(e => e.level !== undefined).length;
    const withBasicOnly = detailedEmployees.length - withDetails;
    
    console.log(`[SyncConvenia] Resumo: ${withDetails} com detalhes completos, ${withBasicOnly} com dados básicos apenas`);

    // Buscar links de fotos do Complementa
    let photoLinks: PhotoLinks = {};
    try {
      photoLinks = await fetchPhotoLinks();
    } catch (error) {
      console.warn('Não foi possível buscar fotos do Complementa:', error);
    }

    // Usar os dados detalhados para salvar
    const employeesToSave = detailedEmployees;
    const depsRef = collection(db, 'departments');
    const depsSnapshot = await getDocs(query(depsRef, orderBy('display_order')));
    
    const departmentMap = new Map<string, string>(); // name -> id
    let maxDisplayOrder = 0;

    depsSnapshot.forEach(docSnap => {
      const data = docSnap.data();
      const name = (data.name || '').trim().toLowerCase();
      if (name) {
        departmentMap.set(name, docSnap.id);
      }
      if (data.display_order > maxDisplayOrder) maxDisplayOrder = data.display_order;
    });

    // Salvar funcionários no Firebase usando batches
    console.log(`[SyncConvenia] Salvando ${employeesToSave.length} colaboradores...`);
    let savedCount = 0;
    let errorCount = 0;
    let batchCount = 0;
    let currentBatch = writeBatch(db);
    const MAX_BATCH_SIZE = 400; // Firestore limit is 500 operations per batch
    
    for (const emp of employeesToSave) {
      try {
        const employeeId = emp.id?.toString();
        if (!employeeId) {
          console.warn('[SyncConvenia] Colaborador sem ID, pulando:', emp);
          continue;
        }
        
        const hasPhoto = !!photoLinks[employeeId];
        
        const deptName = emp.department?.name || 'Geral';
        const normalizedDeptName = deptName.trim().toLowerCase();
        
        let departmentId = departmentMap.get(normalizedDeptName);
        
        // Se não existir, criar novo departamento (fora do batch)
        if (!departmentId) {
          maxDisplayOrder += 1;
          departmentId = crypto.randomUUID();
          const newDeptRef = doc(db, 'departments', departmentId);
          await setDoc(newDeptRef, {
            id: departmentId,
            user_id: userId,
            name: deptName,
            whatsapp_group: null,
            display_order: maxDisplayOrder
          });
          departmentMap.set(normalizedDeptName, departmentId);
          console.log(`[SyncConvenia] Novo departamento criado: ${deptName} (${departmentId})`);
        }

        const employeeRef = doc(db, 'team_members', employeeId);
        const employeeName = getEmployeeName(emp);
        
        // Debug: verificar custom_fields
        console.log(`[SyncConvenia] [DEBUG] ${emp.name || 'SEM_NOME'} - custom_fields:`, JSON.stringify(emp.custom_fields?.map(f => ({name: f.name, value: f.value})) || 'undefined'));
        console.log(`[SyncConvenia] [DEBUG] ${emp.name || 'SEM_NOME'} - Nome final: ${employeeName}`);
        
        const employeeData = {
          id: employeeId,
          user_id: userId,
          convenia_id: employeeId,
          name: employeeName,
          original_name: emp.name || '',
          email: emp.email || '',
          department_name: deptName,
          department_id: departmentId,
          position_name: emp.position?.name || '',
          role: emp.position?.name || '',
          active: emp.status === 'active',
          status: emp.status || 'unknown',
          display_order: 0,
          level: extractLevelFromCustomFields(emp) || emp.level || null,
          employment_type: emp.employment_type || null,
          whatsapp: null,
          teams: null,
          phone: null,
          whatsapp_group: null,
          // Se tiver foto no Complementa, usar a URL da API
          image_url: hasPhoto ? getPhotoUrl(employeeId) : '',
          has_complementa_photo: hasPhoto,
          last_sync: new Date().toISOString(),
          source: 'convenia'
        };
        
        currentBatch.set(employeeRef, employeeData, { merge: true });
        batchCount++;
        savedCount++;
        
        // Commit batch when it reaches the limit
        if (batchCount >= MAX_BATCH_SIZE) {
          console.log(`[SyncConvenia] Commitando batch de ${batchCount} operações...`);
          await currentBatch.commit();
          console.log(`[SyncConvenia] Batch commitado com sucesso`);
          currentBatch = writeBatch(db);
          batchCount = 0;
        }
      } catch (empError) {
        console.error(`[SyncConvenia] Erro ao preparar colaborador ${emp.id}:`, empError);
        errorCount++;
      }
    }
    
    // Commit remaining operations
    if (batchCount > 0) {
      console.log(`[SyncConvenia] Commitando batch final de ${batchCount} operações...`);
      await currentBatch.commit();
      console.log(`[SyncConvenia] Batch final commitado com sucesso`);
    }
    
    console.log(`[SyncConvenia] Concluído: ${savedCount} salvos, ${errorCount} erros`);

    return {
      success: true,
      count: savedCount,
      message: `${savedCount} colaboradores sincronizados com sucesso${errorCount > 0 ? ` (${errorCount} erros)` : ''}`
    };

  } catch (error: any) {
    console.error('Erro ao sincronizar Convenia:', error);
    throw new Error(error.message || 'Erro ao sincronizar com Convenia');
  }
}

/**
 * Verifica se é um dado de exemplo/placeholder
 */
function isExampleData(name: string): boolean {
  const lowerName = name.toLowerCase();
  const exampleTerms = ['exemplo', 'example', 'placeholder', 'teste', 'test', 'sample', 'demo'];
  return exampleTerms.some(term => lowerName.includes(term));
}

/**
 * Limpa dados de exemplo do banco (Diretor Exemplo e Departamento Exemplo)
 * Apenas para um usuário específico
 */
export async function cleanupExampleData(userId: string): Promise<{ success: boolean; message: string }> {
  try {
    console.log(`[Cleanup] Iniciando limpeza de dados de exemplo para usuário ${userId}...`);
    let deletedCount = 0;
    
    // Limpar diretores exemplo (apenas deste usuário)
    const directorsRef = collection(db, 'directors');
    const directorsQuery = query(directorsRef, where('user_id', '==', userId));
    const directorsSnapshot = await getDocs(directorsQuery);
    console.log(`[Cleanup] Verificando ${directorsSnapshot.size} diretores...`);
    
    for (const docSnap of directorsSnapshot.docs) {
      const data = docSnap.data();
      const name = data.name || '';
      if (isExampleData(name)) {
        console.log(`[Cleanup] 🗑️ Deletando diretor: "${name}" (ID: ${docSnap.id})`);
        await deleteDoc(docSnap.ref);
        deletedCount++;
      } else {
        console.log(`[Cleanup] ✅ Mantendo diretor: "${name}"`);
      }
    }
    
    // Limpar departamentos exemplo (apenas deste usuário)
    const depsRef = collection(db, 'departments');
    const depsQuery = query(depsRef, where('user_id', '==', userId));
    const depsSnapshot = await getDocs(depsQuery);
    console.log(`[Cleanup] Verificando ${depsSnapshot.size} departamentos...`);
    
    const allDeptNames: string[] = [];
    for (const docSnap of depsSnapshot.docs) {
      const data = docSnap.data();
      const name = data.name || '';
      allDeptNames.push(name);
      
      console.log(`[Cleanup] Verificando: "${name}" (isExample: ${isExampleData(name)})`);
      
      if (isExampleData(name)) {
        console.log(`[Cleanup] 🗑️ DELETANDO departamento: "${name}" (ID: ${docSnap.id})`);
        await deleteDoc(docSnap.ref);
        deletedCount++;
      } else {
        console.log(`[Cleanup] ✅ Mantendo departamento: "${name}"`);
      }
    }
    console.log(`[Cleanup] Todos os departamentos: [${allDeptNames.join(', ')}]`);
    
    // Limpar membros de equipe exemplo (apenas deste usuário)
    const membersRef = collection(db, 'team_members');
    const membersQuery = query(membersRef, where('user_id', '==', userId));
    const membersSnapshot = await getDocs(membersQuery);
    console.log(`[Cleanup] Verificando ${membersSnapshot.size} membros...`);
    
    for (const docSnap of membersSnapshot.docs) {
      const data = docSnap.data();
      const name = data.name || '';
      if (isExampleData(name)) {
        console.log(`[Cleanup] 🗑️ Deletando membro: "${name}" (ID: ${docSnap.id})`);
        await deleteDoc(docSnap.ref);
        deletedCount++;
      }
    }
    
    // Limpar cache do localStorage também
    const CACHE_KEY = 'orbTree_teamData_cache';
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      try {
        const data = JSON.parse(cached);
        if (data.departments) {
          const originalCount = data.departments.length;
          data.departments = data.departments.filter((d: any) => !isExampleData(d.name || ''));
          const removedCount = originalCount - data.departments.length;
          if (removedCount > 0) {
            console.log(`[Cleanup] 🗑️ Removidos ${removedCount} departamentos do localStorage`);
            localStorage.setItem(CACHE_KEY, JSON.stringify(data));
            deletedCount += removedCount;
          }
        }
      } catch { /* ignore */ }
    }
    
    console.log(`[Cleanup] Concluído: ${deletedCount} itens deletados`);
    return {
      success: true,
      message: `${deletedCount} dados de exemplo removidos`
    };
  } catch (error: any) {
    console.error('[Cleanup] Erro:', error);
    return {
      success: false,
      message: `Erro ao limpar: ${error.message}`
    };
  }
}
