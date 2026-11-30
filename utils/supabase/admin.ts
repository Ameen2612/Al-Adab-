import 'server-only'

import { createClient } from '@supabase/supabase-js'

// Bypasses every database policy. Only call this AFTER authorize() has
// confirmed the caller's role (or in the one public flow that needs it,
// with its own strict validation).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    }
  )
}
