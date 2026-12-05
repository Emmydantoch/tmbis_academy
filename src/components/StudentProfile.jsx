import { useEffect, useState } from 'react';
import api from '../api/axios';

const editableFields = [
  'contact_address',
  'phone_number',
  'whatsapp_number',
  'gender',
  'guarantor',
  'guarantor_number',
];

const isPlaceholderEmail = (email) =>
  email?.toLowerCase().endsWith('@students.tmbis.invalid');

const inputClassName = 'w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

function getProfileForm(profile) {
  return Object.fromEntries(
    [
      ...editableFields.map((field) => [field, profile[field] || '']),
      ...(isPlaceholderEmail(profile.email) ? [['email', '']] : []),
    ]
  );
}

function ProfileField({ label, htmlFor, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-medium text-on-surface">
        {label}
      </label>
      {children}
    </div>
  );
}

function ReadOnlyProfileField({ label, htmlFor, value }) {
  return (
    <ProfileField label={`${label} (not editable)`} htmlFor={htmlFor}>
      <div className="relative">
        <input
          id={htmlFor}
          value={value || ''}
          readOnly
          disabled
          className={`${inputClassName} cursor-not-allowed bg-surface-container-low text-on-surface-variant/90 opacity-80 pl-4 pr-10`}
        />
        <span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant">
          lock
        </span>
      </div>
      <p className="mt-1.5 text-xs text-on-surface-variant">
        Contact the administrator if this information needs to be corrected.
      </p>
    </ProfileField>
  );
}

