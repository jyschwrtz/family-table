"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";
import { deleteRecipeAction } from "@/app/recipes/actions";

export default function DeleteRecipeForm({ recipeId }: { recipeId: string }) {
  const [state, formAction, pending] = useActionState(deleteRecipeAction, {});

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm("Delete this recipe? This can’t be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="recipeId" value={recipeId} />
      <button className="danger-button" disabled={pending} type="submit">
        <Trash2 size={16} aria-hidden="true" />
        {pending ? "Deleting…" : "Delete recipe"}
      </button>
      {state.error && <p className="form-feedback is-error" role="alert">{state.error}</p>}
    </form>
  );
}
