import Image from "next/image";
import Link from "next/link";
import { Clock3, CookingPot, Image as ImageIcon, LockKeyhole } from "lucide-react";
import { mealTypes, type RecipeListItem } from "@/lib/recipes/types";

function mealTypeLabel(value: string) {
  return mealTypes.find((type) => type.value === value)?.label ?? "Meal";
}

export default function RecipeCard({
  recipe,
}: {
  recipe: RecipeListItem;
}) {
  const time = [recipe.prep_minutes, recipe.cook_minutes]
    .filter((minutes): minutes is number => minutes !== null)
    .reduce((total, minutes) => total + minutes, 0);

  return (
    <Link className="recipe-card" href={`/recipes/${recipe.id}`}>
      <div className="recipe-card-photo">
        {recipe.photoUrl ? (
          <Image
            src={recipe.photoUrl}
            alt=""
            fill
            sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 340px"
            unoptimized
          />
        ) : (
          <div className="recipe-photo-placeholder" aria-hidden="true">
            <ImageIcon size={28} strokeWidth={1.4} />
            <span>A family favorite</span>
          </div>
        )}
        {recipe.visibility === "private" && (
          <span className="recipe-privacy-badge">
            <LockKeyhole size={12} aria-hidden="true" />
            Parents only
          </span>
        )}
      </div>
      <div className="recipe-card-content">
        <div className="recipe-card-heading">
          <span>{mealTypeLabel(recipe.meal_type)}</span>
          {recipe.cuisine && <span>{recipe.cuisine}</span>}
        </div>
        <h2>{recipe.name}</h2>
        {recipe.description && <p className="recipe-card-description">{recipe.description}</p>}
        <div className="recipe-card-meta">
          {time > 0 && (
            <span><Clock3 size={14} aria-hidden="true" /> {time} min</span>
          )}
          {recipe.servings && (
            <span><CookingPot size={14} aria-hidden="true" /> Serves {recipe.servings}</span>
          )}
          <span>By {recipe.ownerName}</span>
        </div>
        {recipe.tags.length > 0 && (
          <div className="recipe-tag-list" aria-label="Recipe tags">
            {recipe.tags.slice(0, 3).map((tag) => (
              <span className="recipe-tag" key={tag}>{tag}</span>
            ))}
            {recipe.tags.length > 3 && (
              <span className="recipe-tag recipe-tag-more">+{recipe.tags.length - 3}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
