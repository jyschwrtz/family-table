"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { requireHouseholdAdmin } from "@/lib/households/access";
import { mealTypes, type IngredientDraft, type RecipeFormState } from "@/lib/recipes/types";

const RECIPE_PHOTO_BUCKET = "recipe-photos";
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function getText(formData: FormData, name: string) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function parseOptionalInteger(value: string, minimum: number) {
  if (!value) {
    return { value: null, error: null };
  }

  const parsedValue = Number(value);
  if (
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(parsedValue) ||
    parsedValue < minimum ||
    parsedValue > 2147483647
  ) {
    return { value: null, error: "Enter a valid time or serving count." };
  }

  return { value: parsedValue, error: null };
}

function parseIngredients(formData: FormData): IngredientDraft[] | null {
  const names = formData.getAll("ingredientName");
  const quantities = formData.getAll("ingredientQuantity");
  const units = formData.getAll("ingredientUnit");
  if (
    names.length === 0 ||
    names.length > 100 ||
    names.length !== quantities.length ||
    names.length !== units.length
  ) {
    return null;
  }

  const ingredients: IngredientDraft[] = [];
  for (let index = 0; index < names.length; index++) {
    const rawName = names[index];
    const rawQuantity = quantities[index];
    const rawUnit = units[index];
    if (
      typeof rawName !== "string" ||
      typeof rawQuantity !== "string" ||
      typeof rawUnit !== "string"
    ) {
      return null;
    }

    const name = rawName.trim();
    const quantity = rawQuantity.trim();
    const unit = rawUnit.trim();

    if (!name && !quantity && !unit) {
      continue;
    }
    if (!name || name.length > 160 || quantity.length > 80 || unit.length > 60) {
      return null;
    }

    ingredients.push({ name, quantity, unit });
  }

  return ingredients;
}

