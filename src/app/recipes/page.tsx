import Link from "next/link";
import { ArrowRight, Plus, Search } from "lucide-react";
import RecipeCard from "@/components/recipes/recipe-card";
import RecipeFilters from "@/components/recipes/recipe-filters";
import { getRecipeLibrary } from "@/lib/recipes/data";

type SearchParams = {
  search?: string | string[];
  cuisine?: string | string[];
  mealType?: string | string[];
  tag?: string | string[];
  notice?: string | string[];
};

function firstValue(value?: string | string[]) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = {
    search: firstValue(params.search),
    cuisine: firstValue(params.cuisine),
    mealType: firstValue(params.mealType),
    tag: firstValue(params.tag),
  };
  const { recipes, cuisines, tags, role, error } = await getRecipeLibrary(filters);
  const hasFilters = Object.values(filters).some(Boolean);
  const notice = firstValue(params.notice);

  return (
    <section className="recipes-page">
      <header className="recipes-heading">
        <div>
          <p className="eyebrow">Keep the good ones close</p>
          <h1>Recipes</h1>
          <p className="page-description">
            A cozy home for the recipes your family asks for again and again.
          </p>
        </div>
        {role === "admin" && (
          <Link className="primary-button add-recipe-button" href="/recipes/new">
            <Plus size={18} aria-hidden="true" />
            Add recipe
          </Link>
        )}
      </header>

      {notice === "deleted" && (
        <p className="form-feedback is-success" role="status">Recipe deleted.</p>
      )}
      {notice === "photo-cleanup" && (
        <p className="form-feedback is-error" role="alert">
          The recipe was deleted, but its photo couldn’t be removed. Ask an administrator to clean up the unused photo.
        </p>
      )}

      <RecipeFilters values={filters} cuisines={cuisines} tags={tags} />

      {error ? (
        <div className="recipe-empty-state">
          <div className="empty-state-icon"><Search size={24} /></div>
          <h2>Recipes are taking a little break</h2>
          <p>{error}</p>
        </div>
      ) : recipes.length > 0 ? (
        <div className="recipe-grid">
          {recipes.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
        </div>
      ) : (
        <div className="recipe-empty-state">
          <div className="empty-state-icon"><Search size={24} /></div>
          <p className="eyebrow">{hasFilters ? "No matches just yet" : "A fresh page"}</p>
          <h2>{hasFilters ? "No recipes found" : "Your family’s recipes, all together."}</h2>
          <p>
            {hasFilters
              ? "Try a different search or clear the filters to see all your recipes."
              : "Save the dishes everyone loves, with ingredients and notes all in one place."}
          </p>
          {hasFilters ? (
            <Link className="text-button" href="/recipes">
              Clear filters <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : role === "admin" ? (
            <Link className="primary-button" href="/recipes/new">
              <Plus size={17} aria-hidden="true" /> Add your first recipe
            </Link>
          ) : (
            <p className="empty-state-note">Shared household recipes will appear here.</p>
          )}
        </div>
      )}
    </section>
  );
}
