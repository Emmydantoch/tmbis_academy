import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axios';

const inputClassName = 'w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20';

function getErrorMessage(data) {
  if (typeof data === 'string') return data;
  if (data?.detail) return data.detail;
  return Object.values(data || {})
    .flat()
    .filter(Boolean)
    .join(' ') || 'The request could not be completed. Please try again.';
}

export default function IntakeRegistration() {
  const [searchParams] = useSearchParams();
  const uid = searchParams.get('uid');
  const token = searchParams.get('token');
  const hasSetupParams = searchParams.has('uid') || searchParams.has('token');
  const isPasswordSetup = Boolean(uid && token);
  const isInvalidSetupLink = hasSetupParams && !isPasswordSetup;
  const [intakes, setIntakes] = useState([]);
  const [intakesLoading, setIntakesLoading] = useState(!hasSetupParams);
  const [intakeCode, setIntakeCode] = useState('');
  const [email, setEmail] = useState('');
  const [jambNumber, setJambNumber] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (hasSetupParams) return;
    let active = true;
    api.get('auth/intakes/active/')
      .then(({ data }) => {
        if (!active) return;
        setIntakes(data);
        if (data.length === 1) setIntakeCode(data[0].code);
      })
      .catch((requestError) => {
        console.error('Failed to load active intakes:', requestError);
        if (active) setError('Active intakes could not be loaded. Please try again later.');
      })
      .finally(() => {
        if (active) setIntakesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [hasSetupParams]);

  const handleRequestSetup = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);
    try {
      const { data } = await api.post('auth/intakes/setup-request/', {
        intake_code: intakeCode,
        email,
        jamb_registration_number: jambNumber,
      });
      setSuccess(data.detail);
    } catch (requestError) {
      console.error('Intake account setup request failed:', requestError);
      setError(getErrorMessage(requestError.response?.data));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSetPassword = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    setIsSubmitting(true);
    try {
      const { data } = await api.post('auth/intakes/set-password/', {
        uid,
        token,
        password,
        password_confirm: passwordConfirm,
      });
      setSuccess(data.detail);
    } catch (requestError) {
      console.error('Intake password setup failed:', requestError);
      setError(getErrorMessage(requestError.response?.data));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-on-surface sm:px-6">
      <div className="mx-auto max-w-xl rounded-3xl border border-outline-variant bg-surface-container p-6 shadow-xl sm:p-9">
        <Link to="/login" className="mb-6 inline-flex text-sm font-medium text-primary hover:underline">
          Back to login
        </Link>
        <h1 className="text-2xl font-bold text-primary">
          {isPasswordSetup ? 'Choose your password' : 'Set up your intake account'}
        </h1>
        <p className="mt-3 text-sm leading-6 text-on-surface-variant">
          {isPasswordSetup
            ? 'Choose a password for future sign-ins. This secure setup link can be used once.'
            : isInvalidSetupLink
              ? 'This setup link is incomplete. Request a fresh link using your roster details.'
            : 'Enter the email and JAMB registration number on your approved roster. We will email a one-time password setup link to the roster email.'}
        </p>

        {error && (
          <div role="alert" className="mt-6 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
            {error}
          </div>
        )}
        {success && (
          <div role="status" className="mt-6 rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm text-primary">
            {success}
            {isPasswordSetup && (
              <div className="mt-3">
                <Link to="/login" className="font-semibold underline">Go to login</Link>
              </div>
            )}
          </div>
        )}

        {isInvalidSetupLink ? (
          <div role="alert" className="mt-7 rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
            This setup link is invalid or incomplete.{' '}
            <Link to="/register/intake" className="font-semibold underline">Request a new link</Link>.
          </div>
        ) : isPasswordSetup ? (
          <form onSubmit={handleSetPassword} className="mt-7 space-y-5">
            <label className="block text-sm font-medium" htmlFor="intake-password">
              New password
              <input
                id="intake-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={`${inputClassName} mt-2`}
              />
            </label>
            <label className="block text-sm font-medium" htmlFor="intake-password-confirm">
              Confirm password
              <input
                id="intake-password-confirm"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                value={passwordConfirm}
                onChange={(event) => setPasswordConfirm(event.target.value)}
                className={`${inputClassName} mt-2`}
              />
            </label>
            <p className="text-xs text-on-surface-variant">
              Use at least 12 characters with a letter, a number, and a special character.
            </p>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(success)}
              className="w-full rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary disabled:opacity-60"
            >
              {isSubmitting ? 'Saving password...' : 'Set password'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRequestSetup} className="mt-7 space-y-5">
            <label className="block text-sm font-medium" htmlFor="intake-code">
              Intake
              <select
                id="intake-code"
                required
                disabled={intakesLoading || intakes.length === 0}
                value={intakeCode}
                onChange={(event) => setIntakeCode(event.target.value)}
                className={`${inputClassName} mt-2`}
              >
                <option value="">Select your intake</option>
                {intakes.map((intake) => (
                  <option key={intake.code} value={intake.code}>{intake.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium" htmlFor="intake-email">
              Roster email
              <input
                id="intake-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={`${inputClassName} mt-2`}
              />
            </label>
            <label className="block text-sm font-medium" htmlFor="intake-jamb">
              JAMB registration number
              <input
                id="intake-jamb"
                type="text"
                autoComplete="off"
                required
                value={jambNumber}
                onChange={(event) => setJambNumber(event.target.value)}
                className={`${inputClassName} mt-2`}
              />
            </label>
            <p className="text-xs text-on-surface-variant">
              Your JAMB number is only used to match the roster record. It is not your password.
            </p>
            <p className="text-xs text-on-surface-variant">
              Already set up your account? <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
              {' '}or use <Link to="/forgot-password" className="font-medium text-primary hover:underline">Forgot Password</Link>.
            </p>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(success) || intakesLoading || intakes.length === 0}
              className="w-full rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary disabled:opacity-60"
            >
              {isSubmitting ? 'Sending setup link...' : 'Email me a setup link'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
