import { useEffect, useState } from 'react';
import api from '../api/axios';
import TimetableSection from './TimetableSection';

export default function LecturerSchedule() {
  const [sessions, setSessions] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [timetableLoading, setTimetableLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchSessions = () => {
      api.get('live-sessions/')
        .then((response) => {
          if (active) {
            setSessions(response.data || []);
            setError('');
          }
        })
        .catch(() => {
          if (active) setError('Unable to load the live teaching schedule.');
        });
    };
    fetchSessions();
    const sessionsInterval = setInterval(fetchSessions, 30000);

    api.get('auth/lecturer/timetable/')
      .then(({ data }) => {
        if (active) setTimetable(data.timetable || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setTimetableLoading(false);
      });

    return () => {
      active = false;
      clearInterval(sessionsInterval);
    };
  }, []);

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-10">
      <div>
        <p className="text-sm uppercase tracking-widest text-primary">Lecturer workspace</p>
        <h1 className="text-3xl font-bold text-on-surface mt-2">Schedule</h1>
        <p className="text-on-surface-variant mt-2">
          Keep track of your weekly teaching timetable and published live sessions.
        </p>
      </div>

      <TimetableSection
        slots={timetable}
        loading={timetableLoading}
        mode="lecturer"
        title="Weekly Teaching Timetable"
      />

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-on-surface">Published Live Sessions</h2>
        {error && <p className="mb-6 rounded-xl bg-error/10 px-4 py-3 text-error">{error}</p>}
        <div className="space-y-4">
          {sessions.length === 0 && !error && (
            <div className="rounded-2xl border border-dashed border-outline-variant p-10 text-center text-on-surface-variant">
              No published sessions are scheduled yet.
            </div>
          )}
          {sessions.map((session) => (
            <article key={session.id} className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-sm text-primary font-semibold uppercase">{session.status}</p>
                <h3 className="text-xl font-bold text-on-surface mt-1">{session.title}</h3>
                <p className="text-on-surface-variant mt-1">{session.description || 'No description provided.'}</p>
              </div>
              <div className="text-sm text-on-surface-variant md:text-right">
                <p>{new Date(session.start_time).toLocaleString()}</p>
                <a href={session.meeting_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 mt-3 text-primary font-semibold hover:underline">
                  <span className="material-symbols-outlined text-base">videocam</span>
                  Open meeting
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
