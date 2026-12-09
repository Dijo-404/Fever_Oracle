import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  context?: string;
  valueClassName?: string;
}

// Label, one big tabular figure, one context line. No icons or decoration.
export const StatCard = ({ label, value, context, valueClassName }: StatCardProps) => (
  <Card className="p-5">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className={cn("mt-2 text-3xl font-medium tabular-nums", valueClassName)}>{value}</p>
    {context && <p className="mt-1 text-xs text-faint">{context}</p>}
  </Card>
);

export default StatCard;
