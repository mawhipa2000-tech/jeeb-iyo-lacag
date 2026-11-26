import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { isAfterCurrentMonth } from '@/lib/monthRange';

interface MonthYearPickerProps {
  year: number;
  /** 0-11, same convention as Date.getMonth() */
  month: number;
  locale: string;
  onChange: (year: number, month: number) => void;
}

export default function MonthYearPicker({ year, month, locale, onChange }: MonthYearPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(year);
  const now = React.useMemo(() => new Date(), []);

  React.useEffect(() => {
    if (open) setViewYear(year);
  }, [open, year]);

  const monthNames = React.useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) =>
        new Date(viewYear, i, 1).toLocaleDateString(locale, { month: 'short' }),
      ),
    [viewYear, locale],
  );

  const label = React.useMemo(
    () => new Date(year, month, 1).toLocaleDateString(locale, { month: 'long', year: 'numeric' }),
    [year, month, locale],
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-2 px-3 font-semibold"
          aria-label={t('selectMonth')}
        >
          <Calendar className="h-4 w-4 text-primary" />
          <span className="capitalize">{label}</span>
          <ChevronRight className="h-3.5 w-3.5 rotate-90 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="center" className={cn('w-auto p-3 pointer-events-auto')}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setViewYear((y) => y - 1)}
            aria-label={t('previousYear')}
            className="rounded-md p-1.5 text-foreground hover:bg-muted"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-bold tabular-nums text-foreground">{viewYear}</span>
          <button
            type="button"
            onClick={() => setViewYear((y) => y + 1)}
            disabled={isAfterCurrentMonth(viewYear + 1, 0, now)}
            aria-label={t('nextYear')}
            className="rounded-md p-1.5 text-foreground hover:bg-muted disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {monthNames.map((name, i) => {
            const disabled = isAfterCurrentMonth(viewYear, i, now);
            const selected = viewYear === year && i === month;
            return (
              <button
                key={name + i}
                type="button"
                disabled={disabled}
                onClick={() => {
                  onChange(viewYear, i);
                  setOpen(false);
                }}
                className={cn(
                  'rounded-lg px-2 py-2 text-xs font-semibold capitalize transition-colors',
                  selected ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted',
                  disabled && 'cursor-not-allowed opacity-30 hover:bg-transparent',
                )}
              >
                {name}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
