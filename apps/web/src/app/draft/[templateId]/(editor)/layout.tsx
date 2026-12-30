import { DraftEditorShell } from "@/features/draft/components/DraftEditorShell";
import { DraftPreviewProvider } from "@/features/draft/components/DraftPreviewProvider";

type Props = {
  children: React.ReactNode;
  params: Promise<{ templateId: string }>;
};

export default async function DraftEditorLayout({ children, params }: Props) {
  const { templateId } = await params;

  return (
    <DraftPreviewProvider templateId={templateId}>
      <DraftEditorShell>{children}</DraftEditorShell>
    </DraftPreviewProvider>
  );
}
