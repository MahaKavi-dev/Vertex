import { Compass, Sparkles } from "lucide-react";
import type { ExperimentDefinition } from "../../../modules/experiments/experimentRegistry";
import ExperimentVideoPlayer from "./ExperimentVideoPlayer";

export default function ExperimentDetailPreview({
  experiment,
}: {
  experiment: ExperimentDefinition;
}) {
  return (
    <>
      <section className="preview-section-wrapper">
        <div className="section-header">
          <div className="section-title">
            <Sparkles size={16} />
            <span>Educational Video Explainer</span>
          </div>
          <p className="section-subtitle">
            Watch key physical concepts in action before launching into the interactive 3D laboratory.
          </p>
        </div>

        <ExperimentVideoPlayer
          video={experiment.video}
          experimentName={experiment.name}
          categoryName={experiment.categoryName}
        />
      </section>

      <section className="whats-happening-section">
        <div className="section-header">
          <div className="section-title">
            <Compass size={16} />
            <span>What's Happening in This Experiment?</span>
          </div>
          <p className="section-subtitle">
            Visual breakdown of the underlying physical mechanism.
          </p>
        </div>

        <div className="whats-happening-grid">
          <div className="concept-step-card">
            <div className="step-number">01</div>
            <div className="step-content">
              <h4>Initial Launch Vector</h4>
              <p>
                Object is launched at speed v₀. Horizontal velocity remains constant in ideal conditions due to zero horizontal net force.
              </p>
            </div>
          </div>

          <div className="concept-step-card">
            <div className="step-number">02</div>
            <div className="step-content">
              <h4>Gravitational Acceleration</h4>
              <p>
                Uniform acceleration (g = 9.81 m/s²) continuously accelerates the object downward, increasing vertical speed over time.
              </p>
            </div>
          </div>

          <div className="concept-step-card">
            <div className="step-number">03</div>
            <div className="step-content">
              <h4>Parabolic Arc Trajectory</h4>
              <p>
                Superposition of orthogonal constant horizontal speed and accelerated vertical fall produces a parabolic trajectory curve.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
