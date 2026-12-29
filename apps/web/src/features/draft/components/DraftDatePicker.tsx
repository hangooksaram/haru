"use client";

import { useState } from "react";

import { CalendarDays } from "lucide-react";
import { ko } from "react-day-picker/locale";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DATE_TEXT_FORMATS,
  DEFAULT_DATE_TEXT_FORMAT,
  formatDateText,
  parseDateText,
} from "@/features/draft/lib/basic-info-date";
import { cn } from "@/lib/utils";

import type { DateTextFormat } from "@/features/draft/lib/basic-info-date";

type Props = {
  id: string;
  value: string;
  onChange: (text: string) => void;
  onClose: () => void;
  ref?: React.Ref<HTMLButtonElement>;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

// 기본정보 날짜 칸. 달력으로만 고르고, 고른 날짜를 유저가 고른 형식의 문자열로 넘긴다.
export function DraftDatePicker({
  id,
  value,
  onChange,
  onClose,
  ref,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: Props) {
  const parsed = parseDateText(value);
  const [open, setOpen] = useState(false);
  const [dateFormat, setDateFormat] = useState<DateTextFormat>(
    parsed?.dateFormat ?? DEFAULT_DATE_TEXT_FORMAT,
  );
  // 형식 칩에 보여줄 예시 날짜. 아직 고르지 않았으면 오늘로 보여준다.
  const sampleDate = parsed?.date ?? new Date();

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) onClose();
  }

  function handleFormatSelect(nextFormat: DateTextFormat) {
    setDateFormat(nextFormat);
    if (parsed) onChange(formatDateText(parsed.date, nextFormat));
  }

  function handleDateSelect(date: Date | undefined) {
    if (!date) return;
    onChange(formatDateText(date, dateFormat));
    handleOpenChange(false);
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        {/* 정책: 기본정보 입력칸과 같은 스타일(크기, 기본 테두리, 포커스 테두리, 글꼴)로 노출한다. */}
        <button
          id={id}
          ref={ref}
          type="button"
          // 버튼은 aria-invalid를 지원하지 않아 스타일용 data 속성으로 표시한다.
          data-invalid={ariaInvalid || undefined}
          aria-describedby={ariaDescribedBy}
          className={cn(
            "border-input-border bg-background inset-ring-foreground data-invalid:border-destructive data-invalid:inset-ring-destructive focus-visible:border-foreground data-[state=open]:border-foreground dark:bg-input/30 flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-left text-base transition-[border-color,box-shadow] duration-250 outline-none md:focus-visible:inset-ring-1 md:data-[state=open]:inset-ring-1",
            value === "" && "text-muted-foreground",
          )}
        >
          <span className="truncate">{value || "날짜를 선택해 주세요"}</span>
          <CalendarDays
            className="text-muted-foreground size-4 shrink-0"
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-3">
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs">표시 형식</p>
          <div className="grid grid-cols-2 gap-1.5">
            {DATE_TEXT_FORMATS.map((format) => (
              <Button
                key={format}
                type="button"
                size="sm"
                variant={format === dateFormat ? "selected" : "secondary"}
                aria-pressed={format === dateFormat}
                onClick={() => handleFormatSelect(format)}
              >
                {formatDateText(sampleDate, format)}
              </Button>
            ))}
          </div>
        </div>
        <Calendar
          mode="single"
          locale={ko}
          selected={parsed?.date}
          defaultMonth={parsed?.date}
          onSelect={handleDateSelect}
          className="mt-2 p-0"
        />
      </PopoverContent>
    </Popover>
  );
}
