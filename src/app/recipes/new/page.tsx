import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import RecipeForm from "@/components/recipes/recipe-form";
import { getHouseholdRecipeMembers } from "@/lib/recipes/data";

export default async function NewRecipePage() {
  const { members, error } = await getHouseholdRecipeMembers();

  return (
    <section className="recipe-editor-page">
      <Link className="back-link" href="/recipes">
        <ChevronLeft size={17} aria-hidden="true" /> All recipes
      </Link>
      <p className="eyebrow">Add to your family collection</p>
      <h1>Add a recipe</h1>
      <p className="page-description">
        Keep the details that make this one a favorite.
      </p>
      {error ? (
        <p className="form-feedback is-error" role="alert">{error}</p>
      ) : members.length === 0 ? (
        <div className="recipe-empty-state setup-empty-state">
          <h2>Add a household member first</h2>
          <p>
            Recipe owners come from household member profiles. An administrator
            needs to add at least one profile in Supabase before saving recipes.
          </p>
        </div>
      ) : (
        <RecipeForm members={members} />
      )}
    </section>
  );
}
