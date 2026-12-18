"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function signIn(
  _previousState: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const supabase = await createServerSupabaseClient({ writableCookies: true });
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: "We couldn't sign you in. Check your details and try again." };
  }

  const { data: claimData, error: claimsError } = await supabase.auth.getClaims();
  const userId =
    typeof claimData?.claims.sub === "string" ? claimData.claims.sub : null;

  if (claimsError || !userId) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw new Error(`Could not clear an invalid session: ${signOutError.message}`);
    }
    return { error: "We couldn't verify your sign-in. Please try again." };
  }

  const { data: membership, error: membershipError } = await supabase
    .from("household_users")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();

  if (membershipError || membership?.role !== "admin") {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw new Error(`Could not clear an unauthorized session: ${signOutError.message}`);
    }

    return {
      error: membershipError
        ? "We couldn't verify your household access. Please try again."
        : "This account isn't set up as a household administrator yet.",
    };
  }

  redirect("/recipes");
}

export async function signOut() {
  const supabase = await createServerSupabaseClient({ writableCookies: true });
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw new Error(`Could not sign out: ${error.message}`);
  }

  redirect("/login");
}
