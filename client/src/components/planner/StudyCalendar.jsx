import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const dayKeyUtc = (value) => {
  const d = new Date(value);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
};

export default function StudyCalendar({ days = [], activeDayIndex = 0, onSelectDay }) {
  const initialDate = useMemo(() => {
    const target = days[activeDayIndex]?.date || days[0]?.date || new Date();
    const d = new Date(target);
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
  }, [days, activeDayIndex]);

  const [view, setView] = useState(initialDate);

  const dayByKey = useMemo(() => {
    const map = new Map();
    days.forEach((day, idx) => {
      map.set(dayKeyUtc(day.date), { day, idx });
    });
    return map;
  }, [days]);

  const todayKey = dayKeyUtc(new Date());
  const firstDayOfMonth = new Date(Date.UTC(view.year, view.month, 1));
  const startWeekday = firstDayOfMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(view.year, view.month + 1, 0)).getUTCDate();

  const cells = [];
  for (let i = 0; i < startWeekday; i += 1) {
    cells.push({ empty: true, key: `pad-${i}` });
  }
  for (let dom = 1; dom <= daysInMonth; dom += 1) {
    const key = `${view.year}-${String(view.month + 1).padStart(2, '0')}-${String(dom).padStart(2, '0')}`;
    const entry = dayByKey.get(key) || null;
    cells.push({ empty: false, dom, key, entry });
  }

  const monthLabel = firstDayOfMonth.toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });

  const shiftMonth = (delta) => {
    setView((prev) => {
      const nextDate = new Date(Date.UTC(prev.year, prev.month + delta, 1));
      return { year: nextDate.getUTCFullYear(), month: nextDate.getUTCMonth() };
    });
  };

  return (
    <section className="planner-calendar-card" aria-label="Study plan calendar">
      <div className="planner-cal-header">
        <div>
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{monthLabel}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Click any scheduled day to inspect or manage its tasks
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="dsa-icon-btn"
            aria-label="Previous month"
            onClick={() => shiftMonth(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="dsa-icon-btn"
            aria-label="Next month"
            onClick={() => shiftMonth(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="planner-cal-grid">
        {WEEKDAYS.map((wd) => (
          <div key={wd} className="planner-cal-weekday">{wd}</div>
        ))}

        {cells.map((cell) => {
          if (cell.empty) {
            return <div key={cell.key} className="planner-cal-cell is-empty" aria-hidden="true" />;
          }

          if (!cell.entry) {
            return (
              <div key={cell.key} className={`planner-cal-cell is-outside-plan ${cell.key === todayKey ? 'is-today' : ''}`}>
                <span className="planner-cal-date">{cell.dom}</span>
              </div>
            );
          }

          const { day, idx } = cell.entry;
          const total = day.tasks.length;
          const done = day.tasks.filter((t) => t.isCompleted).length;
          const allDone = total > 0 && done === total;
          const isPast = cell.key < todayKey;
          const hasMissed = isPast && done < total;

          const cls = [
            'planner-cal-cell',
            cell.key === todayKey ? 'is-today' : '',
            idx === activeDayIndex ? 'is-selected' : '',
            allDone ? 'is-complete' : hasMissed ? 'is-missed' : ''
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={cell.key}
              type="button"
              className={cls}
              onClick={() => onSelectDay(idx)}
              aria-label={`Day ${day.dayNumber}: ${done} of ${total} ${total === 1 ? 'task' : 'tasks'} done`}
            >
              <span className="planner-cal-date">
                <span>{cell.dom}</span>
                <span style={{ fontSize: '0.66rem', color: 'var(--primary)' }}>D{day.dayNumber}</span>
              </span>
              <span className="planner-cal-meta">
                {done}/{total} done
              </span>
              {day.isLightDay && (
                <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>Light</span>
              )}
              {hasMissed && (
                <span style={{ fontSize: '0.62rem', color: '#d97706', fontWeight: 700 }}>Missed</span>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
        <span>Blue border = Today</span>
        <span>Green = Completed</span>
        <span>Amber = Missed tasks</span>
        <span>Click any D# cell to open its tasks</span>
      </div>
    </section>
  );
}
