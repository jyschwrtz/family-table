export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Table<Row, Insert, Update> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

type Household = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

type HouseholdUser = {
  id: string;
  household_id: string;
  user_id: string;
  role: "admin" | "member";
  created_at: string;
};

type HouseholdMember = {
  id: string;
  household_id: string;
  display_name: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type Recipe = {
  id: string;
  household_id: string;
  owner_member_id: string;
  created_by: string | null;
  updated_by: string | null;
  visibility: "private" | "family";
  name: string;
  description: string | null;
  photo_path: string | null;
  prep_minutes: number | null;
  cook_minutes: number | null;
  servings: number | null;
  cuisine: string | null;
  meal_type: string;
  tags: string[];
  source_url: string | null;
  created_at: string;
  updated_at: string;
};

type RecipeIngredient = {
  id: string;
  recipe_id: string;
  position: number;
  ingredient_name: string;
  quantity: string | null;
  unit: string | null;
};

type RecipeInstruction = {
  id: string;
  recipe_id: string;
  position: number;
  instruction: string;
};

export type Database = {
  public: {
    Tables: {
      households: Table<
        Household,
        { id?: string; name: string },
        { name?: string }
      >;
      household_users: Table<
        HouseholdUser,
        {
          id?: string;
          household_id: string;
          user_id: string;
          role?: "admin" | "member";
        },
        { role?: "admin" | "member" }
      >;
      household_members: Table<
        HouseholdMember,
        {
          id?: string;
          household_id: string;
          display_name: string;
          sort_order?: number;
        },
        { display_name?: string; sort_order?: number }
      >;
      recipes: Table<
        Recipe,
        {
          id?: string;
          household_id: string;
          owner_member_id: string;
          created_by?: string | null;
          updated_by?: string | null;
          visibility?: "private" | "family";
          name: string;
          description?: string | null;
          photo_path?: string | null;
          prep_minutes?: number | null;
          cook_minutes?: number | null;
          servings?: number | null;
          cuisine?: string | null;
          meal_type: string;
          tags?: string[];
          source_url?: string | null;
        },
        {
          owner_member_id?: string;
          updated_by?: string | null;
          visibility?: "private" | "family";
          name?: string;
          description?: string | null;
          photo_path?: string | null;
          prep_minutes?: number | null;
          cook_minutes?: number | null;
          servings?: number | null;
          cuisine?: string | null;
          meal_type?: string;
          tags?: string[];
          source_url?: string | null;
        }
      >;
      recipe_ingredients: Table<
        RecipeIngredient,
        {
          id?: string;
          recipe_id: string;
          position: number;
          ingredient_name: string;
          quantity?: string | null;
          unit?: string | null;
        },
        {
          position?: number;
          ingredient_name?: string;
          quantity?: string | null;
          unit?: string | null;
        }
      >;
      recipe_instructions: Table<
        RecipeInstruction,
        {
          id?: string;
          recipe_id: string;
          position: number;
          instruction: string;
        },
        { position?: number; instruction?: string }
      >;
    };
    Views: Record<string, never>;
    Functions: {
      is_household_user: {
        Args: { target_household_id: string };
        Returns: boolean;
      };
      is_household_admin: {
        Args: { target_household_id: string };
        Returns: boolean;
      };
      save_recipe: {
        Args: {
          p_recipe_id: string;
          p_household_id: string;
          p_owner_member_id: string;
          p_visibility: string;
          p_name: string;
          p_description: string | null;
          p_photo_path: string | null;
          p_prep_minutes: number | null;
          p_cook_minutes: number | null;
          p_servings: number | null;
          p_cuisine: string | null;
          p_meal_type: string;
          p_tags: string[];
          p_source_url: string | null;
          p_ingredients: Json;
          p_instructions: Json;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
