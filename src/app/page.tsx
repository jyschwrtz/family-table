import { ArrowDownRight, Leaf, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div className="home-page">
      <div className="welcome-copy">
        <p className="eyebrow">A happier table starts here</p>
        <h1>Good food.<br />Shared often.</h1>
        <p className="page-description">
          Make room for the meals, little rituals, and everyday moments that
          bring your family together.
        </p>
      </div>

      <section className="welcome-card" aria-label="Welcome to Family Table">
        <div className="welcome-card-copy">
          <span className="welcome-kicker"><Sparkles size={15} /> Welcome to your table</span>
          <h2>More joy in<br />every bite.</h2>
          <p>
            Discover new favorites, keep your recipes close, and make a plan
            that works for your whole family.
          </p>
        </div>
        <div className="bowl-art" aria-hidden="true">
          <span className="bowl-leaf bowl-leaf-one" />
          <span className="bowl-leaf bowl-leaf-two" />
          <span className="bowl-leaf bowl-leaf-three" />
          <span className="bowl-tomato" />
          <span className="bowl-shape" />
          <span className="bowl-shadow" />
        </div>
        <div className="welcome-card-foot">
          <span><Leaf size={15} /> Made for your family</span>
          <ArrowDownRight size={19} aria-hidden="true" />
        </div>
      </section>

      <p className="home-note">
        <span className="note-mark">“</span>
        The best memories are made around the table.
      </p>
    </div>
  );
}
