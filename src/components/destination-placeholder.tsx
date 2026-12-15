import type { LucideIcon } from "lucide-react";

type DestinationPlaceholderProps = {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export default function DestinationPlaceholder({
  eyebrow,
  title,
  description,
  icon: Icon,
}: DestinationPlaceholderProps) {
  return (
    <section className="destination-page">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="page-description">{description}</p>
      <div className="destination-card">
        <span className="destination-icon"><Icon size={24} strokeWidth={1.7} /></span>
        <div>
          <h2>Coming to your table</h2>
          <p>This space is ready for the things your family will love.</p>
        </div>
      </div>
    </section>
  );
}
