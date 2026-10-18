'use client';

import { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, ChevronDown } from 'lucide-react';

// ─── helpers ────────────────────────────────────────────────────────────────

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}
function firstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay(); // 0 = Sunday
}
function parseYMD(iso: string): { y: number; m: number; d: number } | null {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: m - 1, d };
}
function toISO(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}
function formatDisplay(iso: string) {
  const p = parseYMD(iso);
  if (!p) return '';
  return `${String(p.d).padStart(2, '0')} ${MONTHS[p.m].slice(0, 3)} ${p.y}`;
}

// ─── props ───────────────────────────────────────────────────────────────────

interface DatePickerProps {
  value: string;           // ISO "YYYY-MM-DD"
  onChange: (iso: string) => void;
  placeholder?: string;
  maxDate?: Date;
  minDate?: Date;
  hasError?: boolean;
}

// ─── component ───────────────────────────────────────────────────────────────

export function DatePicker({
  value,
  onChange,
  placeholder = 'Select date',
  maxDate = new Date(),
  minDate,
  hasError = false,
}: DatePickerProps) {
  const today = new Date();
  const parsed = parseYMD(value);

  // Initialise view to selected date, or current month
  const [viewYear,  setViewYear]  = useState(parsed?.y ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsed?.m ?? today.getMonth());
  const [open, setOpen] = useState(false);
  const [showYearPicker, setShowYearPicker] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const [dropUp, setDropUp] = useState(false);

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setShowYearPicker(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Smart direction detection (dropUp if space below < 320px)
  useEffect(() => {
    if (open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      setDropUp(spaceBelow < 320);
    }
  }, [open]);

  // Sync view when value changes externally
  useEffect(() => {
    const p = parseYMD(value);
    if (p) { setViewYear(p.y); setViewMonth(p.m); }
  }, [value]);

  // ── navigation ──────────────────────────────────────────────────────────

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  }

  // ── day selection ────────────────────────────────────────────────────────

  function selectDay(day: number) {
    const iso = toISO(viewYear, viewMonth, day);
    onChange(iso);
    setOpen(false);
    setShowYearPicker(false);
  }

  function isDayDisabled(day: number) {
    const d = new Date(viewYear, viewMonth, day);
    if (maxDate && d > maxDate) return true;
    if (minDate && d < minDate) return true;
    return false;
  }

  function isToday(day: number) {
    return (
      day === today.getDate() &&
      viewMonth === today.getMonth() &&
      viewYear === today.getFullYear()
    );
  }

  function isSelected(day: number) {
    return (
      parsed &&
      day === parsed.d &&
      viewMonth === parsed.m &&
      viewYear === parsed.y
    );
  }

  // ── year range for picker ────────────────────────────────────────────────
  const currentYear = today.getFullYear();
  const minYear = minDate ? minDate.getFullYear() : currentYear - 100;
  const maxYear = maxDate ? maxDate.getFullYear() : currentYear;
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => maxYear - i);

  // ── grid ─────────────────────────────────────────────────────────────────
  const firstDay  = firstDayOfMonth(viewYear, viewMonth);
  const totalDays = daysInMonth(viewYear, viewMonth);
  const blanks    = firstDay; // leading blanks (Sun = 0)
  const cells     = blanks + totalDays;
  const rows      = Math.ceil(cells / 7);

  return (
    <div ref={containerRef} className='relative'>
      {/* ── Trigger button ── */}
      <button
        type='button'
        onClick={() => { setOpen((o) => !o); setShowYearPicker(false); }}
        className={`w-full flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs sm:text-sm transition-all ${
          open
            ? 'border-blue-500 ring-2 ring-blue-500/15 bg-blue-50/30 dark:bg-blue-950/10'
            : hasError
            ? 'border-red-400'
            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
        } bg-gray-50 dark:bg-gray-800`}
      >
        <Calendar className={`h-4 w-4 shrink-0 ${value ? 'text-blue-500' : 'text-gray-400'}`} />
        <span className={`flex-1 font-medium ${value ? 'text-gray-900 dark:text-white' : 'text-gray-400'}`}>
          {value ? formatDisplay(value) : placeholder}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {/* ── Dropdown panel ── */}
      {open && (
        <div className={`absolute left-0 z-50 w-72 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl shadow-gray-200/60 dark:shadow-black/40 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
          dropUp ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]'
        }`}>

          {/* ── Month / Year header ── */}
          <div className='flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white'>
            <button
              type='button'
              onClick={prevMonth}
              className='p-1 rounded-lg hover:bg-white/20 transition-colors'
            >
              <ChevronLeft className='h-4 w-4' />
            </button>

            <button
              type='button'
              onClick={() => setShowYearPicker((s) => !s)}
              className='flex items-center gap-1.5 font-bold text-sm hover:bg-white/20 px-2 py-1 rounded-lg transition-colors'
            >
              <span>{MONTHS[viewMonth]} {viewYear}</span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showYearPicker ? 'rotate-180' : ''}`} />
            </button>

            <button
              type='button'
              onClick={nextMonth}
              className='p-1 rounded-lg hover:bg-white/20 transition-colors'
              disabled={
                viewYear === maxYear && viewMonth >= (maxDate?.getMonth() ?? 11)
              }
            >
              <ChevronRight className='h-4 w-4' />
            </button>
          </div>

          {/* ── Year picker overlay ── */}
          {showYearPicker ? (
            <div className='max-h-52 overflow-y-auto p-3'>
              <div className='grid grid-cols-3 gap-1.5'>
                {years.map((yr) => (
                  <button
                    key={yr}
                    type='button'
                    onClick={() => { setViewYear(yr); setShowYearPicker(false); }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                      yr === viewYear
                        ? 'bg-blue-500 text-white'
                        : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* ── Day labels ── */}
              <div className='grid grid-cols-7 gap-0 px-3 pt-3 pb-1'>
                {DAY_LABELS.map((d) => (
                  <div key={d} className='text-center text-[10px] font-bold text-gray-400 dark:text-gray-500 py-0.5'>
                    {d}
                  </div>
                ))}
              </div>

              {/* ── Day grid ── */}
              <div className='grid grid-cols-7 gap-0 px-3 pb-3'>
                {Array.from({ length: rows * 7 }).map((_, idx) => {
                  const day = idx - blanks + 1;
                  const valid = day >= 1 && day <= totalDays;
                  const disabled = valid && isDayDisabled(day);
                  const todayCell = valid && isToday(day);
                  const selectedCell = valid && isSelected(day);

                  return (
                    <button
                      key={idx}
                      type='button'
                      disabled={!valid || disabled}
                      onClick={() => valid && !disabled && selectDay(day)}
                      className={`h-8 w-8 mx-auto rounded-full text-[11px] font-semibold transition-all ${
                        !valid
                          ? 'invisible'
                          : selectedCell
                          ? 'bg-blue-500 text-white shadow-md shadow-blue-500/30 font-bold'
                          : todayCell
                          ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 font-bold ring-1 ring-blue-400'
                          : disabled
                          ? 'text-gray-200 dark:text-gray-700 cursor-not-allowed'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {valid ? day : ''}
                    </button>
                  );
                })}
              </div>

              {/* ── Quick shortcuts ── */}
              <div className='flex items-center justify-between px-4 py-2 border-t border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30'>
                <button
                  type='button'
                  onClick={() => {
                    setViewYear(currentYear - 25);
                    setViewMonth(today.getMonth());
                  }}
                  className='text-[10px] text-gray-400 hover:text-blue-500 font-medium transition-colors'
                >
                  ~25 yrs ago
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setViewYear(currentYear - 30);
                    setViewMonth(today.getMonth());
                  }}
                  className='text-[10px] text-gray-400 hover:text-blue-500 font-medium transition-colors'
                >
                  ~30 yrs ago
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setViewYear(currentYear - 35);
                    setViewMonth(today.getMonth());
                  }}
                  className='text-[10px] text-gray-400 hover:text-blue-500 font-medium transition-colors'
                >
                  ~35 yrs ago
                </button>
                {value && (
                  <button
                    type='button'
                    onClick={() => { onChange(''); }}
                    className='text-[10px] text-red-400 hover:text-red-500 font-medium transition-colors'
                  >
                    Clear
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