function getErrorMessage(data) {
  if (typeof data === 'string') return data;
  if (data?.detail) return data.detail;
  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([field, messages]) => `${field.replaceAll('_', ' ')}: ${Array.isArray(messages) ? messages.join(' ') : messages}`)
      .join(' ');
  }
  return 'Unable to save your profile. Please try again.';
}

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    api.get('auth/profile/')
      .then(({ data }) => {
        if (!active) return;
        setProfile(data);
        setForm(getProfileForm(data));
      })
      .catch((requestError) => {
        console.error('Failed to load student profile:', requestError);
        if (active) setError(getErrorMessage(requestError.response?.data));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
    setSuccess('');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updates = { ...form };
      if (!updates.email?.trim()) delete updates.email;
      const { data } = await api.patch('auth/profile/', updates);
      setProfile(data);
      setForm(getProfileForm(data));
      localStorage.setItem('user', JSON.stringify({
        ...JSON.parse(localStorage.getItem('user') || '{}'),
        ...data,
      }));
      window.dispatchEvent(new CustomEvent('profile-updated', { detail: data }));
      setSuccess('Your profile has been updated.');
    } catch (requestError) {
      console.error('Failed to update student profile:', requestError);
      setError(getErrorMessage(requestError.response?.data));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-10">
      <section className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-on-surface">Personal and study details</h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              Update your contact information. Your official name, matric number, and study details are protected. If your email has not been set, add a valid address and save it to lock it to your account.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
              {error}
            </div>
          )}
          {success && (
            <div role="status" className="mb-6 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
              {success}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-on-surface-variant">Loading your profile…</p>
          ) : profile?.role === 'lecturer' ? (
            <div>
              <div className="mb-8">
                <p className="text-sm uppercase tracking-widest text-primary">Lecturer account</p>
                <h2 className="mt-2 text-2xl font-bold text-on-surface">Lecturer Profile</h2>
                <p className="mt-2 text-sm text-on-surface-variant">
                  Your teaching assignments are managed by the administration.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <ProfileSummary label="Full name" value={profile.full_name} />
                <ProfileSummary label="Email" value={profile.email} />
                <ProfileSummary label="Faculty" value={profile.faculty} />
                <ProfileSummary label="Department" value={profile.department} />
                <ProfileSummary label="Lecturer ID" value={profile.lecturer_id} />
                <ProfileSummary label="Contact number" value={profile.phone_number} />
                <ProfileSummary label="Contact address" value={profile.contact_address} />
                <ProfileSummary label="Courses noted on application" value={profile.lecturer_course_preferences} />
                <ProfileSummary label="Levels noted on application" value={profile.lecturer_level_preferences} />
              </div>
            </div>
          ) : profile ? (
            <form onSubmit={saveProfile} className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              <ProfileField label="Full name (Official - not editable)" htmlFor="profile-full-name">
                <div className="relative">
                  <input
                    id="profile-full-name"
                    name="full_name"
                    value={profile.full_name || ''}
                    readOnly
                    disabled
                    className={`${inputClassName} cursor-not-allowed bg-surface-container-low text-on-surface-variant/90 opacity-80 pl-4 pr-10`}
                  />
                  <span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-on-surface-variant">
                    lock
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-on-surface-variant">
                  Official student name cannot be edited by students. Contact the administrator if you need a correction.
                </p>
              </ProfileField>
              {isPlaceholderEmail(profile.email) ? (
                <ProfileField label="Email address" htmlFor="profile-email">
                  <input
                    id="profile-email"
                    name="email"
                    type="email"
                    value={form.email || ''}
                    onChange={updateField}
                    autoComplete="email"
                    className={inputClassName}
                  />
                  <p className="mt-1.5 text-xs text-on-surface-variant">
                    Enter a valid email address. It will be locked after you save it.
                  </p>
                </ProfileField>
              ) : (
                <ProfileField label="Email (not editable)" htmlFor="profile-email">
                  <input id="profile-email" value={profile.email || ''} readOnly className={`${inputClassName} cursor-not-allowed opacity-70`} />
                </ProfileField>
              )}
              <ProfileField label="Contact address" htmlFor="profile-address">
                <textarea
                  id="profile-address"
                  name="contact_address"
                  value={form.contact_address}
                  onChange={updateField}
                  autoComplete="street-address"
                  rows="3"
                  className={inputClassName}
                />
              </ProfileField>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <ProfileField label="Contact number" htmlFor="profile-phone">
                  <input
                    id="profile-phone"
                    name="phone_number"
                    type="tel"
                    value={form.phone_number}
                    onChange={updateField}
                    autoComplete="tel"
                    className={inputClassName}
                  />
                </ProfileField>
                <ProfileField label="WhatsApp number" htmlFor="profile-whatsapp">
                  <input
                    id="profile-whatsapp"
                    name="whatsapp_number"
                    type="tel"
                    value={form.whatsapp_number}
                    onChange={updateField}
                    className={inputClassName}
                  />
                </ProfileField>
              </div>
              <ProfileField label="Gender" htmlFor="profile-gender">
                <select id="profile-gender" name="gender" value={form.gender} onChange={updateField} className={inputClassName}>
                  <option value="">Select gender</option>
                  <option value="female">Female</option>
                  <option value="male">Male</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </ProfileField>
              <ProfileField label="Name of guardian" htmlFor="profile-guardian">
                <input id="profile-guardian" name="guarantor" value={form.guarantor} onChange={updateField} className={inputClassName} />
              </ProfileField>
              <ProfileField label="Contact of guardian" htmlFor="profile-guardian-phone">
                <input id="profile-guardian-phone" name="guarantor_number" type="tel" value={form.guarantor_number} onChange={updateField} className={inputClassName} />
              </ProfileField>
              <ReadOnlyProfileField label="Course of study" htmlFor="profile-course" value={profile.department} />
              <ReadOnlyProfileField
                label="Programme type"
                htmlFor="profile-entry-mode"
                value={{
                  utme: 'UTME — 5 years',
                  direct_entry: 'Direct Entry — 4 years',
                  top_up: 'Top Up — 2 years',
                }[profile.mode_of_entry] || profile.mode_of_entry}
              />
              <ReadOnlyProfileField label="Year of entry" htmlFor="profile-entry-year" value={profile.year_of_entry} />
              <ReadOnlyProfileField label="Current level" htmlFor="profile-level" value={profile.level} />
              <ReadOnlyProfileField label="Study centre" htmlFor="profile-study-center" value={profile.study_center} />
              <ProfileField label="Matric number (not editable)" htmlFor="profile-matric">
                <input id="profile-matric" value={profile.matric_no || ''} readOnly className={`${inputClassName} cursor-not-allowed opacity-70`} />
              </ProfileField>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-48"
                >
                  {saving ? 'Saving changes…' : 'Save changes'}
                </button>
              </div>
            </form>
          ) : (
            <p className="text-sm text-on-surface-variant">Your profile could not be loaded.</p>
          )}
      </section>
    </div>
  );
}

function ProfileSummary({ label, value }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-on-surface-variant">{label}</p>
      <p className="mt-2 whitespace-pre-wrap text-on-surface">{value || 'Not provided'}</p>
    </div>
  );
}
