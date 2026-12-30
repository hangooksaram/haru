import { Badge } from "@/components/ui/badge";
import { getTargetEnvironment } from "@/lib/getTargetEnvironment";

export function EnvironmentBadge() {
  const { label, isProduction, database } = getTargetEnvironment();

  return (
    <Badge variant={isProduction ? "destructive" : "secondary"}>
      {label} · DB {database}
    </Badge>
  );
}
