import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type HouseholdAccess = {
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>;
  householdId: string;
  userId: string;
  role: "admin" | "member";
};

export async function requireHouseholdUser(): Promise<HouseholdAccess> {
  const supabase = await createServerSupabaseClient();
  const { data: claimData } = await supabase.auth.getClaims();
  const userId =
    typeof claimData?.claims.sub === "string" ? claimData.claims.sub : null;

  if (!userId) {
    redirect("/login");
  }

  const { data: membership, error } = await supabase
    .from("household_users")
    .select("household_id, role")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not verify household access: ${error.message}`);
  }

  if (!membership) {
    throw new Error(
      "This account is not linked to a household. Ask a household administrator for access.",
    );
  }

  return {
    supabase,
    householdId: membership.household_id,
    userId,
    role: membership.role,
  };
}

export async function requireHouseholdAdmin(): Promise<HouseholdAccess> {
  const access = await requireHouseholdUser();

  if (access.role !== "admin") {
    throw new Error("Only household administrators can manage recipes.");
  }

  return access;
}
