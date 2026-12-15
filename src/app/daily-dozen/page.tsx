import { Leaf } from "lucide-react";
import DestinationPlaceholder from "@/components/destination-placeholder";

export default function DailyDozenPage() {
  return (
    <DestinationPlaceholder
      eyebrow="Small steps, every day"
      title="Daily Dozen"
      description="A gentle way to keep track of the nourishing foods you enjoy throughout the day."
      icon={Leaf}
    />
  );
}
