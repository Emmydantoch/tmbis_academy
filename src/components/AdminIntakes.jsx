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
  const [showAddStudentForm, setShowAddStudentForm] = useState(false);
  const [studentForm, setStudentForm] = useState({
    full_name: '',
    email: '',
    jamb_registration_number: '',
    department: '',
    phone_number: '',
  });
  const [addingStudent, setAddingStudent] = useState(false);
  const [addStudentError, setAddStudentError] = useState('');
  const [addStudentNotice, setAddStudentNotice] = useState('');
  const [result, setResult] = useState(null);
  const [offerCampaign, setOfferCampaign] = useState(null);
  const [offerLoading, setOfferLoading] = useState(false);
  const [offerStarting, setOfferStarting] = useState(false);
  const [offerRetrying, setOfferRetrying] = useState(false);
  const [offerSampleReady, setOfferSampleReady] = useState(false);
  const [offerReviewed, setOfferReviewed] = useState(false);
  const [offerError, setOfferError] = useState('');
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

  const loadOfferCampaign = useCallback(async () => {
    if (!selectedIntakeId) {
      setOfferCampaign(null);
      return;
    }
    setOfferLoading(true);
    setOfferError('');
    try {
      const response = await api.get(
        `auth/admin-intakes/${selectedIntakeId}/offer-campaign/`
      );
      setOfferCampaign(response.data);
    } catch (requestError) {
      console.error('Failed to load offer-letter campaign:', requestError);
      setOfferError(
        requestError.response?.data?.detail
        || 'Unable to load offer-letter campaign information.'
      );
    } finally {
      setOfferLoading(false);
    }
  }, [selectedIntakeId]);

  useEffect(() => {
    const timeoutId = window.setTimeout(loadIntakes, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadIntakes]);

  useEffect(() => {
    if (!selectedIntakeId) return undefined;
    const timeoutId = window.setTimeout(loadOfferCampaign, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadOfferCampaign, selectedIntakeId]);

  const addSingleStudent = async (event) => {
    event.preventDefault();
    if (!selectedIntakeId) return;
    setAddingStudent(true);
    setAddStudentError('');
    setAddStudentNotice('');
    try {
      const response = await api.post(
        `auth/admin-intakes/${selectedIntakeId}/students/`,
        studentForm
      );
      setAddStudentNotice(response.data.detail);
      setStudentForm({
        full_name: '',
        email: '',
        jamb_registration_number: '',
        department: '',
        phone_number: '',
      });
      await loadIntakes();
      await loadOfferCampaign();
    } catch (requestError) {
      console.error('Failed to add a student to the intake:', requestError);
      const data = requestError.response?.data;
      setAddStudentError(
        data?.detail
        || Object.entries(data || {})
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(' ') : messages}`)
          .join(' ')
        || 'Unable to add this student.'
      );
    } finally {
      setAddingStudent(false);
    }
  };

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
        await loadOfferCampaign();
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

  const downloadOfferSample = async () => {
    if (!selectedIntakeId) return;
    setOfferError('');
    try {
      const response = await api.get(
        `auth/admin-intakes/${selectedIntakeId}/offer-preview/`,
        { responseType: 'blob' }
      );
      const objectUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'EKSU-offer-letter-sample.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
      setOfferSampleReady(true);
      setOfferReviewed(false);
    } catch (requestError) {
      console.error('Failed to download offer-letter sample:', requestError);
      setOfferError('Unable to generate the sample offer letter.');
    }
  };

  const startOfferCampaign = async () => {
    if (!selectedIntakeId || !offerCampaign) return;
    const count = offerCampaign.eligible_count;
    const confirmed = window.confirm(
      `Queue personalized offer letters for all ${count} eligible students? `
      + `The system will send up to ${offerCampaign.daily_limit} per WAT day. `
      + 'Each student gets 14 calendar days from their own successful send date.'
    );
    if (!confirmed) return;
    setOfferStarting(true);
    setOfferError('');
    setNotice('');
    try {
      const response = await api.post(
        `auth/admin-intakes/${selectedIntakeId}/offer-campaign/`,
        { confirm: true }
      );
      setNotice(response.data.detail);
      await loadOfferCampaign();
    } catch (requestError) {
      console.error('Failed to queue offer-letter campaign:', requestError);
      const details = requestError.response?.data;
      setOfferError(
        details?.detail
        || (details?.issues?.length
          ? details.issues.map((issue) => `${issue.name || issue.email}: ${issue.issues.join(' ')}`).join(' ')
          : 'Unable to queue the offer-letter campaign.')
      );
      if (details?.issues) {
        setOfferCampaign((current) => ({
          ...current,
          issues: details.issues,
          issues_truncated: details.issues_truncated || 0,
          blocked_count: details.blocked_count || details.issues.length,
        }));
      }
    } finally {
      setOfferStarting(false);
    }
  };

  const retryFailedOfferLetters = async () => {
    if (!selectedIntakeId || !offerCampaign?.campaign) return;
    const confirmed = window.confirm(
      `Requeue ${offerCampaign.campaign.failed} failed offer letter(s)? `
      + 'Only failed recipients will be retried. If the email provider accepted a message '
      + 'before reporting an error, a student could receive a duplicate.'
    );
    if (!confirmed) return;
    setOfferRetrying(true);
    setOfferError('');
    setNotice('');
    try {
      const response = await api.post(
        `auth/admin-intakes/${selectedIntakeId}/offer-campaign/`,
        { action: 'retry_failed', confirm: true }
      );
      setNotice(response.data.detail);
      await loadOfferCampaign();
    } catch (requestError) {
      console.error('Failed to requeue offer-letter deliveries:', requestError);
      setOfferError(
        requestError.response?.data?.detail
        || 'Unable to requeue failed offer-letter deliveries.'
      );
    } finally {
      setOfferRetrying(false);
    }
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-on-surface">Import student roster</h2>
            <button
              type="button"
              aria-expanded={showAddStudentForm}
              onClick={() => {
                setShowAddStudentForm((current) => !current);
                setAddStudentError('');
                setAddStudentNotice('');
              }}
              disabled={!selectedIntakeId}
              className="rounded-xl border border-primary px-4 py-2 font-semibold text-primary disabled:opacity-50"
            >
              {showAddStudentForm ? 'Cancel' : 'Add single student'}
            </button>
          </div>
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
                  setOfferCampaign(null);
                  setOfferSampleReady(false);
                  setOfferReviewed(false);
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

          {showAddStudentForm && (
            <form
              onSubmit={addSingleStudent}
              className="mt-5 rounded-2xl border border-outline-variant bg-surface-container-low p-4 sm:p-5"
            >
              <h3 className="font-semibold text-on-surface">
                Add a student to {selectedIntake?.name}
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-on-surface">
                  Full name
                  <input
                    className={`${inputClassName} mt-2`}
                    value={studentForm.full_name}
                    onChange={(event) => setStudentForm((current) => ({
                      ...current,
                      full_name: event.target.value,
                    }))}
                    maxLength={255}
                    required
                  />
                </label>
                <label className="text-sm font-medium text-on-surface">
                  Email
                  <input
                    type="email"
                    className={`${inputClassName} mt-2`}
                    value={studentForm.email}
                    onChange={(event) => setStudentForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))}
                    maxLength={254}
                    required
                  />
                </label>
                <label className="text-sm font-medium text-on-surface">
                  JAMB registration number
                  <input
                    className={`${inputClassName} mt-2`}
                    value={studentForm.jamb_registration_number}
                    onChange={(event) => setStudentForm((current) => ({
                      ...current,
                      jamb_registration_number: event.target.value,
                    }))}
                    maxLength={40}
                    required
                  />
                </label>
                <label className="text-sm font-medium text-on-surface">
                  Department
                  <input
                    className={`${inputClassName} mt-2`}
                    value={studentForm.department}
                    onChange={(event) => setStudentForm((current) => ({
                      ...current,
                      department: event.target.value,
                    }))}
                    maxLength={255}
                    required
                  />
                </label>
                <label className="text-sm font-medium text-on-surface sm:col-span-2">
                  Phone number (optional)
                  <input
                    type="tel"
                    className={`${inputClassName} mt-2`}
                    value={studentForm.phone_number}
                    onChange={(event) => setStudentForm((current) => ({
                      ...current,
                      phone_number: event.target.value,
                    }))}
                    maxLength={30}
                  />
                </label>
              </div>
              {addStudentError && (
                <div role="alert" className="mt-4 rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error">
                  {addStudentError}
                </div>
              )}
              {addStudentNotice && (
                <div role="status" className="mt-4 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm text-primary">
                  {addStudentNotice}
                </div>
              )}
              <button
                type="submit"
                disabled={addingStudent || !selectedIntakeId}
                className="mt-4 rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary disabled:opacity-50"
              >
                {addingStudent ? 'Adding student…' : 'Add student'}
              </button>
            </form>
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

        <section className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-7">
          <h2 className="text-xl font-bold text-on-surface">Personalized offer letters</h2>
          <p className="mt-2 text-sm leading-6 text-on-surface-variant">
            Review a sample PDF and the recipient checks before queuing. Each student receives
            a private PDF with their name, department, issue date, and individual 14-day
            acceptance deadline. Delivery is automatically limited to 300 students per WAT day.
          </p>

          {!selectedIntakeId ? (
            <p className="mt-4 text-sm text-on-surface-variant">Select an intake to review its offer-letter campaign.</p>
          ) : offerLoading ? (
            <p className="mt-4 text-sm text-on-surface-variant">Checking roster eligibility and campaign status...</p>
          ) : offerCampaign ? (
            <>
              <dl className="mt-5 grid grid-cols-2 gap-4 rounded-2xl border border-outline-variant bg-surface-container-low p-4 text-sm sm:grid-cols-4">
                <Summary label="Roster students" value={offerCampaign.student_count} />
                <Summary label="Eligible" value={offerCampaign.eligible_count} />
                <Summary label="Blocked" value={offerCampaign.blocked_count} />
                <Summary label="Daily limit (WAT)" value={offerCampaign.daily_limit} />
              </dl>

              {offerCampaign.campaign && (
                <div className="mt-4 rounded-2xl border border-outline-variant bg-surface-container-low p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-on-surface">Campaign progress</h3>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold capitalize text-primary">
                        {offerCampaign.campaign.status.replaceAll('_', ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={loadOfferCampaign}
                        className="rounded-lg border border-primary px-3 py-1 text-xs font-semibold text-primary"
                      >
                        Refresh
                      </button>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                    <Summary label="Sent" value={offerCampaign.campaign.sent} />
                    <Summary label="Pending" value={offerCampaign.campaign.pending} />
                    <Summary label="Sending" value={offerCampaign.campaign.sending} />
                    <Summary label="Failed" value={offerCampaign.campaign.failed} />
                  </dl>
                  {offerCampaign.campaign.failed > 0 && (
                    <div className="mt-4 border-t border-outline-variant pt-4">
                      <h4 className="text-sm font-semibold text-error">Failed deliveries</h4>
                      <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto text-xs text-on-surface-variant">
                        {offerCampaign.campaign.failures.map((failure) => (
                          <li key={`${failure.recipient_email}-${failure.attempt_count}`}>
                            <span className="font-semibold text-on-surface">
                              {failure.recipient_name} ({failure.recipient_email})
                            </span>
                            {' — '}
                            {failure.last_error || `${failure.attempt_count} attempt(s)`}
                          </li>
                        ))}
                      </ul>
                      {offerCampaign.campaign.failures_truncated > 0 && (
                        <p className="mt-2 text-xs text-on-surface-variant">
                          {offerCampaign.campaign.failures_truncated} more failed delivery(s) not shown.
                        </p>
                      )}
                      {offerCampaign.campaign.status === 'needs_attention' && (
                        <button
                          type="button"
                          onClick={retryFailedOfferLetters}
                          disabled={offerRetrying}
                          className="mt-4 rounded-xl border border-primary px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50"
                        >
                          {offerRetrying ? 'Requeuing…' : 'Retry failed deliveries'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {offerCampaign.blocked_count > 0 && (
                <div className="mt-4 rounded-2xl border border-error/30 bg-error/10 p-4">
                  <h3 className="font-semibold text-error">Correct these records before sending</h3>
                  <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto text-sm text-on-surface-variant">
                    {offerCampaign.issues.map((issue) => (
                      <li key={issue.enrollment_id}>
                        {issue.name || issue.email || `Enrollment ${issue.enrollment_id}`}: {issue.issues.join(' ')}
                      </li>
                    ))}
                  </ul>
                  {offerCampaign.issues_truncated > 0 && (
                    <p className="mt-2 text-xs text-on-surface-variant">
                      {offerCampaign.issues_truncated} more blocked record(s) not shown.
                    </p>
                  )}
                </div>
              )}

              {!offerCampaign.campaign && (
                <div className="mt-5 space-y-4">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={downloadOfferSample}
                      disabled={offerCampaign.eligible_count === 0}
                      className="rounded-xl border border-primary px-5 py-3 font-semibold text-primary disabled:opacity-50"
                    >
                      Download sample offer PDF
                    </button>
                    <button
                      type="button"
                      onClick={loadOfferCampaign}
                      className="rounded-xl border border-outline-variant px-5 py-3 font-semibold text-on-surface-variant"
                    >
                      Refresh eligibility
                    </button>
                  </div>
                  {offerSampleReady && offerCampaign.blocked_count === 0 && (
                    <label className="flex items-start gap-3 text-sm text-on-surface">
                      <input
                        type="checkbox"
                        checked={offerReviewed}
                        onChange={(event) => setOfferReviewed(event.target.checked)}
                        className="mt-1 accent-primary"
                      />
                      <span>
                        I reviewed the sample PDF and recipient count, and approve queuing
                        offer letters for this entire intake.
                      </span>
                    </label>
                  )}
                  <button
                    type="button"
                    onClick={startOfferCampaign}
                    disabled={
                      offerStarting
                      || !offerReviewed
                      || offerCampaign.eligible_count === 0
                      || offerCampaign.blocked_count > 0
                    }
                    className="rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary disabled:opacity-50"
                  >
                    {offerStarting ? 'Queuing campaign…' : 'Approve and queue offer letters'}
                  </button>
                </div>
              )}
            </>
          ) : null}

          {offerError && (
            <div role="alert" className="mt-4 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
              {offerError}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-primary/30 bg-primary/10 p-4 text-sm text-on-surface-variant">
          After import, students use the intake account setup page with their roster email and JAMB number to receive a secure password-setup link. Their JAMB number is used to match the roster; it is not their password. Importing the roster does not send emails.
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
