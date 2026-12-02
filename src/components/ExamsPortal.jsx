import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import SidebarLayout from './SidebarLayout';
import { DEPARTMENTS } from '../constants/departments';

const EMPTY_QUESTION = () => ({
  question_text: '',
  question_type: 'mcq',
  points: 1,
  options: ['', '', '', ''],
  correct_option_index: 0,
});

const EMPTY_FORM = {
  title: '',
  description: '',
  exam_type: 'exam',
  course: '',
  department: '',
  level: '',
  semester: '',
  assigned_lecturer: '',
  duration_minutes: 45,
  start_time: '',
  end_time: '',
  is_published: true,
};

function toDateTimeLocal(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ExamsPortal({ inAdminLayout = false }) {
  const navigate = useNavigate();

  const [user] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  });

  const isAdmin = Boolean(
    user?.is_admin === true ||
      user?.is_staff === true ||
      user?.is_superuser === true ||
      user?.role === 'admin' ||
      user?.role === 'superuser'
  );
  const isLecturer = ['lecturer', 'teacher', 'instructor'].includes(user?.role);
  const canManage = isAdmin || isLecturer;

  const [exams, setExams] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [typeFilter, setTypeFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const [showBuilder, setShowBuilder] = useState(false);
  const [editingExamId, setEditingExamId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [questions, setQuestions] = useState([EMPTY_QUESTION()]);
  const [saving, setSaving] = useState(false);

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('exams/');
      setExams(res.data || []);
      setError('');
    } catch (err) {
      console.error('Failed to load exams:', err);
      setError(err.response?.data?.detail || 'Unable to load exams and tests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    let active = true;
    api.get('auth/admin-academic/lecturers/')
      .then(({ data }) => {
        if (active) setLecturers(data.lecturers || []);
      })
      .catch(() => {
        // Optional lecturer selector
      });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleQuestionChange = (index, field, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== index) return q;
        if (field === 'question_type') {
          const opts = value === 'true_false' ? ['True', 'False'] : ['', '', '', ''];
          return { ...q, question_type: value, options: opts, correct_option_index: 0 };
        }
        return { ...q, [field]: value };
      })
    );
  };

  const handleOptionChange = (qIndex, optIndex, value) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOpts = q.options.map((o, j) => (j === optIndex ? value : o));
        return { ...q, options: nextOpts };
      })
    );
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, EMPTY_QUESTION()]);
  };

  const removeQuestion = (index) => {
    setQuestions((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const resetBuilder = () => {
    setShowBuilder(false);
    setEditingExamId(null);
    setForm(EMPTY_FORM);
    setQuestions([EMPTY_QUESTION()]);
  };

  const startEditExam = async (exam) => {
    setError('');
    setMessage('');
    try {
      const res = await api.get(`exams/${exam.id}/`);
      const detail = res.data;
      let semesterVal = '';
      const semName = (detail.semester_name || '').toLowerCase();
      if (semName.includes('first')) semesterVal = 'First Semester';
      else if (semName.includes('second')) semesterVal = 'Second Semester';
      else if (detail.semester) semesterVal = String(detail.semester);

      setForm({
        title: detail.title || '',
        description: detail.description || '',
        exam_type: detail.exam_type || 'exam',
        course: detail.course || '',
        department: detail.department || '',
        level: detail.level || '',
        semester: semesterVal,
        assigned_lecturer: detail.assigned_lecturer ? String(detail.assigned_lecturer) : '',
        duration_minutes: detail.duration_minutes || 45,
        start_time: toDateTimeLocal(detail.start_time),
        end_time: toDateTimeLocal(detail.end_time),
        is_published: detail.is_published ?? true,
      });

      const loadedQuestions = (detail.questions || []).map((q) => ({
        question_text: q.question_text || '',
        question_type: q.question_type || 'mcq',
        points: q.points || 1,
        options: Array.isArray(q.options) && q.options.length >= 2 ? q.options : ['', '', '', ''],
        correct_option_index: q.correct_option_index ?? 0,
      }));
      setQuestions(loadedQuestions.length ? loadedQuestions : [EMPTY_QUESTION()]);
      setEditingExamId(exam.id);
      setShowBuilder(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load exam details for editing.');
    }
  };

  const handleSubmitExam = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    // Validate questions
    const cleanedQuestions = [];
    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.question_text.trim()) {
        setError(`Question ${i + 1} text cannot be empty.`);
        return;
      }
      const opts = q.options.map((o) => o.trim()).filter(Boolean);
      if (opts.length < 2) {
        setError(`Question ${i + 1} must have at least 2 options.`);
        return;
      }
      const correctIdx = Math.min(Number(q.correct_option_index) || 0, opts.length - 1);
      cleanedQuestions.push({
        question_text: q.question_text.trim(),
        question_type: q.question_type,
        points: Number(q.points) || 1,
        options: opts,
        correct_option_index: correctIdx,
        order: i + 1,
      });
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      exam_type: form.exam_type,
      course: form.course.trim(),
      department: form.department,
      level: form.level,
      semester: form.semester || null,
      duration_minutes: Number(form.duration_minutes) || 45,
      is_published: Boolean(form.is_published),
      start_time: form.start_time ? new Date(form.start_time).toISOString() : null,
      end_time: form.end_time ? new Date(form.end_time).toISOString() : null,
      questions: cleanedQuestions,
    };

    if (isAdmin && form.assigned_lecturer) {
      payload.assigned_lecturer = Number(form.assigned_lecturer);
    }

    try {
      setSaving(true);
      if (editingExamId) {
        await api.patch(`exams/${editingExamId}/`, payload);
        setMessage('Exam/Test updated successfully. Only targeted students can see and access it.');
      } else {
        await api.post('exams/', payload);
        setMessage(
          `${form.exam_type === 'test' ? 'Test' : 'Exam'} created successfully. Only students in the targeted class can access it.`
        );
      }
      resetBuilder();
      await fetchExams();
    } catch (err) {
      console.error('Failed to save exam:', err);
      const data = err.response?.data;
      setError(
        data?.detail ||
          (typeof data === 'object' ? Object.values(data).flat().join(' ') : '') ||
          'Unable to save exam. Please check your entries.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (exam) => {
    try {
      await api.patch(`exams/${exam.id}/`, { is_published: !exam.is_published });
      await fetchExams();
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to update publication status.');
    }
  };

  const handleDeleteExam = async (exam) => {
    if (!window.confirm(`Delete "${exam.title}"? This will also remove any recorded attempts.`)) {
      return;
    }
    try {
      await api.delete(`exams/${exam.id}/`);
      setMessage(`"${exam.title}" deleted.`);
      await fetchExams();
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to delete exam.');
    }
  };

  const filteredExams = exams.filter((exam) => {
    const matchesType = typeFilter === 'all' || exam.exam_type === typeFilter;
    const matchesSearch =
      !searchTerm.trim() ||
      exam.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.course?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      exam.department?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesType && matchesSearch;
  });

  const content = (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <p className="text-sm uppercase tracking-widest text-primary">
            {canManage ? 'Assessment management' : 'Academic assessments'}
          </p>
          <h1 className="text-3xl font-bold text-on-surface mt-1">Exams &amp; Tests</h1>
          <p className="text-on-surface-variant mt-2">
            {canManage
              ? 'Create targeted exams and tests for specific departments, levels, and semesters. Student paper workings remain private to the question setter.'
              : 'Exams and tests assigned to your department, level, and semester.'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {isLecturer && (
            <Link
              to="/dashboard/grades"
              className="inline-flex items-center gap-2 rounded-2xl border border-outline-variant bg-surface-container px-4 py-3 text-sm font-semibold text-on-surface hover:border-primary"
            >
              <span className="material-symbols-outlined text-lg">grading</span>
              Review Submissions &amp; Rough Work
            </Link>
          )}
          {canManage && (
            <button
              type="button"
              onClick={() => {
                if (showBuilder) {
                  resetBuilder();
                } else {
                  setEditingExamId(null);
                  setForm(EMPTY_FORM);
                  setQuestions([EMPTY_QUESTION()]);
                  setShowBuilder(true);
                }
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-on-primary shadow-sm hover:brightness-110 transition-all"
            >
              <span className="material-symbols-outlined text-lg">
                {showBuilder ? 'close' : 'add_circle'}
              </span>
              {showBuilder ? 'Cancel' : 'Set New Exam / Test'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-error/40 bg-error/10 px-5 py-4 text-sm text-error">
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="mb-6 rounded-2xl border border-primary/30 bg-primary/10 px-5 py-4 text-sm text-primary">
          {message}
        </div>
      )}

      {/* Create / Edit Exam & Test Builder */}
      {canManage && showBuilder && (
        <form
          onSubmit={handleSubmitExam}
          className="mb-10 rounded-3xl border border-outline-variant bg-surface-container p-6 md:p-8 shadow-sm space-y-6"
        >
          <div className="border-b border-outline-variant pb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-on-surface">
                {editingExamId ? 'Edit Exam / Test' : 'Create Targeted Exam or Test'}
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Only students matching the selected class filters will see and access this assessment.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Title *
              </label>
              <input
                name="title"
                value={form.title}
                onChange={handleFormChange}
                required
                placeholder="e.g. CSC 201 Mid-Semester Test"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Assessment Type *
              </label>
              <select
                name="exam_type"
                value={form.exam_type}
                onChange={handleFormChange}
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              >
                <option value="exam">Exam</option>
                <option value="test">Test / Quiz</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Course Code / Name
              </label>
              <input
                name="course"
                value={form.course}
                onChange={handleFormChange}
                placeholder="e.g. CSC 201"
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Duration (Minutes) *
              </label>
              <input
                type="number"
                name="duration_minutes"
                min="1"
                value={form.duration_minutes}
                onChange={handleFormChange}
                required
                className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  name="is_published"
                  checked={form.is_published}
                  onChange={handleFormChange}
                  className="h-4 w-4 accent-primary"
                />
                Publish immediately to eligible students
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Instructions / Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleFormChange}
              rows={2}
              placeholder="Optional instructions for students..."
              className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          {/* Target Students Panel — matching Library & LiveSession */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">group</span>
              <h3 className="text-sm font-bold text-primary uppercase tracking-wider">
                Target Class (Who can see and take this {form.exam_type})
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Target Department
                </label>
                <select
                  name="department"
                  value={form.department}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
                >
                  <option value="">All Departments</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Target Level
                </label>
                <select
                  name="level"
                  value={form.level}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
                >
                  <option value="">All Levels</option>
                  <option value="100">100 Level</option>
                  <option value="200">200 Level</option>
                  <option value="300">300 Level</option>
                  <option value="400">400 Level</option>
                  <option value="500">500 Level</option>
                  <option value="600">600 Level</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Target Semester
                </label>
                <select
                  name="semester"
                  value={form.semester}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
                >
                  <option value="">All Semesters</option>
                  <option value="First Semester">First Semester</option>
                  <option value="Second Semester">Second Semester</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Window Open Time (Optional)
                </label>
                <input
                  type="datetime-local"
                  name="start_time"
                  value={form.start_time}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Window Close Time (Optional)
                </label>
                <input
                  type="datetime-local"
                  name="end_time"
                  value={form.end_time}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
                />
              </div>
            </div>

            {isAdmin && (
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Assign Question Setter / Grading Lecturer (Optional)
                </label>
                <select
                  name="assigned_lecturer"
                  value={form.assigned_lecturer}
                  onChange={handleFormChange}
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
                >
                  <option value="">Default (Creator owns student workings)</option>
                  {lecturers.map((lect) => (
                    <option key={lect.id} value={lect.id}>
                      {lect.name || lect.email} ({lect.department || 'Faculty'})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-on-surface-variant mt-1">
                  Only the selected lecturer (or the creator if left blank) will be allowed to open student paper workings.
                </p>
              </div>
            )}
          </div>

          {/* Questions Builder */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-on-surface">
                Questions ({questions.length})
              </h3>
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex items-center gap-1 rounded-xl border border-primary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10"
              >
                <span className="material-symbols-outlined text-base">add</span>
                Add Question
              </button>
            </div>

            {questions.map((q, qIdx) => (
              <div
                key={qIdx}
                className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    Question {qIdx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <select
                      value={q.question_type}
                      onChange={(e) => handleQuestionChange(qIdx, 'question_type', e.target.value)}
                      className="rounded-lg border border-outline-variant bg-surface-container px-2.5 py-1 text-xs"
                    >
                      <option value="mcq">Multiple Choice</option>
                      <option value="true_false">True / False</option>
                    </select>
                    <label className="text-xs text-on-surface-variant flex items-center gap-1">
                      Points:
                      <input
                        type="number"
                        min="1"
                        value={q.points}
                        onChange={(e) => handleQuestionChange(qIdx, 'points', e.target.value)}
                        className="w-16 rounded-lg border border-outline-variant bg-surface-container px-2 py-1 text-xs"
                      />
                    </label>
                    {questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(qIdx)}
                        className="text-xs text-error hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  value={q.question_text}
                  onChange={(e) => handleQuestionChange(qIdx, 'question_text', e.target.value)}
                  placeholder="Enter question prompt..."
                  rows={2}
                  required
                  className="w-full rounded-xl border border-outline-variant bg-surface-container px-4 py-2.5 text-sm text-on-surface focus:border-primary focus:outline-none"
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {q.options.map((opt, optIdx) => (
                    <div key={optIdx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${qIdx}`}
                        checked={Number(q.correct_option_index) === optIdx}
                        onChange={() => handleQuestionChange(qIdx, 'correct_option_index', optIdx)}
                        title="Mark as correct option"
                        className="accent-primary"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => handleOptionChange(qIdx, optIdx, e.target.value)}
                        placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                        readOnly={q.question_type === 'true_false'}
                        className="flex-1 rounded-xl border border-outline-variant bg-surface-container px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
                <p className="text-xs text-on-surface-variant">
                  Select the radio button next to the correct answer.
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-outline-variant">
            <button
              type="button"
              onClick={resetBuilder}
              className="rounded-xl border border-outline-variant px-5 py-2.5 text-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-on-primary hover:brightness-110 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingExamId ? 'Update Exam / Test' : 'Publish Exam / Test'}
            </button>
          </div>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'All' },
            { id: 'exam', label: 'Exams' },
            { id: 'test', label: 'Tests' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
                typeFilter === tab.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-lg">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, course, department..."
            className="w-full sm:w-72 rounded-xl border border-outline-variant bg-surface-container-lowest py-2 pl-10 pr-4 text-sm text-on-surface focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Exams & Tests Cards */}
      {loading ? (
        <p className="text-on-surface-variant">Loading exams and tests...</p>
      ) : filteredExams.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-outline-variant bg-surface-container p-10 text-center text-on-surface-variant">
          <span className="material-symbols-outlined text-4xl mb-2 opacity-60">quiz</span>
          <p className="font-semibold">
            {canManage
              ? 'No exams or tests created yet.'
              : 'No exams or tests are currently available for your department and level.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredExams.map((exam) => {
            const now = new Date();
            const notStarted = exam.start_time && now < new Date(exam.start_time);
            const windowClosed = exam.end_time && now > new Date(exam.end_time);
            const attempt = exam.my_attempt;

            return (
              <article
                key={exam.id}
                className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-6 flex flex-col justify-between gap-4 hover:border-primary/60 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                          exam.exam_type === 'test'
                            ? 'bg-secondary/15 text-secondary'
                            : 'bg-primary/15 text-primary'
                        }`}
                      >
                        {exam.exam_type === 'test' ? 'Test' : 'Exam'}
                      </span>
                      {exam.course && (
                        <span className="rounded-full bg-surface-container-high px-3 py-1 text-xs font-semibold text-on-surface">
                          {exam.course}
                        </span>
                      )}
                      {!exam.is_published && (
                        <span className="rounded-full bg-warning/15 px-3 py-1 text-xs font-semibold text-warning">
                          Draft
                        </span>
                      )}
                    </div>

                    <span className="text-xs text-on-surface-variant">
                      {exam.duration_minutes} mins · {exam.question_count} Qs
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-on-surface">{exam.title}</h3>
                  {exam.description && (
                    <p className="mt-1.5 text-sm text-on-surface-variant line-clamp-2">
                      {exam.description}
                    </p>
                  )}

                  {/* Target Badges */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-lg bg-surface-container px-2.5 py-1 text-xs text-on-surface-variant">
                      {exam.department || 'All Departments'}
                    </span>
                    <span className="rounded-lg bg-surface-container px-2.5 py-1 text-xs text-on-surface-variant">
                      {exam.level ? `Level ${exam.level}` : 'All Levels'}
                    </span>
                    {exam.semester_name && (
                      <span className="rounded-lg bg-surface-container px-2.5 py-1 text-xs text-on-surface-variant">
                        {exam.semester_name}
                      </span>
                    )}
                  </div>

                  {(exam.start_time || exam.end_time) && (
                    <p className="mt-2 text-xs text-on-surface-variant">
                      {exam.start_time ? `Opens: ${new Date(exam.start_time).toLocaleString()}` : ''}
                      {exam.start_time && exam.end_time ? ' · ' : ''}
                      {exam.end_time ? `Closes: ${new Date(exam.end_time).toLocaleString()}` : ''}
                    </p>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-4 border-t border-outline-variant/50 flex items-center justify-between gap-3 flex-wrap">
                  {canManage ? (
                    <>
                      <span className="text-xs text-on-surface-variant">
                        {exam.submission_count ?? 0} submission{(exam.submission_count ?? 0) === 1 ? '' : 's'}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {exam.is_setter && (
                          <Link
                            to={`/dashboard/grades?exam=${exam.id}`}
                            className="rounded-xl bg-primary/10 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/20"
                          >
                            Submissions &amp; Workings
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditExam(exam)}
                          className="rounded-xl border border-outline-variant px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(exam)}
                          className="rounded-xl border border-outline-variant px-3 py-2 text-xs font-semibold text-on-surface hover:border-primary"
                        >
                          {exam.is_published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteExam(exam)}
                          className="rounded-xl border border-error/40 px-3 py-2 text-xs font-semibold text-error hover:bg-error/10"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  ) : attempt ? (
                    <div className="flex items-center justify-between w-full flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-xl bg-green-500/10 px-3 py-2 text-xs font-bold text-green-600 dark:text-green-400">
                        <span className="material-symbols-outlined text-base">check_circle</span>
                        Completed · {attempt.score}/{attempt.total_points} ({attempt.percentage}%)
                      </span>
                      {attempt.has_working_paper && (
                        <span className="text-xs text-on-surface-variant">Paper work attached</span>
                      )}
                    </div>
                  ) : notStarted ? (
                    <span className="text-xs font-semibold text-warning">
                      Not open yet
                    </span>
                  ) : windowClosed ? (
                    <span className="text-xs font-semibold text-error">
                      Submission window closed
                    </span>
                  ) : exam.question_count === 0 ? (
                    <span className="text-xs text-on-surface-variant">
                      Questions pending
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate(`/dashboard/exams/${exam.id}`)}
                      className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-bold text-on-primary hover:brightness-110 transition-all"
                    >
                      Start {exam.exam_type === 'test' ? 'Test' : 'Exam'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );

  if (inAdminLayout) {
    const adminNavItems = [
      { icon: 'home', label: 'Home', to: '/' },
      { icon: 'dashboard', label: 'Dashboard', to: '/admin/dashboard' },
      { icon: 'people', label: 'Users', to: '/admin/users' },
      { icon: 'school', label: 'Courses', to: '/admin/courses' },
      { icon: 'library_books', label: 'Academic Management', to: '/admin/academics' },
      { icon: 'quiz', label: 'Exams & Tests', to: '/admin/exams', active: true },
      { icon: 'account_balance_wallet', label: 'Payments', to: '/admin/payments' },
      { icon: 'assessment', label: 'Reports', to: '/admin/reports' },
    ];

    return (
      <SidebarLayout
        title="EKSU Admin Portal"
        subtitle="Admin Portal"
        headerTitle="Exams & Tests"
        navItems={adminNavItems}
      >
        {content}
      </SidebarLayout>
    );
  }

  return content;
}
