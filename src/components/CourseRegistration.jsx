import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

const REGISTRATIONS_URL = 'auth/student/course-registrations/';

export default function CourseRegistration() {
  const [courses, setCourses] = useState([]);
  const [registeredCourses, setRegisteredCourses] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [semesterId, setSemesterId] = useState('');
  const [currentLevel, setCurrentLevel] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionCourseId, setActionCourseId] = useState(null);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    api.get(REGISTRATIONS_URL, {
      params: semesterId ? { semester_id: semesterId } : {},
    })
      .then(({ data }) => {
        if (!active) return;
        setCourses(data.courses || []);
        setRegisteredCourses(data.registered_courses || []);
        setSemesters(data.semesters || []);
        setCurrentLevel(data.current_level || '');
        if (!semesterId && data.semester_id) {
          setSemesterId(String(data.semester_id));
        }
      })
      .catch((requestError) => {
        console.error('Unable to load course registration:', requestError);
        if (active) setError('Unable to load courses for registration right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [semesterId, refreshKey]);

  const registeredIds = useMemo(
    () => new Set(registeredCourses.map((course) => course.id)),
    [registeredCourses]
  );
  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return courses;
    return courses.filter((course) =>
      [course.course_code, course.title, course.level]
        .some((value) => String(value || '').toLowerCase().includes(query))
    );
  }, [courses, search]);
  const totalUnits = registeredCourses.reduce(
    (total, course) => total + Number(course.units || 0),
    0
  );

  const addCourse = async (courseId) => {
    setActionCourseId(courseId);
    setError('');
    try {
      await api.post(REGISTRATIONS_URL, { course_id: courseId });
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      console.error('Unable to register course:', requestError);
      setError(
        requestError.response?.data?.detail ||
        'Unable to add this course. Please try again.'
      );
    } finally {
      setActionCourseId(null);
    }
  };

  const removeCourse = async (course) => {
    setActionCourseId(course.id);
    setError('');
    try {
      await api.delete(`${REGISTRATIONS_URL}${course.registration_id}/`);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      console.error('Unable to remove course registration:', requestError);
      setError(
        requestError.response?.data?.detail ||
        'Unable to remove this course. Please try again.'
      );
    } finally {
      setActionCourseId(null);
    }
  };

  const downloadCourses = () => {
    if (!registeredCourses.length) return;

    const rows = [
      ['Course Code', 'Course Title', 'Level', 'Units', 'Department', 'Semester'],
      ...registeredCourses.map((course) => [
        course.course_code,
        course.title,
        `${course.level} Level`,
        course.units ?? '',
        course.department,
        course.semester_name,
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) =>
      row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')
    ).join('\r\n')}`;
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    const semesterName = semesters.find((semester) => String(semester.id) === semesterId)?.name || 'semester';
    link.href = url;
    link.download = `registered-courses-${semesterName.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 md:p-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/dashboard" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Dashboard
          </Link>
          <h2 className="text-2xl font-bold text-on-surface sm:text-3xl">Course registration</h2>
          <p className="mt-2 max-w-2xl text-sm text-on-surface-variant">
            Choose from courses in your department up to your current level
            {currentLevel ? ` (${currentLevel} Level)` : ''}. Courses you add will appear with your active dashboard courses.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadCourses}
          disabled={!registeredCourses.length}
          className="inline-flex items-center gap-2 rounded-xl border border-primary px-4 py-3 font-semibold text-primary transition hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="material-symbols-outlined">download</span>
          Download registered courses
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
          {error}
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="block text-sm font-medium text-on-surface" htmlFor="registration-semester">
          Semester
          <select
            id="registration-semester"
            value={semesterId}
            onChange={(event) => setSemesterId(event.target.value)}
            className="mt-2 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 sm:max-w-xl"
            disabled={!semesters.length}
          >
            {!semesters.length && <option value="">No semesters available</option>}
            {semesters.map((semester) => (
              <option key={semester.id} value={semester.id}>{semester.name}</option>
            ))}
          </select>
        </label>
        <div className="rounded-xl border border-outline-variant bg-surface-container px-4 py-3 text-sm text-on-surface-variant">
          <span className="font-semibold text-on-surface">{registeredCourses.length}</span> registered
          <span className="mx-2">·</span>
          <span className="font-semibold text-on-surface">{totalUnits}</span> units
        </div>
      </div>

      {loading ? (
        <p className="text-on-surface-variant">Loading courses…</p>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)]">
          <section aria-labelledby="available-courses-heading">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 id="available-courses-heading" className="text-xl font-semibold text-on-surface">Available courses</h3>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search courses"
                aria-label="Search available courses"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none sm:w-64"
              />
            </div>
            {filteredCourses.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredCourses.map((course) => {
                  const isRegistered = registeredIds.has(course.id);
                  return (
                    <article key={course.id} className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5">
                      <p className="text-sm font-semibold text-primary">{course.course_code} · Level {course.level}</p>
                      <h4 className="mt-2 font-semibold text-on-surface">{course.title}</h4>
                      <p className="mt-2 text-sm text-on-surface-variant">
                        {[course.department, course.units ? `${course.units} units` : ''].filter(Boolean).join(' · ')}
                      </p>
                      <button
                        type="button"
                        onClick={() => addCourse(course.id)}
                        disabled={isRegistered || actionCourseId === course.id}
                        className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isRegistered ? 'Registered' : actionCourseId === course.id ? 'Adding…' : 'Add course'}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-outline-variant p-8 text-center text-on-surface-variant">
                {courses.length
                  ? 'No courses match your search.'
                  : 'No courses are available for this semester and your current level.'}
              </div>
            )}
          </section>

          <section aria-labelledby="registered-courses-heading">
            <h3 id="registered-courses-heading" className="mb-4 text-xl font-semibold text-on-surface">Your registered courses</h3>
            {registeredCourses.length ? (
              <div className="space-y-3">
                {registeredCourses.map((course) => (
                  <article key={course.registration_id} className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-primary">{course.course_code}</p>
                        <h4 className="mt-1 font-semibold text-on-surface">{course.title}</h4>
                        <p className="mt-1 text-sm text-on-surface-variant">
                          Level {course.level}{course.units ? ` · ${course.units} units` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeCourse(course)}
                        disabled={actionCourseId === course.id}
                        aria-label={`Remove ${course.course_code}`}
                        className="shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-error hover:bg-error/10 disabled:opacity-50"
                      >
                        {actionCourseId === course.id ? 'Removing…' : 'Remove'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-outline-variant p-6 text-sm text-on-surface-variant">
                You have not added any courses for this semester yet.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
