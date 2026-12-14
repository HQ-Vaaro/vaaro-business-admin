import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "../db/database.types";
import { SUPABASE_ANON_KEY, SUPABASE_URL, timedFetch } from "./config";

export const browserClient = () => createBrowserClient<Database>(SUPABASE_URL, SUPABASE_ANON_KEY, { global: { fetch: timedFetch } });
