import Link from "next/link";
import { Search, SlidersHorizontal } from "lucide-react";
import { mealTypes } from "@/lib/recipes/types";

export type RecipeFilterValues = {
  search: string;
  cuisine: string;
  mealType: string;
  tag: string;
};

export default function RecipeFilters({
  values,
  cuisines,
  tags,
}: {
  values: RecipeFilterValues;
  cuisines: string[];
  tags: string[];
}) {
  const hasFilters = Object.values(values).some(Boolean);

  return (
    <form className="recipe-filters" action="/recipes" method="get">
      <label className="recipe-search-field">
        <Search size={18} aria-hidden="true" />
        <span className="visually-hidden">Search recipes</span>
        <input
          type="search"
          name="search"
          defaultValue={values.search}
          placeholder="Search recipes"
          maxLength={100}
        />
      </label>
      <label className="filter-select">
        <span className="visually-hidden">Filter by meal type</span>
        <select name="mealType" defaultValue={values.mealType}>
          <option value="">All meal types</option>
          {mealTypes.map((mealType) => (
            <option key={mealType.value} value={mealType.value}>{mealType.label}</option>
          ))}
        </select>
      </label>
      <label className="filter-select">
        <span className="visually-hidden">Filter by cuisine</span>
        <select name="cuisine" defaultValue={values.cuisine}>
          <option value="">All cuisines</option>
          {cuisines.map((cuisine) => (
            <option key={cuisine} value={cuisine}>{cuisine}</option>
          ))}
        </select>
      </label>
      <label className="filter-select">
        <span className="visually-hidden">Filter by tag</span>
        <select name="tag" defaultValue={values.tag}>
          <option value="">All tags</option>
          {tags.map((tag) => (
            <option key={tag} value={tag}>{tag}</option>
          ))}
        </select>
      </label>
      <button className="filter-submit" type="submit">
        <SlidersHorizontal size={16} aria-hidden="true" />
        <span>Filter</span>
      </button>
      {hasFilters && (
        <Link className="clear-filters" href="/recipes">Clear</Link>
      )}
    </form>
  );
}
