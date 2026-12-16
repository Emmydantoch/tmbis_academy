import { useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import SidebarLayout from './SidebarLayout';

export default function AdminCourses() {
  const [courses, setCourses] = useState([]);
  const [summary, setSummary] = useState({ total_programs: 0, total_applications: 0, accepted: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await api.get('admin-courses/');
        setCourses(response.data.courses || []);
        setSummary(response.data.summary || { total_programs: 0, total_applications: 0, accepted: 0, pending: 0 });
        setError('');
      } catch (err) {
        console.error('Failed to load course stats:', err);
        setError('Unable to load live course stats right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
    const intervalId = setInterval(fetchCourses, 30000);
    return () => clearInterval(intervalId);
  }, []);

  const navItems = [
    { icon: 'home', label: 'Home', to: '/' },
    { icon: 'dashboard', label: 'Dashboard', to: '/admin/dashboard' },
    { icon: 'people', label: 'Users', to: '/admin/users' },
    { icon: 'school', label: 'Courses', to: '/admin/courses', active: true },
    { icon: 'library_books', label: 'Academic Management', to: '/admin/academics' },
    { icon: 'quiz', label: 'Exams & Tests', to: '/admin/exams' },
    { icon: 'account_balance_wallet', label: 'Payments', to: '/admin/payments' },
    { icon: 'assessment', label: 'Reports', to: '/admin/reports' },
  ];
  const visibleCourses = useMemo(() => {
    const grouped = new Map();

    courses.forEach((course) => {
      const name = String(course.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase().replace(/\s+/g, ' ');
      const existing = grouped.get(key);

      if (existing) {
        existing.applications += Number(course.applications || 0);
        existing.accepted += Number(course.accepted || 0);
        existing.pending += Number(course.pending || 0);
      } else {
        grouped.set(key, {
          name,
          applications: Number(course.applications || 0),
          accepted: Number(course.accepted || 0),
          pending: Number(course.pending || 0),
        });
      }
    });

    const normalized = Array.from(grouped.values()).map((course) => ({
      ...course,
      completion_rate:
        course.applications
          ? Math.round((course.accepted / course.applications) * 1000) / 10
          : 0,
    }));

    const query = searchTerm.trim().toLowerCase();
    return normalized
      .filter((course) => !query || course.name.toLowerCase().includes(query))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [courses, searchTerm]);

  return (
    <SidebarLayout
      title="EKSU Admin Portal"
      subtitle="Admin Portal"
      headerTitle="Courses"
      navItems={navItems}
    >
      <div className="p-4 sm:p-6 md:p-10 max-w-7xl mx-auto">
        {error && (
          <div className="mb-6 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-10">
          <MiniStat label="Programs" value={loading ? '…' : formatNumber(summary.total_programs)} />
          <MiniStat label="Applications" value={loading ? '…' : formatNumber(summary.total_applications)} />
          <MiniStat label="Accepted" value={loading ? '…' : formatNumber(summary.accepted)} />
          <MiniStat label="Pending" value={loading ? '…' : formatNumber(summary.pending)} />
        </div>

        <div className="bg-surface-container rounded-3xl overflow-hidden border border-outline-variant">
          <div className="border-b border-outline-variant px-4 py-4 sm:px-6">
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search programs..."
              className="w-full max-w-sm rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-sm text-on-surface outline-none focus:border-primary"
            />
          </div>
          <div className="overflow-x-auto">
          <table className="w-full min-w-[580px]">
            <thead>
              <tr className="border-b border-outline-variant">
                <th className="text-left px-4 sm:px-6 py-4 sm:py-5 text-xs uppercase tracking-widest text-on-surface-variant">Program</th>
                <th className="text-left px-4 sm:px-6 py-4 sm:py-5 text-xs uppercase tracking-widest text-on-surface-variant">Applications</th>
                <th className="text-left px-4 sm:px-6 py-4 sm:py-5 text-xs uppercase tracking-widest text-on-surface-variant">Accepted</th>
                <th className="text-left px-4 sm:px-6 py-4 sm:py-5 text-xs uppercase tracking-widest text-on-surface-variant">Pending</th>
                <th className="text-left px-4 sm:px-6 py-4 sm:py-5 text-xs uppercase tracking-widest text-on-surface-variant">Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/10">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-on-surface-variant">
                    Loading programs...
                  </td>
                </tr>
              ) : visibleCourses.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-10 text-center text-on-surface-variant">
                    No programs found.
                  </td>
                </tr>
              ) : visibleCourses.map((course) => (
                <tr key={course.name.toLowerCase()} className="hover:bg-surface-container-high transition-colors">
                  <td className="px-4 sm:px-6 py-4 sm:py-5 font-medium text-on-surface">{course.name}</td>
                  <td className="px-4 sm:px-6 py-4 sm:py-5 text-on-surface-variant">{course.applications}</td>
                  <td className="px-4 sm:px-6 py-4 sm:py-5 text-primary">{course.accepted}</td>
                  <td className="px-4 sm:px-6 py-4 sm:py-5 text-secondary">{course.pending}</td>
                  <td className="px-4 sm:px-6 py-4 sm:py-5">
                    <span className="inline-flex rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                      {course.completion_rate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </div>
      </div>
    </SidebarLayout>
  );
}

function MiniStat({ label, value }) {
  return (
    <div className="bg-surface-container p-6 rounded-3xl border-l-4 border-primary">
      <p className="text-xs uppercase tracking-widest text-on-surface-variant">{label}</p>
      <p className="mt-3 text-3xl font-bold text-primary">{value}</p>
    </div>
  );
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString();
}