function parseInstructions(formData: FormData): string[] | null {
  const rows = formData.getAll("instruction");
  if (rows.length === 0 || rows.length > 100) {
    return null;
  }

  const instructions: string[] = [];
  for (const row of rows) {
    if (typeof row !== "string") {
      return null;
    }

    const instruction = row.trim();

    if (!instruction) {
      continue;
    }
    if (instruction.length > 4000) {
      return null;
    }

    instructions.push(instruction);
  }

  return instructions;
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function photoExtension(contentType: string) {
  switch (contentType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/avif":
      return "avif";
    default:
      return null;
  }
}

export async function saveRecipeAction(
  _previousState: RecipeFormState,
  formData: FormData,
): Promise<RecipeFormState> {
  const name = getText(formData, "name");
  const ownerMemberId = getText(formData, "ownerMemberId");
  const visibility = getText(formData, "visibility");
  const mealType = getText(formData, "mealType");
  const sourceUrl = getText(formData, "sourceUrl");
  const recipeIdFromForm = getText(formData, "recipeId");
  const ingredients = parseIngredients(formData);
  const instructions = parseInstructions(formData);
  const prep = parseOptionalInteger(getText(formData, "prepMinutes"), 0);
  const cook = parseOptionalInteger(getText(formData, "cookMinutes"), 0);
  const servings = parseOptionalInteger(getText(formData, "servings"), 1);

  if (!name || name.length > 160) {
    return { error: "Add a recipe name (up to 160 characters)." };
  }
  if (!isUuid(ownerMemberId)) {
    return { error: "Choose a household member as the recipe owner." };
  }
  if (visibility !== "private" && visibility !== "family") {
    return { error: "Choose who can see this recipe." };
  }
  if (!mealTypes.some((item) => item.value === mealType)) {
    return { error: "Choose a meal type." };
  }
  if (!ingredients || !instructions) {
    return { error: "Check the ingredient and instruction rows, then try again." };
  }
  if (prep.error || cook.error || servings.error) {
    return { error: "Enter valid non-negative times and a positive serving count." };
  }

  if (sourceUrl) {
    try {
      const url = new URL(sourceUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return { error: "The source URL must start with http:// or https://." };
      }
    } catch {
      return { error: "Enter a valid source URL." };
    }
  }

  const description = getText(formData, "description");
  const cuisine = getText(formData, "cuisine");
  const tags = [
    ...new Set(
      getText(formData, "tags")
        .split(/[,\n]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    ),
  ];

  if (description.length > 2000 || cuisine.length > 80 || tags.length > 30 || tags.some((tag) => tag.length > 40)) {
    return { error: "One or more fields are longer than allowed." };
  }

  const photoValue = formData.get("photo");
  const photo =
    photoValue instanceof File && photoValue.size > 0 ? photoValue : null;

  const extension = photo ? photoExtension(photo.type) : null;
  if (photo && (photo.size > MAX_PHOTO_BYTES || !extension)) {
    return { error: "Choose a JPG, PNG, WebP, or AVIF photo under 8 MB." };
  }

  const access = await requireHouseholdAdmin();
  const recipeId = recipeIdFromForm || randomUUID();
  if (!isUuid(recipeId)) {
    return { error: "This recipe could not be identified. Reload the page and try again." };
  }

  const { data: owner, error: ownerError } = await access.supabase
    .from("household_members")
    .select("id")
    .eq("household_id", access.householdId)
    .eq("id", ownerMemberId)
    .maybeSingle();

  if (ownerError || !owner) {
    return { error: "Choose a current member of this household as the owner." };
  }

  let previousPhotoPath: string | null = null;
  if (recipeIdFromForm) {
    const { data: existingRecipe, error: existingRecipeError } = await access.supabase
      .from("recipes")
      .select("photo_path")
      .eq("household_id", access.householdId)
      .eq("id", recipeId)
      .maybeSingle();

    if (existingRecipeError || !existingRecipe) {
      return { error: "This recipe could not be found or edited." };
    }
    previousPhotoPath = existingRecipe.photo_path;
  }

  const removePhoto = getText(formData, "removePhoto") === "on";
  const newPhotoPath = photo
    ? `${access.householdId}/${recipeId}/${randomUUID()}.${extension}`
    : null;

  if (photo && newPhotoPath) {
    const { error: uploadError } = await access.supabase.storage
      .from(RECIPE_PHOTO_BUCKET)
      .upload(newPhotoPath, photo, {
        contentType: photo.type,
        upsert: false,
      });

    if (uploadError) {
      return { error: "The photo couldn't be uploaded. Nothing was saved." };
    }
  }

  const photoPath = newPhotoPath ?? (removePhoto ? null : previousPhotoPath);
  const { error: saveError } = await access.supabase.rpc("save_recipe", {
    p_recipe_id: recipeId,
    p_household_id: access.householdId,
    p_owner_member_id: ownerMemberId,
    p_visibility: visibility,
    p_name: name,
    p_description: description || null,
    p_photo_path: photoPath,
    p_prep_minutes: prep.value,
    p_cook_minutes: cook.value,
    p_servings: servings.value,
    p_cuisine: cuisine || null,
    p_meal_type: mealType,
    p_tags: tags,
    p_source_url: sourceUrl || null,
    p_ingredients: ingredients.map(({ name, quantity, unit }) => ({
      name,
      quantity,
      unit,
    })),
    p_instructions: instructions.map((instruction) => ({ instruction })),
  });

  if (saveError) {
    if (newPhotoPath) {
      const { error: cleanupError } = await access.supabase.storage
        .from(RECIPE_PHOTO_BUCKET)
        .remove([newPhotoPath]);
      if (cleanupError) {
        return {
          error: "The recipe couldn't be saved, and its temporary photo couldn't be cleaned up. Please contact an administrator.",
        };
      }
    }
    return { error: "The recipe couldn't be saved. Please check the details and try again." };
  }

  if (previousPhotoPath && previousPhotoPath !== photoPath) {
    const { error: cleanupError } = await access.supabase.storage
      .from(RECIPE_PHOTO_BUCKET)
      .remove([previousPhotoPath]);
    if (cleanupError) {
      return {
        error: "The recipe was saved, but its previous photo couldn't be removed. Please try saving again or contact an administrator.",
      };
    }
  }

  redirect(`/recipes/${recipeId}${newPhotoPath ? "?notice=photo-saved" : ""}`);
}

export async function deleteRecipeAction(
  _previousState: RecipeFormState,
  formData: FormData,
): Promise<RecipeFormState> {
  const recipeId = getText(formData, "recipeId");
  if (!isUuid(recipeId)) {
    return { error: "This recipe could not be identified. Reload the page and try again." };
  }

  const access = await requireHouseholdAdmin();
  const { data: recipe, error: recipeError } = await access.supabase
    .from("recipes")
    .select("photo_path")
    .eq("household_id", access.householdId)
    .eq("id", recipeId)
    .maybeSingle();

  if (recipeError || !recipe) {
    return { error: "This recipe could not be found or deleted." };
  }

  const { data: deletedRecipe, error: deleteError } = await access.supabase
    .from("recipes")
    .delete()
    .eq("household_id", access.householdId)
    .eq("id", recipeId)
    .select("id")
    .maybeSingle();

  if (deleteError || !deletedRecipe) {
    return { error: "The recipe couldn't be deleted. Please try again." };
  }

  if (recipe.photo_path) {
    const { error: photoError } = await access.supabase.storage
      .from(RECIPE_PHOTO_BUCKET)
      .remove([recipe.photo_path]);

    if (photoError) {
      redirect("/recipes?notice=photo-cleanup");
    }
  }

  redirect("/recipes?notice=deleted");
}
