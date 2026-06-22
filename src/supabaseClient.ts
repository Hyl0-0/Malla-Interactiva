import { createClient } from '@supabase/supabase-js'

// Reemplaza esto con tus datos reales de Supabase Settings -> API
const supabaseUrl = 'https://hmpmpqdatmwkirxuqtvv.supabase.co'
const supabaseAnonKey = 'sb_publishable_BTi6YVsu6tQttSnxmT2u8Q_koUT9vc1'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)