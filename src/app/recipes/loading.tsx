export default function RecipesLoading() {
  return (
    <section className="recipes-page" aria-label="Loading recipes">
      <div className="recipe-loading-heading" />
      <div className="recipe-loading-filters" />
      <div className="recipe-grid">
        {[0, 1, 2].map((item) => (
          <div className="recipe-loading-card" key={item}>
            <div className="recipe-loading-photo" />
            <div className="recipe-loading-copy" />
            <div className="recipe-loading-copy short" />
          </div>
        ))}
      </div>
    </section>
  );
}
