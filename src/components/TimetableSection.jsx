import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

const DAY_SEQUENCE = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const STATUS_LABELS = {
  C: 'Compulsory',
  E: 'Elective',
  R: 'Required',
};

export default function TimetableSection({
  slots = [],
  loading = false,
  error = '',
  mode = 'student', // 'student' | 'lecturer'
  title = 'Lecture Timetable',
}) {
  const todayName = useMemo(
    () => new Date().toLocaleDateString('en-US', { weekday: 'long' }),
    []
  );
  const [selectedDay, setSelectedDay] = useState('All');

  const availableDays = useMemo(() => {
    const present = new Set(slots.map((s) => s.day_of_week).filter(Boolean));
    return DAY_SEQUENCE.filter((d) => present.has(d));
  }, [slots]);

  const groupedByDay = useMemo(() => {
    const filtered =
      selectedDay === 'All'
        ? slots
        : slots.filter((slot) => slot.day_of_week === selectedDay);

    const map = new Map();
    filtered.forEach((slot) => {
      const day = slot.day_of_week || 'Other';
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(slot);
    });
    return [...map.entries()];
  }, [slots, selectedDay]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h3 className="font-headline-sm text-xl text-on-surface">{title}</h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {mode === 'lecturer'
              ? 'Your weekly teaching schedule across departments and levels. Schedule live sessions ahead of time.'
              : 'Your weekly lecture schedule matched to your department, level, and semester.'}
          </p>
        </div>

        {availableDays.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedDay('All')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                selectedDay === 'All'
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              All Days
            </button>
            {availableDays.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  selectedDay === day
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <p className="text-on-surface-variant text-sm">Loading lecture timetable…</p>
      ) : error ? (
        <p role="alert" className="rounded-xl bg-error/10 px-4 py-3 text-sm text-error">
          {error}
        </p>
      ) : slots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-outline-variant p-8 text-center text-on-surface-variant">
          <span className="material-symbols-outlined text-3xl mb-2 opacity-60">calendar_month</span>
          <p className="font-semibold text-sm">No lecture timetable entries found yet</p>
          <p className="text-xs mt-1">
            {mode === 'lecturer'
              ? 'Timetable slots matched to your courses will appear here once published.'
              : 'Your department and level lecture timetable will appear here once published.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDay.map(([day, daySlots]) => (
            <div
              key={day}
              className="rounded-2xl border border-outline-variant bg-surface-container-lowest overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 py-3 bg-surface-container border-b border-outline-variant">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-lg">
                    event
                  </span>
                  <h4 className="font-bold text-on-surface text-sm uppercase tracking-wider">
                    {day}
                  </h4>
                  {day === todayName && (
                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                      Today
                    </span>
                  )}
                </div>
                <span className="text-xs text-on-surface-variant">
                  {daySlots.length} {daySlots.length === 1 ? 'lecture' : 'lectures'}
                </span>
              </div>

              <div className="divide-y divide-outline-variant/40">
                {daySlots.map((slot) => {
                  const departments = slot.departments || (slot.department ? [slot.department] : []);
                  const deptDisplay =
                    slot.department_summary ||
                    (departments.length > 1
                      ? `${departments.slice(0, 2).join(', ')} +${departments.length - 2} more`
                      : departments[0] || '');

                  return (
                    <div
                      key={`${slot.id}-${slot.course_code}-${slot.start_time}`}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-surface-container-low/60 transition-colors"
                    >
                      <div className="flex flex-col xs:flex-row sm:flex-row sm:items-start gap-3 sm:gap-4 min-w-0">
                        <div className="sm:min-w-[118px] rounded-xl bg-primary/10 px-3 py-2 text-center shrink-0 self-start">
                          <p className="text-xs font-bold text-primary">
                            {slot.start_time_label}
                          </p>
                          <p className="text-[11px] text-on-surface-variant">
                            to {slot.end_time_label}
                          </p>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md">
                              {slot.course_code}
                            </span>
                            {slot.units && (
                              <span className="text-xs text-on-surface-variant">
                                {slot.units} unit{slot.units === 1 ? '' : 's'}
                              </span>
                            )}
                            {slot.status && (
                              <span className="text-[11px] rounded-md bg-surface-container px-2 py-0.5 text-on-surface-variant">
                                {STATUS_LABELS[slot.status.toUpperCase()] || slot.status}
                              </span>
                            )}
                          </div>
                          <h5 className="font-semibold text-on-surface mt-1">
                            {slot.course_title}
                          </h5>
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            {mode === 'lecturer'
                              ? `Level ${slot.level}${deptDisplay ? ` · ${deptDisplay}` : ''}`
                              : slot.lecturer_name
                                ? `Lecturer: ${slot.lecturer_name}`
                                : 'Lecturer TBA'}
                          </p>
                        </div>
                      </div>

                      {mode === 'lecturer' && (
                        <div className="sm:text-right shrink-0">
                          <Link
                            to="/dashboard/live-session"
                            state={{
                              courseDetails: {
                                courseCode: slot.course_code,
                                courseName: slot.course_title,
                                level: slot.level,
                                department: departments.length === 1 ? departments[0] : '',
                                units: slot.units,
                              },
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary hover:text-on-primary transition-all"
                          >
                            <span className="material-symbols-outlined text-base">videocam</span>
                            Schedule Class
                          </Link>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
