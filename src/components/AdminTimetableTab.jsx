import { useMemo, useState } from 'react';
import api from '../api/axios';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const EMPTY_SLOT_FORM = {
  semester_id: '',
  department: '',
  level: '',
  day_of_week: 'Friday',
  start_time: '16:00',
  end_time: '17:00',
  course_code: '',
  course_title: '',
  units: '',
  status: 'C',
  lecturer_id: '',
  lecturer_name: '',
};

const EMPTY_SEMESTER_FORM = {
  name: '',
  start_date: '',
  end_date: '',
  is_active: true,
};

export default function AdminTimetableTab({
  slots = [],
  semesters = [],
  departments = [],
  levels = [],
  lecturers = [],
  onRefresh,
  onSuccess,
  onError,
}) {
  // Semester management state
  const [showNewSemester, setShowNewSemester] = useState(false);
  const [semesterForm, setSemesterForm] = useState(EMPTY_SEMESTER_FORM);
  const [savingSemester, setSavingSemester] = useState(false);

  // Timetable bulk import state
  const [importFile, setImportFile] = useState(null);
  const [importSemesterId, setImportSemesterId] = useState('');
  const [replaceSemester, setReplaceSemester] = useState(true);
  const [importing, setImporting] = useState(false);

  // Single slot create / edit form state
  const [showSlotForm, setShowSlotForm] = useState(false);
  const [editingSlotId, setEditingSlotId] = useState(null);
  const [slotForm, setSlotForm] = useState(EMPTY_SLOT_FORM);
  const [savingSlot, setSavingSlot] = useState(false);

  // Filter state
  const [filterSemester, setFilterSemester] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterDay, setFilterDay] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all | active | expired
  const [searchTerm, setSearchTerm] = useState('');

  const expiredCount = useMemo(
    () => slots.filter((s) => s.is_expired).length,
    [slots]
  );

  const visibleSlots = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return slots.filter((s) => {
      if (filterSemester && String(s.semester_id) !== String(filterSemester)) return false;
      if (filterDepartment && s.department !== filterDepartment) return false;
      if (filterLevel && s.level !== filterLevel) return false;
      if (filterDay && s.day_of_week !== filterDay) return false;
      if (filterStatus === 'active' && s.is_expired) return false;
      if (filterStatus === 'expired' && !s.is_expired) return false;
      if (query) {
        return [
          s.course_code,
          s.course_title,
          s.department,
          s.lecturer_name,
          s.semester_name,
        ].some((val) => String(val || '').toLowerCase().includes(query));
      }
      return true;
    });
  }, [
    slots,
    filterSemester,
    filterDepartment,
    filterLevel,
    filterDay,
    filterStatus,
    searchTerm,
  ]);

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    setSavingSemester(true);
    try {
      const res = await api.post('auth/admin-academic/semesters/', semesterForm);
      onSuccess(res.data.detail || 'New semester created.');
      setSemesterForm(EMPTY_SEMESTER_FORM);
      setShowNewSemester(false);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to create semester.');
    } finally {
      setSavingSemester(false);
    }
  };

  const handleToggleSemesterActive = async (sem) => {
    const actionLabel = sem.is_active ? 'close/archive' : 'reactivate';
    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} "${sem.name}"? ${
          sem.is_active
            ? 'Its timetable will automatically disappear from student and lecturer dashboards.'
            : 'Its timetable will become visible again (if within end date).'
        }`
      )
    ) {
      return;
    }
    onError('');
    onSuccess('');
    try {
      const res = await api.patch(`auth/admin-academic/semesters/${sem.id}/`, {
        is_active: !sem.is_active,
      });
      onSuccess(res.data.detail || 'Semester status updated.');
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to update semester.');
    }
  };

  const handleClearSemesterSlots = async (sem) => {
    if (
      !window.confirm(
        `Delete ALL ${sem.slot_count} timetable slot(s) for "${sem.name}"? This cannot be undone.`
      )
    ) {
      return;
    }
    onError('');
    onSuccess('');
    try {
      const res = await api.delete(`auth/admin-academic/timetable/?semester_id=${sem.id}`);
      onSuccess(res.data.detail || 'Semester timetable cleared.');
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to clear semester timetable.');
    }
  };

  const handleDeleteExpired = async () => {
    if (
      !window.confirm(
        `Permanently delete all ${expiredCount} expired/archived timetable slot(s)?`
      )
    ) {
      return;
    }
    onError('');
    onSuccess('');
    try {
      const res = await api.delete('auth/admin-academic/timetable/?expired=true');
      onSuccess(res.data.detail || 'Expired timetables deleted.');
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to delete expired timetables.');
    }
  };

  const handleImportTimetable = async (e) => {
    e.preventDefault();
    if (!importFile) return;
    onError('');
    onSuccess('');
    setImporting(true);
    const payload = new FormData();
    payload.append('file', importFile);
    if (importSemesterId) payload.append('semester', importSemesterId);
    payload.append('replace', replaceSemester ? 'true' : 'false');

    try {
      const res = await api.post('auth/admin-academic/timetable/import/', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onSuccess(res.data.detail || 'Timetable imported successfully.');
      setImportFile(null);
      setImportSemesterId('');
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to import timetable file.');
    } finally {
      setImporting(false);
    }
  };

  const startEditSlot = (slot) => {
    setSlotForm({
      semester_id: slot.semester_id ? String(slot.semester_id) : '',
      department: slot.department || '',
      level: slot.level || '',
      day_of_week: slot.day_of_week || 'Friday',
      start_time: (slot.start_time || '16:00:00').slice(0, 5),
      end_time: (slot.end_time || '17:00:00').slice(0, 5),
      course_code: slot.course_code || '',
      course_title: slot.course_title || '',
      units: slot.units ?? '',
      status: slot.status || 'C',
      lecturer_id: slot.lecturer_id ? String(slot.lecturer_id) : '',
      lecturer_name: slot.lecturer_name || '',
    });
    setEditingSlotId(slot.id);
    setShowSlotForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetSlotForm = () => {
    setSlotForm(EMPTY_SLOT_FORM);
    setEditingSlotId(null);
    setShowSlotForm(false);
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault();
    onError('');
    onSuccess('');
    setSavingSlot(true);
    try {
      const payload = {
        ...slotForm,
        semester_id: slotForm.semester_id ? Number(slotForm.semester_id) : null,
        lecturer_id: slotForm.lecturer_id ? Number(slotForm.lecturer_id) : null,
        units: slotForm.units ? Number(slotForm.units) : null,
      };
      if (editingSlotId) {
        const res = await api.patch(
          `auth/admin-academic/timetable/${editingSlotId}/`,
          payload
        );
        onSuccess(res.data.detail || 'Timetable slot updated.');
      } else {
        const res = await api.post('auth/admin-academic/timetable/', payload);
        onSuccess(res.data.detail || 'Timetable slot created.');
      }
      resetSlotForm();
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to save timetable slot.');
    } finally {
      setSavingSlot(false);
    }
  };

  const handleDeleteSlot = async (slot) => {
    if (
      !window.confirm(
        `Delete ${slot.course_code} (${slot.department} Level ${slot.level} · ${slot.day_of_week} ${slot.start_time_label})?`
      )
    ) {
      return;
    }
    onError('');
    onSuccess('');
    try {
      await api.delete(`auth/admin-academic/timetable/${slot.id}/`);
      onSuccess(`Deleted ${slot.course_code} timetable entry.`);
      await onRefresh();
    } catch (err) {
      onError(err.response?.data?.detail || 'Unable to delete timetable slot.');
    }
  };

  return (
    <div className="space-y-8">
      {/* 1. Semester Lifecycle & Auto-Expiry Controls */}
      <section className="rounded-2xl border border-outline-variant bg-surface-container p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-primary">
              Semester Lifecycle &amp; Auto-Expiry
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Timetables tied to a closed or past-due semester disappear automatically from student and lecturer dashboards. You can also clear or create new semesters here.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {expiredCount > 0 && (
              <button
                type="button"
                onClick={handleDeleteExpired}
                className="rounded-xl border border-error/40 bg-error/10 px-4 py-2 text-xs font-semibold text-error hover:bg-error/20"
              >
                Delete {expiredCount} Expired Slots
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowNewSemester((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary hover:brightness-110"
            >
              <span className="material-symbols-outlined text-lg">
                {showNewSemester ? 'close' : 'add'}
              </span>
              {showNewSemester ? 'Cancel' : 'Create New Semester'}
            </button>
          </div>
        </div>

        {showNewSemester && (
          <form
            onSubmit={handleCreateSemester}
            className="rounded-xl border border-primary/30 bg-surface-container-lowest p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant md:col-span-2">
              Semester Name (e.g. 2026/2027 Second Semester)
              <input
                value={semesterForm.name}
                onChange={(e) =>
                  setSemesterForm((p) => ({ ...p, name: e.target.value }))
                }
                required
                placeholder="2026/2027 Second Semester"
                className="rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
              Start Date
              <input
                type="date"
                value={semesterForm.start_date}
                onChange={(e) =>
                  setSemesterForm((p) => ({ ...p, start_date: e.target.value }))
                }
                required
                className="rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 text-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
              End Date (Auto-expires after)
              <input
                type="date"
                value={semesterForm.end_date}
                min={semesterForm.start_date || undefined}
                onChange={(e) =>
                  setSemesterForm((p) => ({ ...p, end_date: e.target.value }))
                }
                required
                className="rounded-xl border border-outline-variant bg-surface-container px-3 py-2.5 text-on-surface"
              />
            </label>
            <div className="md:col-span-4 flex items-center justify-between pt-2">
              <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={semesterForm.is_active}
                  onChange={(e) =>
                    setSemesterForm((p) => ({ ...p, is_active: e.target.checked }))
                  }
                  className="h-4 w-4 accent-primary"
                />
                Set as Active Semester immediately
              </label>
              <button
                type="submit"
                disabled={savingSemester}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary disabled:opacity-60"
              >
                {savingSemester ? 'Creating…' : 'Save Semester'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {semesters.map((sem) => (
            <div
              key={sem.id}
              className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-on-surface">{sem.name}</h3>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {sem.start_date} to {sem.end_date} · {sem.slot_count ?? 0} timetable slot(s)
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    sem.is_expired
                      ? 'bg-error/10 text-error'
                      : 'bg-primary/15 text-primary'
                  }`}
                >
                  {sem.is_expired ? 'Expired / Hidden' : 'Active'}
                </span>
              </div>
              <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-outline-variant/40">
                <button
                  type="button"
                  onClick={() => handleToggleSemesterActive(sem)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {sem.is_active ? 'Close / Archive Semester' : 'Reactivate Semester'}
                </button>
                {(sem.slot_count ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => handleClearSemesterSlots(sem)}
                    className="text-xs font-semibold text-error hover:underline"
                  >
                    Delete Semester Timetable ({sem.slot_count})
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Bulk Upload Timetable (CSV / Excel) */}
      <form
        onSubmit={handleImportTimetable}
        className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-6 space-y-5"
      >
        <div className="flex items-start gap-4">
          <span className="material-symbols-outlined text-4xl text-primary">
            calendar_add_on
          </span>
          <div className="flex-1">
            <h2 className="text-xl font-bold text-primary">
              Import Lecture Timetable (CSV or Excel)
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Upload a new semester timetable workbook (.xlsx or .csv). Lecturers and courses are matched automatically.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex flex-col gap-2 text-sm text-on-surface-variant">
            <span className="font-semibold">Timetable file (.xlsx or .csv)</span>
            <input
              key={importFile?.name || 'empty-tt'}
              type="file"
              accept=".xlsx,.xlsm,.csv"
              onChange={(e) => setImportFile(e.target.files?.[0] || null)}
              className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5"
            />
            {importFile && (
              <span className="text-primary text-xs">Selected: {importFile.name}</span>
            )}
          </label>

          <label className="flex flex-col gap-2 text-sm text-on-surface-variant">
            <span className="font-semibold">Target Semester</span>
            <select
              value={importSemesterId}
              onChange={(e) => setImportSemesterId(e.target.value)}
              className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
            >
              <option value="">Default active First Semester</option>
              {semesters.map((s) => (
                <option key={s.id} value={String(s.id)}>
                  {s.name} ({s.is_expired ? 'Expired' : 'Active'})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-on-surface cursor-pointer">
            <input
              type="checkbox"
              checked={replaceSemester}
              onChange={(e) => setReplaceSemester(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Replace existing timetable slots in the selected semester
          </label>

          <button
            type="submit"
            disabled={!importFile || importing}
            className="rounded-xl bg-primary px-6 py-3 font-semibold text-on-primary disabled:opacity-60"
          >
            {importing ? 'Importing Timetable…' : 'Import Timetable'}
          </button>
        </div>
      </form>

      {/* 3. Add / Edit Individual Timetable Slot */}
      <div className="rounded-2xl border border-outline-variant bg-surface-container">
        <button
          type="button"
          onClick={() => {
            if (showSlotForm && editingSlotId) {
              resetSlotForm();
            } else {
              setShowSlotForm((prev) => !prev);
            }
          }}
          className="w-full px-6 py-4 flex items-center justify-between text-left"
        >
          <div>
            <h2 className="font-bold text-primary">
              {editingSlotId ? 'Edit Timetable Slot' : 'Add or Assign Single Class Slot'}
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Manually schedule a class, change lecture times, or reassign a lecturer.
            </p>
          </div>
          <span className="material-symbols-outlined text-on-surface-variant">
            {showSlotForm || editingSlotId ? 'expand_less' : 'expand_more'}
          </span>
        </button>

        {(showSlotForm || editingSlotId) && (
          <form onSubmit={handleSaveSlot} className="px-6 pb-6 pt-2 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Semester
                <select
                  value={slotForm.semester_id}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, semester_id: e.target.value }))
                  }
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                >
                  <option value="">Select semester...</option>
                  {semesters.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Department *
                <select
                  value={slotForm.department}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, department: e.target.value }))
                  }
                  required
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                >
                  <option value="">Select department...</option>
                  {departments.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Level *
                <select
                  value={slotForm.level}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, level: e.target.value }))
                  }
                  required
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                >
                  <option value="">Select level...</option>
                  {levels.map((l) => (
                    <option key={l.value} value={l.value}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Day of Week *
                <select
                  value={slotForm.day_of_week}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, day_of_week: e.target.value }))
                  }
                  required
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                >
                  {DAYS.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Start Time *
                <input
                  type="time"
                  value={slotForm.start_time}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, start_time: e.target.value }))
                  }
                  required
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                End Time *
                <input
                  type="time"
                  value={slotForm.end_time}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, end_time: e.target.value }))
                  }
                  required
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Course Code *
                <input
                  value={slotForm.course_code}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, course_code: e.target.value }))
                  }
                  required
                  placeholder="e.g. CSC201"
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Course Title *
                <input
                  value={slotForm.course_title}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, course_title: e.target.value }))
                  }
                  required
                  placeholder="e.g. Computer Programming I"
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant xl:col-span-2">
                Assign Portal Lecturer
                <select
                  value={slotForm.lecturer_id}
                  onChange={(e) => {
                    const id = e.target.value;
                    const found = lecturers.find((l) => String(l.id) === id);
                    setSlotForm((p) => ({
                      ...p,
                      lecturer_id: id,
                      lecturer_name: found ? found.name || found.email : p.lecturer_name,
                    }));
                  }}
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                >
                  <option value="">Select lecturer account...</option>
                  {lecturers.map((l) => (
                    <option key={l.id} value={String(l.id)}>
                      {l.name || l.email}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                Lecturer Display Name
                <input
                  value={slotForm.lecturer_name}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, lecturer_name: e.target.value }))
                  }
                  placeholder="e.g. Dr. A. A. Ogunmakin"
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                  Units
                  <input
                    type="number"
                    min="1"
                    value={slotForm.units}
                    onChange={(e) =>
                      setSlotForm((p) => ({ ...p, units: e.target.value }))
                    }
                    className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-sm text-on-surface-variant">
                  Status
                  <select
                    value={slotForm.status}
                    onChange={(e) =>
                      setSlotForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-3 text-on-surface"
                  >
                    <option value="C">C (Compulsory)</option>
                    <option value="E">E (Elective)</option>
                    <option value="R">R (Required)</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={savingSlot}
                className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-on-primary disabled:opacity-60"
              >
                {savingSlot ? 'Saving…' : editingSlotId ? 'Update Slot' : 'Add Timetable Slot'}
              </button>
              <button
                type="button"
                onClick={resetSlotForm}
                className="rounded-xl border border-outline-variant px-5 py-3 text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 4. Filter & Manage All Timetable Slots */}
      <div className="rounded-2xl border border-outline-variant bg-surface-container p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="font-bold text-primary">
            Manage Timetable Entries ({visibleSlots.length} shown of {slots.length})
          </h2>
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search course code, title, lecturer..."
            className="w-full sm:w-72 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm text-on-surface"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={filterSemester}
            onChange={(e) => setFilterSemester(e.target.value)}
            className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
          >
            <option value="">All Semesters</option>
            {semesters.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
            className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>

          <select
            value={filterLevel}
            onChange={(e) => setFilterLevel(e.target.value)}
            className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
          >
            <option value="">All Levels</option>
            {levels.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>

          <select
            value={filterDay}
            onChange={(e) => setFilterDay(e.target.value)}
            className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
          >
            <option value="">All Days</option>
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface"
          >
            <option value="all">Active &amp; Expired</option>
            <option value="active">Active Only</option>
            <option value="expired">Expired Only</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-outline-variant bg-surface-container">
        <table className="w-full min-w-[1000px] text-left">
          <thead className="border-b border-outline-variant text-xs uppercase tracking-wide text-on-surface-variant">
            <tr>
              <th className="px-5 py-4">Course</th>
              <th className="px-5 py-4">Class</th>
              <th className="px-5 py-4">Day &amp; Time</th>
              <th className="px-5 py-4">Lecturer</th>
              <th className="px-5 py-4">Semester / Status</th>
              <th className="px-5 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant/30">
            {visibleSlots.slice(0, 150).map((slot) => (
              <tr key={slot.id} className="hover:bg-surface-container-high/40">
                <td className="px-5 py-4">
                  <strong>{slot.course_code}</strong>
                  <span className="block text-sm text-on-surface-variant">
                    {slot.course_title}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm">
                  {slot.department} · {slot.level} Level
                </td>
                <td className="px-5 py-4 text-sm">
                  <span className="font-medium text-on-surface">{slot.day_of_week}</span>
                  <span className="block text-xs text-on-surface-variant">
                    {slot.start_time_label} – {slot.end_time_label}
                  </span>
                </td>
                <td className="px-5 py-4 text-sm">
                  {slot.lecturer_name || 'Unassigned'}
                  {slot.lecturer_id ? (
                    <span className="block text-[11px] text-primary">Linked to portal user</span>
                  ) : (
                    <span className="block text-[11px] text-on-surface-variant">Display only</span>
                  )}
                </td>
                <td className="px-5 py-4 text-sm">
                  <span>{slot.semester_name || '—'}</span>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ml-2 ${
                      slot.is_expired
                        ? 'bg-error/10 text-error'
                        : 'bg-primary/15 text-primary'
                    }`}
                  >
                    {slot.is_expired ? 'Expired' : 'Active'}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3 text-sm">
                    <button
                      type="button"
                      onClick={() => startEditSlot(slot)}
                      className="text-primary underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSlot(slot)}
                      className="text-error underline"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {visibleSlots.length === 0 && (
              <tr>
                <td colSpan="6" className="px-5 py-10 text-center text-on-surface-variant">
                  No timetable entries match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {visibleSlots.length > 150 && (
          <p className="px-5 py-3 text-xs text-on-surface-variant border-t border-outline-variant/30">
            Showing first 150 of {visibleSlots.length} matching entries. Use the Department, Level, or Semester filter above to narrow down.
          </p>
        )}
      </div>
    </div>
  );
}
