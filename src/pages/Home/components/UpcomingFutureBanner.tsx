import {
  Lightbulb,
  FlaskConical,
  Cog,
} from "lucide-react";

export const UpcomingFutureBanner: React.FC = () => {
  return (
    <section className="home-future">

      <div className="future-copy">

        <div className="future-icon">
          <Lightbulb size={18} />
        </div>

        <div>
          <h3>More science is on the way.</h3>
          <p>
            Chemistry and Mechanisms laboratories are currently in development.
          </p>
        </div>

      </div>

      <div className="future-domains">

        <div className="future-domain">
          <FlaskConical size={14} />
          <span>Chemistry</span>
          <small>Coming soon</small>
        </div>

        <div className="future-domain">
          <Cog size={14} />
          <span>Mechanisms</span>
          <small>Coming soon</small>
        </div>

      </div>

    </section>
  );
};