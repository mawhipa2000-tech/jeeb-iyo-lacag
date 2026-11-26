import { type LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  variant: 'income' | 'expense' | 'balance';
}

const variantClasses = {
  income: 'bg-success/10 text-success',
  expense: 'bg-destructive/10 text-destructive',
  balance: 'bg-primary/10 text-primary',
};

export default function StatCard({ label, value, icon: Icon, variant }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <div className={`rounded-lg p-2 ${variantClasses[variant]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-xl font-bold text-card-foreground">{value}</p>
    </div>
  );
}
