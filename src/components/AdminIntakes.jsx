import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import SidebarLayout from './SidebarLayout';

const navItems = [
  { icon: 'home', label: 'Home', to: '/' },
  { icon: 'dashboard', label: 'Dashboard', to: '/admin/dashboard' },
  { icon: 'people', label: 'Users', to: '/admin/users' },
  { icon: 'groups', label: 'Student Intakes', to: '/admin/intakes', active: true },
  { icon: 'school', label: 'Courses', to: '/admin/courses' },
  { icon: 'library_books', label: 'Academic Management', to: '/admin/academics' },
  { icon: 'quiz', label: 'Exams & Tests', to: '/admin/exams' },
  { icon: 'account_balance_wallet', label: 'Payments', to: '/admin/payments' },
  { icon: 'assessment', label: 'Reports', to: '/admin/reports' },
];

const inputClassName = 'w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-on-surface focus:border-primary focus:outline-none';

export default function AdminIntakes() {
  const [intakes, setIntakes] = useState([]);
  const [selectedIntakeId, setSelectedIntakeId] = useState('');
  const [name, setName] = useState('EKSU Part-time 2026');
  const [code, setCode] = useState('eksu-part-time-2026');
  const [deliveryMode, setDeliveryMode] = useState('physical');
  const [paymentMode, setPaymentMode] = useState('utme');
  const [workbook, setWorkbook] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingIntake, setSavingIntake] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadIntakes = useCallback(async () => {
    try {
      const response = await api.get('auth/admin-intakes/');
      const rows = response.data || [];
      setIntakes(rows);
      setSelectedIntakeId((current) => (
        rows.some((intake) => String(intake.id) === String(current))
          ? current
          : String(rows[0]?.id || '')
      ));
      setError('');
    } catch (requestError) {
      console.error('Failed to load student intakes:', requestError);
      setError(requestError.response?.data?.detail || 'Unable to load student intakes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(loadIntakes, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadIntakes]);

  const createIntake = async (event) => {
    event.preventDefault();
    setSavingIntake(true);
    setError('');
    setNotice('');
    try {
      const response = await api.post('auth/admin-intakes/', {
        name,
        code,
        delivery_mode: deliveryMode,
        payment_mode_of_entry: paymentMode,
      });
      setIntakes((current) => [...current, response.data].sort((a, b) => a.name.localeCompare(b.name)));
      setSelectedIntakeId(String(response.data.id));
      setResult(null);
      setNotice(`Intake "${response.data.name}" created.`);
    } catch (requestError) {
      const data = requestError.response?.data;
      setError(
        data?.detail
        || Object.entries(data || {})
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(' ') : messages}`)
          .join(' ')
        || 'Unable to create this intake.'
      );
    } finally {
      setSavingIntake(false);
    }
  };

  const uploadRoster = async (commit) => {
    if (!selectedIntakeId || !workbook) return;
    setImporting(true);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('workbook', workbook);
      formData.append('commit', String(commit));
      const response = await api.post(
        `auth/admin-intakes/${selectedIntakeId}/import/`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        }
      );
      setResult(response.data);
      setNotice(response.data.detail);
      if (commit) {
        setWorkbook(null);
        setFileInputKey((current) => current + 1);
        await loadIntakes();
      }
    } catch (requestError) {
      console.error('Failed to process student intake roster:', requestError);
      setError(requestError.response?.data?.detail || 'Unable to process this roster.');
    } finally {
      setImporting(false);
    }
  };

  const handleCommit = () => {
    const planned = (result?.new_accounts || 0) + (result?.existing_accounts || 0);
    const skipped = result?.invalid_rows || 0;
    if (!window.confirm(
      `Import ${planned} student record(s) into this intake? ${skipped} invalid row(s) will be skipped.`
    )) return;
    uploadRoster(true);
  };

  const selectedIntake = intakes.find(
    (intake) => String(intake.id) === String(selectedIntakeId)
  );

  return (
    <SidebarLayout
      title="EKSU Admin Portal"
      subtitle="Admin Portal"
      headerTitle="Student Intakes"
      navItems={navItems}
    >
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 md:p-10">
        <section className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-7">
          <h2 className="text-xl font-bold text-on-surface">Create an intake group</h2>
          <p className="mt-2 text-sm text-on-surface-variant">
            Intake membership is separate from a student&apos;s matric number, registration type, and academic semester.
          </p>
          <form onSubmit={createIntake} className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-on-surface">
              Intake name
              <input
                className={`${inputClassName} mt-2`}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={150}
                required
              />
            </label>
            <label className="text-sm font-medium text-on-surface">
              Intake code
              <input
                className={`${inputClassName} mt-2`}
                value={code}
                onChange={(event) => setCode(event.target.value)}
                maxLength={64}
                pattern="[A-Za-z0-9_-]+"
                required
              />
            </label>
            <label className="text-sm font-medium text-on-surface">
              Delivery mode
              <select
                className={`${inputClassName} mt-2`}
                value={deliveryMode}
                onChange={(event) => setDeliveryMode(event.target.value)}
              >
                <option value="physical">Physical</option>
                <option value="online">Online</option>
              </select>
            </label>
            <label className="text-sm font-medium text-on-surface">
              Payment programme type
              <select
                className={`${inputClassName} mt-2`}
                value={paymentMode}
                onChange={(event) => setPaymentMode(event.target.value)}
              >
                <option value="utme">UTME</option>
                <option value="direct_entry">Direct Entry</option>
                <option value="top_up">Top Up</option>
              </select>
            </label>
            <button
              type="submit"
              disabled={savingIntake}
              className="rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
            >
              {savingIntake ? 'Creating…' : 'Create intake'}
            </button>
          </form>
        </section>

        <section className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-7">
          <h2 className="text-xl font-bold text-on-surface">Import student roster</h2>
          <p className="mt-2 text-sm text-on-surface-variant">
            Upload an .xlsx workbook with RG_NUM, RG_CANDNAME, CO_NAME, Email, and Phone No columns.
            RG_NUM is saved as the JAMB registration number; matric numbers are left blank.
            CO_NAME is saved as the intake department. Blank phone numbers are allowed.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-on-surface">
              Intake
              <select
                className={`${inputClassName} mt-2`}
                value={selectedIntakeId}
                onChange={(event) => {
                  setSelectedIntakeId(event.target.value);
                  setResult(null);
                }}
                disabled={loading || intakes.length === 0}
              >
                <option value="">Select an intake</option>
                {intakes.map((intake) => (
                  <option key={intake.id} value={intake.id} disabled={!intake.is_active}>
                    {intake.name} ({intake.student_count} students{intake.is_active ? '' : ', inactive'})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-on-surface">
              Excel workbook
              <input
                key={fileInputKey}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className={`${inputClassName} mt-2`}
                onChange={(event) => {
                  setWorkbook(event.target.files?.[0] || null);
                  setResult(null);
                  setError('');
                }}
              />
            </label>
          </div>

          {selectedIntake && (
            <p className="mt-3 text-sm text-on-surface-variant">
              New accounts in this intake will use the {selectedIntake.payment_mode_of_entry.toUpperCase()} fee category.
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => uploadRoster(false)}
              disabled={importing || !selectedIntakeId || !workbook}
              className="rounded-xl border border-primary px-5 py-3 font-semibold text-primary disabled:opacity-50"
            >
              {importing ? 'Processing…' : 'Preview roster'}
            </button>
            {result
              && !result.commit
              && result.new_accounts + result.existing_accounts > 0 && (
              <button
                type="button"
                onClick={handleCommit}
                disabled={importing || !workbook}
                className="rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary disabled:opacity-50"
              >
                {importing ? 'Importing…' : `Import ${result.new_accounts + result.existing_accounts} eligible row(s)`}
              </button>
            )}
          </div>

          {result && (
            <div className="mt-6 rounded-2xl border border-outline-variant bg-surface-container-low p-4">
              <h3 className="font-semibold text-on-surface">
                {result.commit ? 'Import result' : 'Preview summary'}
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <Summary label="Rows in workbook" value={result.row_count} />
                <Summary label="New accounts" value={result.imported_new_accounts ?? result.new_accounts} />
                <Summary label="Existing accounts linked" value={result.linked_existing_accounts ?? result.existing_accounts} />
                <Summary label="Already in intake" value={result.already_enrolled} />
                <Summary label="Invalid/skipped rows" value={result.commit ? result.skipped_invalid_rows : result.invalid_rows} />
                <Summary label="Valid rows" value={result.valid_rows} />
              </dl>
              {result.issues?.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-on-surface">Rows requiring correction</h4>
                  <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-sm text-on-surface-variant">
                    {result.issues.map((issue) => (
                      <li key={`${issue.row}-${issue.messages.join('|')}`}>
                        Row {issue.row}: {issue.messages.join(' ')}
                      </li>
                    ))}
                  </ul>
                  {result.issues_truncated > 0 && (
                    <p className="mt-2 text-xs text-on-surface-variant">
                      Showing the first 100 issues; {result.issues_truncated} more need review.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm text-on-surface-variant">
          After import, students can visit the{' '}
          <a href="/payment" className="font-semibold text-primary underline">payment page</a>
          {' '}and use the email in the roster, then select the intake&apos;s payment type.
          A successful payment sends their account activation instructions. The import itself does not send emails.
        </section>

        {error && (
          <div role="alert" className="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
            {notice}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}

function Summary({ label, value }) {
  return (
    <div>
      <dt className="text-xs text-on-surface-variant">{label}</dt>
      <dd className="mt-1 font-semibold text-on-surface">{Number(value || 0).toLocaleString()}</dd>
    </div>
  );
}
