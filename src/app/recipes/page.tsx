import { BookOpen } from "lucide-react";
import DestinationPlaceholder from "@/components/destination-placeholder";

export default function RecipesPage() {
  return (
    <DestinationPlaceholder
      eyebrow="Keep the good ones close"
      title="Recipes"
      description="A cozy home for the recipes your family asks for again and again."
      icon={BookOpen}
    />
  );
}
