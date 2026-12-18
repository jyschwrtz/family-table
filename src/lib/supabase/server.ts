import {
  createServerClient as createSupabaseServerClient,
  type CookieOptions,
} from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import type { Database } from "@/lib/supabase/database.types";

type ServerClientOptions = {
  writableCookies?: boolean;
};

export async function createServerSupabaseClient(
  { writableCookies = false }: ServerClientOptions = {},
) {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabasePublicConfig();

  return createSupabaseServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      ...(writableCookies
        ? {
            setAll(
              cookiesToSet: {
                name: string;
                value: string;
                options: CookieOptions;
              }[],
            ) {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            },
          }
        : {}),
    },
  });
}
