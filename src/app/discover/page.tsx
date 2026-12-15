import { Compass } from "lucide-react";
import DestinationPlaceholder from "@/components/destination-placeholder";

export default function DiscoverPage() {
  return (
    <DestinationPlaceholder
      eyebrow="Find a new favorite"
      title="Discover"
      description="Explore delicious ideas and find meals everyone around your table will enjoy."
      icon={Compass}
    />
  );
}
