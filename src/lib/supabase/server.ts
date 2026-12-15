import 'server-only';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Crea un cliente administrativo de Supabase para rutas API y lógica server-side.
 * Utiliza SUPABASE_SERVICE_ROLE_KEY y nunca debe importarse desde componentes cliente.
 */
export function createSupabaseServerClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Configuración incompleta de Supabase en el servidor.'
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/** Alias de compatibilidad para rutas API de servidor. */
export const getSupabaseServerClient = createSupabaseServerClient;
