"use client";

export default function RecipesError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="recipe-empty-state" role="alert">
      <p className="eyebrow">A small kitchen hiccup</p>
      <h1>We couldn’t open your recipes.</h1>
      <p>Please try again. Your saved recipes haven’t been changed.</p>
      <button className="secondary-button" type="button" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
