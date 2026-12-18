import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import RecipeForm from "@/components/recipes/recipe-form";
import { getHouseholdRecipeMembers, getRecipeForEditing } from "@/lib/recipes/data";
import { notFound } from "next/navigation";

export default async function EditRecipePage({
  params,
}: {
  params: Promise<{ recipeId: string }>;
}) {
  const { recipeId } = await params;
  const [{ recipe, error: recipeError }, { members, error: membersError }] =
    await Promise.all([
      getRecipeForEditing(recipeId),
      getHouseholdRecipeMembers(),
    ]);

  if (recipeError || membersError) {
    return (
      <section className="recipe-editor-page">
        <Link className="back-link" href={`/recipes/${recipeId}`}>
          <ChevronLeft size={17} aria-hidden="true" /> Back to recipe
        </Link>
        <p className="form-feedback is-error" role="alert">
          {recipeError ?? membersError}
        </p>
      </section>
    );
  }
  if (!recipe) {
    notFound();
  }

  return (
    <section className="recipe-editor-page">
      <Link className="back-link" href={`/recipes/${recipe.id}`}>
        <ChevronLeft size={17} aria-hidden="true" /> Back to recipe
      </Link>
      <p className="eyebrow">Make it yours</p>
      <h1>Edit recipe</h1>
      <p className="page-description">
        Keep your family’s favorite details up to date.
      </p>
      <RecipeForm members={members} recipe={recipe} />
    </section>
  );
}
