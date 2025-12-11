// lib/supabaseClient.ts
import { createClient } from '@supabase/supabase-js';

// 🔥 Your new Supabase project credentials:
const supabaseUrl = 'https://amurxxwxhxssamxtqyhb.supabase.co';
const supabaseAnonKey =
  'sb_publishable_KmzWEgwptgO1YBzqzdmjhw__GEDuJKJ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
