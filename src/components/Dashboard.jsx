import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import api from '../api/axios';
import TimetableSection from './TimetableSection';

export default function Dashboard({ userRole = "student" }) {
  const [storedUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });
  const userName = storedUser
    ? [storedUser.first_name, storedUser.last_name].filter(Boolean).join(' ').trim() ||
      storedUser.email?.split('@')[0] ||
      'Femi'
    : 'Femi';
  const location = useLocation();
  const [courses, setCourses] = useState([]);
  const [registeredCourses, setRegisteredCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState('');
  const [registrationsError, setRegistrationsError] = useState('');
  const [dismissedAccessDeniedKey, setDismissedAccessDeniedKey] = useState(null);
  const [lecturerAssignments, setLecturerAssignments] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [timetableLoading, setTimetableLoading] = useState(true);
  const [timetableError, setTimetableError] = useState('');
  const [upcomingSession, setUpcomingSession] = useState(null);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const accessDeniedMsg =
    Boolean(location.state?.accessDenied) &&
    dismissedAccessDeniedKey !== location.key;
  const needsPassword = storedUser?.has_usable_password === false;
  const currentRole = ['lecturer', 'teacher', 'instructor'].includes(storedUser?.role)
    ? 'lecturer'
    : userRole;

  useEffect(() => {
    if (currentRole !== 'student') return undefined;

    let active = true;
    api.get('auth/student/courses/')
      .then(({ data }) => {
        if (active) setCourses(data.courses || []);
      })
      .catch((requestError) => {
        console.error('Unable to load student courses:', requestError);
        if (active) setCoursesError('Unable to load your courses right now.');
      })
      .finally(() => {
        if (active) setCoursesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentRole]);

  useEffect(() => {
    if (currentRole !== 'student') return undefined;

    let active = true;
    api.get('auth/student/course-registrations/', {
      params: { registered_only: 'true' },
    })
      .then(({ data }) => {
        if (active) {
          setRegisteredCourses(data.registered_courses || []);
          setRegistrationsError('');
        }
      })
      .catch((requestError) => {
        console.error('Unable to load registered student courses:', requestError);
        if (active) setRegistrationsError('Unable to load your added course registrations right now.');
      });

    return () => {
      active = false;
    };
  }, [currentRole]);

  // Fetch lecturer assignments
  useEffect(() => {
    if (currentRole !== 'lecturer') return undefined;

    let active = true;
    api.get('auth/lecturer/assignments/')
      .then(({ data }) => {
        if (active) setLecturerAssignments(data.assignments || []);
      })
      .catch((requestError) => {
        console.error('Unable to load lecturer assignments:', requestError);
      })
      .finally(() => {
        if (active) setSessionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentRole]);

  // Fetch class/teaching timetable for students & lecturers
  useEffect(() => {
    const endpoint =
      currentRole === 'lecturer'
        ? 'auth/lecturer/timetable/'
        : 'auth/student/timetable/';

    let active = true;
    setTimetableLoading(true);
    api.get(endpoint)
      .then(({ data }) => {
        if (active) {
          setTimetable(data.timetable || []);
          setTimetableError('');
        }
      })
      .catch((requestError) => {
        console.error('Unable to load timetable:', requestError);
        if (active) setTimetableError('Unable to load lecture timetable right now.');
      })
      .finally(() => {
        if (active) setTimetableLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentRole]);

  // Fetch upcoming live sessions
  useEffect(() => {
    let active = true;
    api.get('live-sessions/')
      .then(({ data }) => {
        if (active) {
          const now = new Date();
          const upcoming = data.find(session => {
            const startTime = new Date(session.start_time);
            return startTime > now && startTime <= new Date(now.getTime() + 24 * 60 * 60 * 1000); // Next 24 hours
          });
          setUpcomingSession(upcoming || null);
        }
      })
      .catch((requestError) => {
        console.error('Unable to load live sessions:', requestError);
      })
      .finally(() => {
        if (active) setSessionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!location.state?.accessDenied) return;

    const timer = setTimeout(
      () => setDismissedAccessDeniedKey(location.key),
      4000
    );
    return () => clearTimeout(timer);
  }, [location.key, location.state?.accessDenied]);

  return (
    <>
      {/* Access Denied Banner */}
      {accessDeniedMsg && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-lg flex flex-wrap items-center gap-3 bg-error text-on-error px-4 sm:px-6 py-3 rounded-2xl shadow-2xl animate-bounce-in text-sm sm:text-base"
          role="alert"
        >
          <span className="material-symbols-outlined">lock</span>
          <span className="font-medium">Access Denied — Admin privileges required.</span>
        </div>
      )}

      {/* Password Setup Banner */}
      {needsPassword && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-lg flex flex-wrap items-center gap-2 sm:gap-3 bg-primary text-on-primary px-4 sm:px-6 py-3 rounded-2xl shadow-2xl text-sm sm:text-base"
          role="alert"
        >
          <span className="material-symbols-outlined">lock_open</span>
          <span className="font-medium">You haven't set a password yet.</span>
          <Link
            to="/dashboard/change-password"
            className="sm:ml-2 underline font-bold hover:opacity-80 transition-opacity"
          >
            Set Password Now
          </Link>
        </div>
      )}

      {/* Dashboard Content */}
      <div className="p-4 sm:p-6 md:p-10 max-w-[1400px] mx-auto">
        <div className="mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-on-surface break-words">
            Welcome back, {userName}!
          </h2>
          <p className="text-on-surface-variant mt-1">
            {currentRole === "student"
              ? "Your courses are matched to your department, level, and current semester. When your programme is set, courses are matched to it too."
              : `You have ${lecturerAssignments.length} assigned course${lecturerAssignments.length !== 1 ? 's' : ''}. Manage your teaching schedule and materials.`}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Content - Active Courses / Classes */}
          <div className="lg:col-span-8 space-y-8">
            <div className="flex justify-between items-center">
              <h3 className="font-headline-sm text-xl text-on-surface">
                {currentRole === "student" ? "Active Courses" : "My Active Classes"}
              </h3>
                {currentRole === "student" && (
                  <Link to="/dashboard/registration" className="text-primary hover:underline">
                    Manage registration
                  </Link>
                )}
                {currentRole === "lecturer" && (
                  <Link to="/dashboard/my-courses" className="text-primary hover:underline">
                    View All
                  </Link>
                )}
              </div>

              {currentRole === 'student' && registrationsError && (
                <p role="alert" className="mb-4 rounded-xl bg-error/10 px-4 py-3 text-sm text-error">
                  {registrationsError}
                </p>
              )}

              {currentRole === 'student' ? (
                coursesLoading ? (
                  <p className="text-on-surface-variant">Loading your courses…</p>
                ) : coursesError ? (
                  <p role="alert" className="rounded-xl bg-error/10 px-4 py-3 text-error">
                    {coursesError}
                  </p>
                ) : courses.length === 0 && registeredCourses.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-outline-variant p-8 text-center text-on-surface-variant">
                    <p className="font-semibold mb-2">No courses are assigned yet</p>
                    <p className="text-sm">
                      Courses are matched to your department, level, and current semester.
                      Check that your profile details are correct or contact the administration to import the curriculum.
                    </p>
                  </div>
                ) : (
                  <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {[...courses, ...registeredCourses.filter(
                      (registeredCourse) => !courses.some((course) => course.id === registeredCourse.id)
                    )].map((course) => (
                      <article
                        key={course.id}
                        className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 hover:border-primary transition-all"
                      >
                        <p className="text-sm font-semibold text-primary">
                          {course.course_code}
                        </p>
                        {course.registration_id && !courses.some((item) => item.id === course.id) && (
                          <span className="mt-1 inline-block rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                            Added by you
                          </span>
                        )}
                        <h4 className="mt-2 text-lg font-semibold text-on-surface">
                          {course.title}
                        </h4>
                        <p className="mt-2 text-sm text-on-surface-variant">
                          {[course.department, `Level ${course.level}`, course.units ? `${course.units} units` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        {course.semester_name && (
                          <p className="mt-1 text-sm text-on-surface-variant">
                            {course.semester_name}
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                  </>
                )
              ) : (
                <>
                  {sessionsLoading ? (
                    <p className="text-on-surface-variant">Loading your assignments…</p>
                  ) : lecturerAssignments.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-outline-variant p-8 text-center text-on-surface-variant">
                      <p className="font-semibold mb-2">No courses assigned yet</p>
                      <p className="text-sm">
                        You haven't been assigned any courses yet. Please check with your administrator.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {lecturerAssignments.slice(0, 4).map((assignment) => (
                        <article
                          key={assignment.id}
                          className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 hover:border-primary transition-all"
                        >
                          <p className="text-sm text-primary font-semibold">
                            {[
                              assignment.department,
                              assignment.level ? `Level ${assignment.level}` : '',
                              assignment.units ? `${assignment.units} units` : ''
                            ].filter(Boolean).join(' · ') || 'Shared course'}
                          </p>
                          {assignment.course_code && (
                            <p className="mt-1 text-sm font-semibold text-on-surface-variant">
                              {assignment.course_code}
                            </p>
                          )}
                          <h4 className="mt-2 text-lg font-semibold text-on-surface">
                            {assignment.course_name}
                          </h4>
                          <Link
                            to="/dashboard/live-session"
                            state={{
                              courseDetails: {
                                courseCode: assignment.course_code,
                                courseName: assignment.course_name,
                                level: assignment.level,
                                department: assignment.department,
                                units: assignment.units,
                              }
                            }}
                            className="mt-4 inline-flex items-center gap-2 text-primary hover:underline text-sm"
                          >
                            <span className="material-symbols-outlined text-lg">videocam</span>
                            Schedule Session
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                  {lecturerAssignments.length > 4 && (
                    <div className="mt-4 text-center">
                      <Link to="/dashboard/my-courses" className="text-primary hover:underline">
                        View all {lecturerAssignments.length} courses →
                      </Link>
                    </div>
                  )}
                </>
              )}

              {/* Weekly Lecture / Teaching Timetable */}
              <div className="pt-4 border-t border-outline-variant/60">
                <TimetableSection
                  slots={timetable}
                  loading={timetableLoading}
                  error={timetableError}
                  mode={currentRole}
                  title={currentRole === 'lecturer' ? 'My Teaching Timetable' : 'My Lecture Timetable'}
                />
              </div>
            </div>

          {/* Sidebar Widgets */}
          <div className="lg:col-span-4 space-y-6">
            {/* Next Live Session */}
            {upcomingSession ? (
              <div className="bg-surface-container-high border border-primary/30 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-primary">videocam</span>
                  <span className="uppercase tracking-widest text-primary text-sm font-medium">Up Next</span>
                </div>
                <h3 className="text-xl font-semibold">{upcomingSession.title}</h3>
                {upcomingSession.target_level && (
                  <p className="text-sm font-medium text-primary mt-1">Level {upcomingSession.target_level}</p>
                )}
                <p className="text-sm text-on-surface-variant mt-2">
                  {new Date(upcomingSession.start_time).toLocaleString()}
                </p>
                <Link to="/dashboard/live-session" className="mt-6 w-full bg-primary text-on-primary py-3.5 rounded-xl font-medium flex items-center justify-center gap-2 hover:brightness-110">
                  View Session
                </Link>
              </div>
            ) : (
              <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-on-surface-variant">videocam_off</span>
                  <span className="uppercase tracking-widest text-on-surface-variant text-sm font-medium">No Upcoming Sessions</span>
                </div>
                <p className="text-sm text-on-surface-variant mt-2">
                  No live sessions scheduled for the next 24 hours.
                </p>
                <Link to="/dashboard/live-session" className="mt-6 w-full border border-outline-variant text-on-surface py-3.5 rounded-xl font-medium flex items-center justify-center gap-2 hover:border-primary">
                  <span className="material-symbols-outlined">
                    {currentRole === 'lecturer' ? 'add' : 'videocam'}
                  </span>
                  {currentRole === 'lecturer' ? 'Schedule Session' : 'View Live Sessions'}
                </Link>
              </div>
            )}

            {/* Recent Activity / Grades */}
            <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant">
              <h3 className="font-semibold mb-5">Recent Activity</h3>
              {currentRole === 'lecturer' && lecturerAssignments.length > 0 ? (
                <div className="space-y-3">
                  {lecturerAssignments.slice(0, 3).map((assignment) => (
                    <div key={assignment.id} className="text-sm">
                      <p className="font-medium text-on-surface">{assignment.course_name}</p>
                      <p className="text-on-surface-variant text-xs">
                        {assignment.department} · Level {assignment.level}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-on-surface-variant">No recent activity to show.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}