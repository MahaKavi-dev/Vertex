import { useState } from "react";
import { Sparkles, ArrowUpRight } from "lucide-react";

export interface AskVertexSurfaceProps {
  onSearch?: (query: string) => void;
}

export const AskVertexSurface: React.FC<AskVertexSurfaceProps> = ({
  onSearch,
}) => {
  const [query, setQuery] = useState("");

  const presetQueries = [
    "Projectile motion",
    "Gravity = 9.81 m/s²",
    "Kinematic formulas",
  ];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const value = query.trim();

    if (value && onSearch) {
      onSearch(value);
    }
  };

  return (
    <section className="ask-vertex">

      <div className="ask-header">
        <div className="ask-title">
          <div className="ask-icon">
            <Sparkles size={16} />
          </div>

          <div>
            <h2>Ask VERTEX</h2>
            <p>Learn something new.</p>
          </div>
        </div>

        <span className="ask-badge">
          AI Assistant
        </span>
      </div>

      <form
        onSubmit={handleSubmit}
        className="ask-form"
      >
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ask about an experiment, concept or result..."
          aria-label="Ask VERTEX"
        />

        <button
          type="submit"
          aria-label="Ask VERTEX"
          disabled={!query.trim()}
        >
          <ArrowUpRight size={17} />
        </button>
      </form>

      <div className="ask-suggestions">
        <span>Try</span>

        {presetQueries.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setQuery(preset)}
          >
            {preset}
          </button>
        ))}
      </div>

    </section>
  );
};