import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock3,
  CookingPot,
  Image as ImageIcon,
  LockKeyhole,
  Pencil,
} from "lucide-react";
import DeleteRecipeForm from "@/components/recipes/delete-recipe-form";
import { getRecipeDetails } from "@/lib/recipes/data";
import { mealTypes } from "@/lib/recipes/types";

function durationLabel(minutes: number | null) {
  if (minutes === null) {
    return null;
  }
  return `${minutes} min`;
}

export default async function RecipeDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ recipeId: string }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const { recipeId } = await params;
  const { notice } = await searchParams;
  const { recipe, error, role } = await getRecipeDetails(recipeId);

  if (error) {
    return (
      <div className="recipe-message is-error" role="alert">
        {error}
      </div>
    );
  }
  if (!recipe) {
    notFound();
  }

  const mealLabel =
    mealTypes.find((item) => item.value === recipe.meal_type)?.label ?? "Meal";
  const isAdmin = role === "admin";

  return (
    <article className="recipe-detail-page">
      <Link className="back-link" href="/recipes">
        <ArrowLeft size={17} aria-hidden="true" /> All recipes
      </Link>
      {notice === "photo-saved" && recipe.photoUrl && (
        <p className="form-feedback is-success" role="status">
          Photo uploaded and recipe saved.
        </p>
      )}
      <div className="recipe-detail-hero">
        {recipe.photoUrl ? (
          <Image
            className="recipe-detail-photo"
            src={recipe.photoUrl}
            alt={recipe.name}
            width={1280}
            height={720}
            priority
            unoptimized
          />
        ) : (
          <div className="recipe-detail-placeholder">
            <ImageIcon size={34} strokeWidth={1.4} aria-hidden="true" />
            <span>A family favorite</span>
          </div>
        )}
        <div className="recipe-detail-hero-copy">
          <div className="recipe-detail-kickers">
            <span>{mealLabel}</span>
            {recipe.cuisine && <span>{recipe.cuisine}</span>}
            {recipe.visibility === "private" && (
              <span><LockKeyhole size={13} aria-hidden="true" /> Parents only</span>
            )}
          </div>
          <h1>{recipe.name}</h1>
          {recipe.description && <p>{recipe.description}</p>}
          <span className="recipe-owner">Shared by {recipe.ownerName}</span>
        </div>
      </div>

      <div className="recipe-detail-toolbar">
        <div className="recipe-detail-meta">
          {durationLabel(recipe.prep_minutes) && (
            <span><Clock3 size={17} aria-hidden="true" /> Prep {durationLabel(recipe.prep_minutes)}</span>
          )}
          {durationLabel(recipe.cook_minutes) && (
            <span><CookingPot size={17} aria-hidden="true" /> Cook {durationLabel(recipe.cook_minutes)}</span>
          )}
          {recipe.servings && <span>Serves {recipe.servings}</span>}
        </div>
        {isAdmin && (
          <div className="recipe-detail-actions">
            <Link className="secondary-button" href={`/recipes/${recipe.id}/edit`}>
              <Pencil size={15} aria-hidden="true" /> Edit
            </Link>
            <DeleteRecipeForm recipeId={recipe.id} />
          </div>
        )}
      </div>

      <div className="recipe-detail-columns">
        <section className="recipe-detail-section">
          <p className="eyebrow">What you’ll need</p>
          <h2>Ingredients</h2>
          {recipe.ingredients.length > 0 ? (
            <ul className="recipe-ingredient-list">
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <span className="ingredient-bullet" aria-hidden="true" />
                  <span>
                    {[ingredient.quantity, ingredient.unit].filter(Boolean).join(" ")}
                    {[ingredient.quantity, ingredient.unit].some(Boolean) ? " " : ""}
                    {ingredient.ingredient_name}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="recipe-detail-empty">No ingredients have been added yet.</p>
          )}
        </section>

        <section className="recipe-detail-section">
          <p className="eyebrow">Around the table</p>
          <h2>Instructions</h2>
          {recipe.instructions.length > 0 ? (
            <ol className="recipe-instruction-list">
              {recipe.instructions.map((step) => (
                <li key={step.id}>
                  <span className="instruction-step-number">{step.position}</span>
                  <p>{step.instruction}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="recipe-detail-empty">No instructions have been added yet.</p>
          )}
        </section>
      </div>

      {(recipe.tags.length > 0 || recipe.source_url) && (
        <footer className="recipe-detail-footer">
          {recipe.tags.length > 0 && (
            <div className="recipe-tag-list" aria-label="Recipe tags">
              {recipe.tags.map((tag) => <span className="recipe-tag" key={tag}>{tag}</span>)}
            </div>
          )}
          {recipe.source_url && (
            <a href={recipe.source_url} target="_blank" rel="noreferrer">
              View original source
            </a>
          )}
        </footer>
      )}
    </article>
  );
}
