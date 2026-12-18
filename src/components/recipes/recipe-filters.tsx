"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { mealTypes } from "@/lib/recipes/types";

export type RecipeFilterValues = {
  search: string;
  cuisine: string;
  mealType: string;
  tag: string;
};

function filterQuery(values: RecipeFilterValues) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value) params.set(name, value);
  }
  return params.toString();
}

export default function RecipeFilters({
  values,
  cuisines,
  tags,
}: {
  values: RecipeFilterValues;
  cuisines: string[];
  tags: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestedQueryRef = useRef<string | null>(null);
  const hasFilters = Object.values(values).some(Boolean);
  const query = filterQuery(values);
  const currentQueryRef = useRef(query);

  useEffect(() => {
    currentQueryRef.current = query;
    if (requestedQueryRef.current === query) {
      // Keep edits made while this navigation was in flight.
      requestedQueryRef.current = null;
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    requestedQueryRef.current = null;
    const form = formRef.current;
    if (!form) return;

    const params = new URLSearchParams(query);
    for (const name of ["search", "cuisine", "mealType", "tag"]) {
      const field = form.elements.namedItem(name);
      if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) {
        field.value = params.get(name) ?? "";
      }
    }
  }, [query]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  function applyFilters() {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    const form = formRef.current;
    if (!form) return;

    const formData = new FormData(form);
    const nextQuery = filterQuery({
      search: String(formData.get("search") ?? ""),
      cuisine: String(formData.get("cuisine") ?? ""),
      mealType: String(formData.get("mealType") ?? ""),
      tag: String(formData.get("tag") ?? ""),
    });

    if (nextQuery === currentQueryRef.current && requestedQueryRef.current === null) return;
    requestedQueryRef.current = nextQuery;
    startTransition(() => {
      router.replace(`/recipes${nextQuery ? `?${nextQuery}` : ""}`, { scroll: false });
    });
  }

  return (
    <form
      ref={formRef}
      className="recipe-filters"
      action="/recipes"
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        applyFilters();
      }}
    >
      <label className="recipe-search-field">
        <Search size={18} aria-hidden="true" />
        <span className="visually-hidden">Search recipes</span>
        <input
          type="search"
          name="search"
          defaultValue={values.search}
          placeholder="Search recipes"
          maxLength={100}
          onChange={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(applyFilters, 300);
          }}
        />
      </label>
      <label className="filter-select">
        <span className="visually-hidden">Filter by meal type</span>
        <select name="mealType" defaultValue={values.mealType} onChange={applyFilters}>
          <option value="">All meal types</option>
          {mealTypes.map((mealType) => (
            <option key={mealType.value} value={mealType.value}>{mealType.label}</option>
          ))}
        </select>
      </label>
      <label className="filter-select">
        <span className="visually-hidden">Filter by cuisine</span>
        <select name="cuisine" defaultValue={values.cuisine} onChange={applyFilters}>
          <option value="">All cuisines</option>
          {cuisines.map((cuisine) => (
            <option key={cuisine} value={cuisine}>{cuisine}</option>
          ))}
        </select>
      </label>
      <label className="filter-select">
        <span className="visually-hidden">Filter by tag</span>
        <select name="tag" defaultValue={values.tag} onChange={applyFilters}>
          <option value="">All tags</option>
          {tags.map((tag) => (
            <option key={tag} value={tag}>{tag}</option>
          ))}
        </select>
      </label>
      <noscript>
        <button className="filter-submit" type="submit">
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Filter</span>
        </button>
      </noscript>
      <span className="visually-hidden" role="status">
        {pending ? "Updating recipes" : ""}
      </span>
      {hasFilters && (
        <Link
          className="clear-filters"
          href="/recipes"
          onClick={() => {
            if (timerRef.current) clearTimeout(timerRef.current);
          }}
        >
          Clear
        </Link>
      )}
    </form>
  );
}
