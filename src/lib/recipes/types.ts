import type { Tables } from "@/lib/supabase/database.types";

export const mealTypes = [
  { value: "breakfast", label: "Breakfast" },
  { value: "lunch", label: "Lunch" },
  { value: "dinner", label: "Dinner" },
  { value: "snack", label: "Snack" },
  { value: "dessert", label: "Dessert" },
  { value: "other", label: "Other" },
] as const;

export type MealType = (typeof mealTypes)[number]["value"];
export type RecipeRow = Tables<"recipes">;
export type HouseholdMemberRow = Tables<"household_members">;

export type IngredientDraft = {
  name: string;
  quantity: string;
  unit: string;
};

export type InstructionDraft = {
  instruction: string;
};

export type RecipeDraft = {
  id: string;
  name: string;
  description: string;
  ownerMemberId: string;
  visibility: "private" | "family";
  ingredients: IngredientDraft[];
  instructions: InstructionDraft[];
  prepMinutes: string;
  cookMinutes: string;
  servings: string;
  cuisine: string;
  mealType: MealType;
  tags: string;
  sourceUrl: string;
};

export type RecipeFormState = {
  error?: string;
};

export type RecipeListItem = RecipeRow & {
  ownerName: string;
  photoUrl: string | null;
};

export type RecipeDetails = RecipeRow & {
  ownerName: string;
  photoUrl: string | null;
  ingredients: {
    id: string;
    ingredient_name: string;
    quantity: string | null;
    unit: string | null;
    position: number;
  }[];
  instructions: {
    id: string;
    instruction: string;
    position: number;
  }[];
};
