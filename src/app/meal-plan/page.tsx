import { CalendarDays } from "lucide-react";
import DestinationPlaceholder from "@/components/destination-placeholder";

export default function MealPlanPage() {
  return (
    <DestinationPlaceholder
      eyebrow="Make the week yours"
      title="Meal Plan"
      description="Bring a little calm to the week with a meal plan that fits your family’s rhythm."
      icon={CalendarDays}
    />
  );
}
