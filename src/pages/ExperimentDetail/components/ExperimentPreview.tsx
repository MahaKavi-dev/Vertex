import type { ExperimentPreview as ExperimentPreviewType } from "../../../modules/experiments/experimentRegistry";
import ProjectilePreview from "./ProjectilePreview";
import GenericPreview from "./GenericPreview";

interface ExperimentPreviewProps {
  preview: ExperimentPreviewType;
  experimentName: string;
  categoryName: string;
}

export default function ExperimentPreview({
  preview,
  experimentName,
  categoryName,
}: ExperimentPreviewProps) {
  if (preview.type === "projectile") {
    return <ProjectilePreview />;
  }

  return (
    <GenericPreview
      preview={preview}
      experimentName={experimentName}
      categoryName={categoryName}
    />
  );
}
