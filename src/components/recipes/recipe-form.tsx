"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { saveRecipeAction } from "@/app/recipes/actions";
import { mealTypes, type HouseholdMemberRow, type RecipeDetails } from "@/lib/recipes/types";

function toIntegerInput(value: number | null) {
  return value === null ? "" : String(value);
}

export default function RecipeForm({
  members,
  recipe,
}: {
  members: HouseholdMemberRow[];
  recipe?: RecipeDetails;
}) {
  const [ingredients, setIngredients] = useState(
    recipe?.ingredients.length ? recipe.ingredients.map((ingredient) => ({
      name: ingredient.ingredient_name,
      quantity: ingredient.quantity ?? "",
      unit: ingredient.unit ?? "",
    })) : [{ name: "", quantity: "", unit: "" }],
  );
  const [instructions, setInstructions] = useState(
    recipe?.instructions.length
      ? recipe.instructions.map(({ instruction }) => ({ instruction }))
      : [{ instruction: "" }],
  );
  const [state, formAction, pending] = useActionState(saveRecipeAction, {});
  const [selectedPhoto, setSelectedPhoto] = useState<{ url: string; name: string } | null>(null);
  const [photoSelectionCleared, setPhotoSelectionCleared] = useState(false);
  const [currentPhotoError, setCurrentPhotoError] = useState(false);
  const [selectedPhotoError, setSelectedPhotoError] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedPhoto) return;
    return () => URL.revokeObjectURL(selectedPhoto.url);
  }, [selectedPhoto]);

  function moveInstruction(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= instructions.length) {
      return;
    }

    setInstructions((current) => {
      const reordered = [...current];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      return reordered;
    });
  }

  return (
    <form
      className="recipe-form"
      action={formAction}
      onReset={() => {
        if (selectedPhoto) {
          setSelectedPhoto(null);
          setPhotoSelectionCleared(true);
        }
      }}
    >
      {recipe && <input type="hidden" name="recipeId" value={recipe.id} />}
      <section className="form-section">
        <div className="form-section-heading">
          <span className="form-step">01</span>
          <div>
            <h2>The basics</h2>
            <p>Start with the recipe your family loves.</p>
          </div>
        </div>
        <div className="form-grid">
          <label className="form-field form-field-wide">
            <span>Recipe name <b aria-hidden="true">*</b></span>
            <input
              autoFocus
              defaultValue={recipe?.name ?? ""}
              maxLength={160}
              name="name"
              placeholder="e.g. Sunday tomato pasta"
              required
            />
          </label>
          <label className="form-field form-field-wide">
            <span>Description</span>
            <textarea
              defaultValue={recipe?.description ?? ""}
              maxLength={2000}
              name="description"
              placeholder="What makes this one special?"
              rows={3}
            />
          </label>
          <label className="form-field">
            <span>Owner <b aria-hidden="true">*</b></span>
            <select
              defaultValue={recipe?.owner_member_id ?? members[0]?.id ?? ""}
              name="ownerMemberId"
              required
            >
              <option value="" disabled>Choose a family member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>{member.display_name}</option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Meal type <b aria-hidden="true">*</b></span>
            <select defaultValue={recipe?.meal_type ?? "dinner"} name="mealType" required>
              {mealTypes.map((mealType) => (
                <option key={mealType.value} value={mealType.value}>{mealType.label}</option>
              ))}
            </select>
          </label>
          <label className="form-field form-field-wide">
            <span>Cuisine</span>
            <input
              defaultValue={recipe?.cuisine ?? ""}
              maxLength={80}
              name="cuisine"
              placeholder="e.g. Mediterranean"
            />
          </label>
          <fieldset className="visibility-fieldset form-field-wide">
            <legend>Who can see this recipe?</legend>
            <label className="visibility-option">
              <input
                type="radio"
                name="visibility"
                value="family"
                defaultChecked={recipe?.visibility !== "private"}
              />
              <span><strong>Shared with family</strong><small>Everyone in your household can see it.</small></span>
            </label>
            <label className="visibility-option">
              <input
                type="radio"
                name="visibility"
                value="private"
                defaultChecked={recipe?.visibility === "private"}
              />
              <span><strong>Private</strong><small>Only household administrators can see it.</small></span>
            </label>
          </fieldset>
        </div>
      </section>

      <section className="form-section">
        <div className="form-section-heading">
          <span className="form-step">02</span>
          <div>
            <h2>Ingredients</h2>
            <p>Add the ingredients and amounts you use.</p>
          </div>
        </div>
        <div className="ingredient-editor">
          <div className="ingredient-column-labels" aria-hidden="true">
            <span>Ingredient</span><span>Quantity</span><span>Unit</span><span />
          </div>
          {ingredients.map((ingredient, index) => (
            <div className="ingredient-row" key={`ingredient-${index}`}>
              <input
                aria-label={`Ingredient ${index + 1}`}
                name="ingredientName"
                value={ingredient.name}
                maxLength={160}
                onChange={(event) => {
                  const name = event.target.value;
                  setIngredients((current) => current.map((item, rowIndex) =>
                    rowIndex === index ? { ...item, name } : item,
                  ));
                }}
                placeholder="e.g. ripe tomatoes"
              />
              <input
                aria-label={`Quantity for ingredient ${index + 1}`}
                name="ingredientQuantity"
                value={ingredient.quantity}
                maxLength={80}
                onChange={(event) => {
                  const quantity = event.target.value;
                  setIngredients((current) => current.map((item, rowIndex) =>
                    rowIndex === index ? { ...item, quantity } : item,
                  ));
                }}
                placeholder="1½"
              />
              <input
                aria-label={`Unit for ingredient ${index + 1}`}
                name="ingredientUnit"
                value={ingredient.unit}
                maxLength={60}
                onChange={(event) => {
                  const unit = event.target.value;
                  setIngredients((current) => current.map((item, rowIndex) =>
                    rowIndex === index ? { ...item, unit } : item,
                  ));
                }}
                placeholder="cups"
              />
              <button
                className="icon-button row-remove"
                type="button"
                aria-label={`Remove ingredient ${index + 1}`}
                disabled={ingredients.length === 1}
                onClick={() => setIngredients((current) => current.filter((_, rowIndex) => rowIndex !== index))}
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <button
          className="add-row-button"
          type="button"
          onClick={() => setIngredients((current) => [...current, { name: "", quantity: "", unit: "" }])}
        >
          <Plus size={16} aria-hidden="true" /> Add ingredient
        </button>
      </section>

      <section className="form-section">
        <div className="form-section-heading">
          <span className="form-step">03</span>
          <div>
            <h2>How to make it</h2>
            <p>Put each instruction in the order you’ll follow it.</p>
          </div>
        </div>
        <div className="instruction-editor">
          {instructions.map((step, index) => (
            <div className="instruction-row" key={`instruction-${index}`}>
              <span className="instruction-number">{index + 1}</span>
              <textarea
                aria-label={`Instruction ${index + 1}`}
                name="instruction"
                value={step.instruction}
                maxLength={4000}
                onChange={(event) => {
                  const instruction = event.target.value;
                  setInstructions((current) => current.map((item, rowIndex) =>
                    rowIndex === index ? { instruction } : item,
                  ));
                }}
                placeholder="Describe this step..."
                rows={2}
              />
              <div className="instruction-controls">
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Move step ${index + 1} up`}
                  disabled={index === 0}
                  onClick={() => moveInstruction(index, -1)}
                >
                  <ArrowUp size={15} aria-hidden="true" />
                </button>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Move step ${index + 1} down`}
                  disabled={index === instructions.length - 1}
                  onClick={() => moveInstruction(index, 1)}
                >
                  <ArrowDown size={15} aria-hidden="true" />
                </button>
                <button
                  className="icon-button row-remove"
                  type="button"
                  aria-label={`Remove step ${index + 1}`}
                  disabled={instructions.length === 1}
                  onClick={() => setInstructions((current) => current.filter((_, rowIndex) => rowIndex !== index))}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <button
          className="add-row-button"
          type="button"
          onClick={() => setInstructions((current) => [...current, { instruction: "" }])}
        >
          <Plus size={16} aria-hidden="true" /> Add step
        </button>
      </section>

      <section className="form-section">
        <div className="form-section-heading">
          <span className="form-step">04</span>
          <div>
            <h2>One last thing</h2>
            <p>A few details to make this recipe easy to find.</p>
          </div>
        </div>
        <div className="form-grid">
          <label className="form-field">
            <span>Prep time <small>(minutes)</small></span>
            <input
              defaultValue={toIntegerInput(recipe?.prep_minutes ?? null)}
              min={0}
              name="prepMinutes"
              type="number"
            />
          </label>
          <label className="form-field">
            <span>Cook time <small>(minutes)</small></span>
            <input
              defaultValue={toIntegerInput(recipe?.cook_minutes ?? null)}
              min={0}
              name="cookMinutes"
              type="number"
            />
          </label>
          <label className="form-field">
            <span>Servings</span>
            <input
              defaultValue={toIntegerInput(recipe?.servings ?? null)}
              min={1}
              name="servings"
              type="number"
            />
          </label>
          <label className="form-field">
            <span>Tags <small>(separate with commas)</small></span>
            <input
              defaultValue={recipe?.tags.join(", ") ?? ""}
              maxLength={500}
              name="tags"
              placeholder="quick, family favorite"
            />
          </label>
          <label className="form-field form-field-wide">
            <span>Source URL <small>(optional)</small></span>
            <input
              defaultValue={recipe?.source_url ?? ""}
              name="sourceUrl"
              placeholder="https://..."
              type="url"
            />
          </label>
          <div className="form-field form-field-wide">
            <span>Recipe photo <small>(JPG, PNG, WebP, or AVIF; up to 8 MB)</small></span>
            {recipe?.photoUrl && !selectedPhoto && (
              <div className="current-recipe-photo">
                {currentPhotoError ? (
                  <p className="photo-preview-error" role="alert">Couldn’t display the current photo.</p>
                ) : (
                  <Image
                    src={recipe.photoUrl}
                    alt="Current saved recipe photo"
                    width={160}
                    height={110}
                    unoptimized
                    onError={() => setCurrentPhotoError(true)}
                  />
                )}
                <div className="recipe-photo-details">
                  <span>Current saved photo</span>
                  <label className="remove-photo-option">
                    <input type="checkbox" name="removePhoto" />
                    Remove current photo
                  </label>
                </div>
              </div>
            )}
            {selectedPhoto && (
              <div className="current-recipe-photo">
                {selectedPhotoError ? (
                  <p className="photo-preview-error" role="alert">Couldn’t preview this photo. Try another image.</p>
                ) : (
                  <Image
                    src={selectedPhoto.url}
                    alt="Selected recipe photo preview"
                    width={160}
                    height={110}
                    unoptimized
                    onError={() => setSelectedPhotoError(true)}
                  />
                )}
                <div className="recipe-photo-details">
                  <span>New photo preview</span>
                  <p role="status">
                    {selectedPhoto.name} selected. Save the recipe to upload it
                    {recipe?.photoUrl ? " and replace the current photo" : ""}.
                  </p>
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => {
                      if (photoInputRef.current) photoInputRef.current.value = "";
                      setSelectedPhoto(null);
                    }}
                  >
                    Clear selection
                  </button>
                </div>
              </div>
            )}
            {photoSelectionCleared && (
              <p role="status">The photo selection was cleared. Choose it again before saving.</p>
            )}
            <label className="photo-input">
              <ImagePlus size={18} aria-hidden="true" />
              <span>{recipe?.photoUrl ? "Choose a new photo" : "Choose a photo"}</span>
              <input
                accept="image/jpeg,image/png,image/webp,image/avif"
                name="photo"
                ref={photoInputRef}
                type="file"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  setPhotoSelectionCleared(false);
                  setSelectedPhotoError(false);
                  setSelectedPhoto(file ? {
                    url: URL.createObjectURL(file),
                    name: file.name,
                  } : null);
                }}
              />
            </label>
          </div>
        </div>
      </section>

      {state.error && (
        <p className="form-feedback is-error" role="alert">{state.error}</p>
      )}
      <div className="recipe-form-footer">
        <Link className="text-button" href={recipe ? `/recipes/${recipe.id}` : "/recipes"}>
          Cancel
        </Link>
        <button className="primary-button" disabled={pending || members.length === 0} type="submit">
          {pending ? "Saving recipe…" : recipe ? "Save changes" : "Save recipe"}
        </button>
      </div>
    </form>
  );
}
