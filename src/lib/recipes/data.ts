import "server-only";

import { requireHouseholdAdmin, requireHouseholdUser } from "@/lib/households/access";
import { mealTypes, type RecipeDetails, type RecipeListItem } from "@/lib/recipes/types";
import type { HouseholdMemberRow } from "@/lib/recipes/types";

const RECIPE_PHOTO_BUCKET = "recipe-photos";
const PHOTO_URL_LIFETIME_SECONDS = 300;

export type RecipeFilters = {
  search?: string;
  cuisine?: string;
  mealType?: string;
  tag?: string;
};

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function errorMessage() {
  return "We couldn't load recipes right now. Please try again.";
}

async function loadRecipeDetails(
  supabase: Awaited<ReturnType<typeof requireHouseholdUser>>["supabase"],
  householdId: string,
  recipeId: string,
) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(recipeId)) {
    return { recipe: null, error: null };
  }

  const { data: recipe, error: recipeError } = await supabase
    .from("recipes")
    .select("*")
    .eq("household_id", householdId)
    .eq("id", recipeId)
    .maybeSingle();

  if (recipeError) {
    return { recipe: null, error: errorMessage() };
  }
  if (!recipe) {
    return { recipe: null, error: null };
  }

  const [ownerResult, ingredientsResult, instructionsResult] = await Promise.all([
    supabase
      .from("household_members")
      .select("id, display_name")
      .eq("household_id", householdId)
      .eq("id", recipe.owner_member_id)
      .maybeSingle(),
    supabase
      .from("recipe_ingredients")
      .select("id, ingredient_name, quantity, unit, position")
      .eq("recipe_id", recipe.id)
      .order("position"),
    supabase
      .from("recipe_instructions")
      .select("id, instruction, position")
      .eq("recipe_id", recipe.id)
      .order("position"),
  ]);

  if (
    ownerResult.error ||
    !ownerResult.data ||
    ingredientsResult.error ||
    instructionsResult.error
  ) {
    return { recipe: null, error: errorMessage() };
  }

  let photoUrl: string | null = null;
  if (recipe.photo_path) {
    const { data: signedPhoto, error: photoError } = await supabase.storage
      .from(RECIPE_PHOTO_BUCKET)
      .createSignedUrl(recipe.photo_path, PHOTO_URL_LIFETIME_SECONDS);

    if (photoError) {
      return { recipe: null, error: errorMessage() };
    }
    photoUrl = signedPhoto.signedUrl;
  }

  const details: RecipeDetails = {
    ...recipe,
    ownerName: ownerResult.data.display_name,
    photoUrl,
    ingredients: ingredientsResult.data,
    instructions: instructionsResult.data,
  };

  return { recipe: details, error: null };
}

export async function getRecipeLibrary(filters: RecipeFilters) {
  const access = await requireHouseholdUser();
  const { supabase, householdId, role } = access;
  const search = filters.search?.trim().slice(0, 100);
  const mealType = mealTypes.find((item) => item.value === filters.mealType)?.value;
  const cuisine = filters.cuisine?.trim().slice(0, 80);
  const tag = filters.tag?.trim().slice(0, 40);

  let recipeQuery = supabase
    .from("recipes")
    .select("*")
    .eq("household_id", householdId)
    .order("created_at", { ascending: false });

  if (search) {
    recipeQuery = recipeQuery.ilike("name", `%${escapeLikePattern(search)}%`);
  }
  if (mealType) {
    recipeQuery = recipeQuery.eq("meal_type", mealType);
  }
  if (cuisine) {
    recipeQuery = recipeQuery.eq("cuisine", cuisine);
  }
  if (tag) {
    recipeQuery = recipeQuery.contains("tags", [tag]);
  }

  const [recipeResult, filterResult, memberResult] = await Promise.all([
    recipeQuery,
    supabase
      .from("recipes")
      .select("cuisine, tags")
      .eq("household_id", householdId),
    supabase
      .from("household_members")
      .select("id, display_name")
      .eq("household_id", householdId)
      .order("sort_order")
      .order("display_name"),
  ]);

  if (recipeResult.error || filterResult.error || memberResult.error) {
    return {
      recipes: [] as RecipeListItem[],
      cuisines: [] as string[],
      tags: [] as string[],
      role,
      error: errorMessage(),
    };
  }

  const cuisines = [
    ...new Set(
      filterResult.data
        .map((recipe) => recipe.cuisine?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const tags = [
    ...new Set(filterResult.data.flatMap((recipe) => recipe.tags)),
  ].sort((a, b) => a.localeCompare(b));
  const ownerNames = new Map(
    memberResult.data.map((member) => [member.id, member.display_name]),
  );
  const recipes = recipeResult.data;
  const photoPaths = recipes.flatMap((recipe) =>
    recipe.photo_path ? [recipe.photo_path] : [],
  );

  let signedUrlByPath = new Map<string, string>();
  if (photoPaths.length > 0) {
    const { data: signedPhotos, error: photoError } = await supabase.storage
      .from(RECIPE_PHOTO_BUCKET)
      .createSignedUrls(photoPaths, PHOTO_URL_LIFETIME_SECONDS);

    if (
      photoError ||
      signedPhotos.some((photo) => photo.error || !photo.signedUrl)
    ) {
      return {
        recipes: [] as RecipeListItem[],
        cuisines,
        tags,
        role,
        error: errorMessage(),
      };
    }

    signedUrlByPath = new Map(
      signedPhotos.flatMap((photo) =>
        photo.path && photo.signedUrl
          ? [[photo.path, photo.signedUrl] as const]
          : [],
      ),
    );
  }

  return {
    recipes: recipes.map((recipe) => ({
      ...recipe,
      ownerName: ownerNames.get(recipe.owner_member_id) ?? "Family member",
      photoUrl: recipe.photo_path
        ? signedUrlByPath.get(recipe.photo_path) ?? null
        : null,
    })),
    cuisines,
    tags,
    role,
    error: null,
  };
}

export async function getRecipeDetails(recipeId: string) {
  const access = await requireHouseholdUser();
  return {
    ...(await loadRecipeDetails(access.supabase, access.householdId, recipeId)),
    role: access.role,
  };
}

export async function getHouseholdRecipeMembers(): Promise<{
  members: HouseholdMemberRow[];
  error: string | null;
}> {
  const { supabase, householdId } = await requireHouseholdAdmin();
  const { data, error } = await supabase
    .from("household_members")
    .select("*")
    .eq("household_id", householdId)
    .order("sort_order")
    .order("display_name");

  if (error) {
    return { members: [], error: "We couldn't load household members." };
  }

  return { members: data, error: null };
}

export async function getRecipeForEditing(recipeId: string) {
  const access = await requireHouseholdAdmin();
  const { recipe, error } = await loadRecipeDetails(
    access.supabase,
    access.householdId,
    recipeId,
  );

  return { recipe, error };
}
