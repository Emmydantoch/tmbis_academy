import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function IntakeInformation() {
  const [intakes, setIntakes] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingOfferId, setDownloadingOfferId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('auth/student/intake-information/'),
      api.get('auth/notifications/'),
    ])
      .then(([intakeResponse, noticeResponse]) => {
        if (!active) return;
        setIntakes(intakeResponse.data);
        setNotices(noticeResponse.data.notifications || []);
      })
      .catch((requestError) => {
        console.error('Failed to load intake information:', requestError);
        if (active) {
          setError(
            requestError.response?.data?.detail ||
            'Intake information could not be loaded. Please try again later.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const downloadOfferLetter = async (intake) => {
    setDownloadingOfferId(intake.intake_id);
    setError('');
    try {
      const response = await api.get(
        `auth/student/intakes/${intake.intake_id}/offer-letter/`,
        { responseType: 'blob' }
      );
      const objectUrl = window.URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `EKSU-offer-letter-${intake.intake_id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
      console.error('Failed to download the intake offer letter:', requestError);
      setError('Your offer letter could not be downloaded. Please try again later.');
    } finally {
      setDownloadingOfferId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-8">
      <section className="rounded-3xl border border-outline-variant bg-surface-container p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="material-symbols-outlined rounded-2xl bg-primary/10 p-3 text-3xl text-primary">
            campaign
          </span>
          <div>
            <h2 className="text-2xl font-bold text-primary">Your intake information</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-on-surface-variant">
              This portal is your channel for important intake notices and payment information.
              Course, exam, and online-session features become available after the required
              payments are complete.
            </p>
          </div>
        </div>
        <Link
          to="/dashboard/payment"
          className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary hover:opacity-90"
        >
          View payments
        </Link>
      </section>

      {error && (
        <div role="alert" className="rounded-xl border border-error/40 bg-error/10 p-4 text-sm text-error">
          {error}
        </div>
      )}

      <section className="rounded-3xl border border-outline-variant bg-surface-container p-6 sm:p-8">
        <h3 className="text-lg font-bold text-on-surface">Intake details</h3>
        {loading ? (
          <p className="mt-4 text-sm text-on-surface-variant">Loading intake details...</p>
        ) : intakes.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {intakes.map((intake, index) => (
              <article
                key={`${intake.name}-${index}`}
                className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-5"
              >
                <h4 className="font-semibold text-primary">{intake.name}</h4>
                <dl className="mt-3 space-y-2 text-sm text-on-surface-variant">
                  <div className="flex justify-between gap-4">
                    <dt>Teaching mode</dt>
                    <dd className="font-medium capitalize text-on-surface">
                      {intake.delivery_mode}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt>Department</dt>
                    <dd className="text-right font-medium text-on-surface">
                      {intake.department || 'Not specified'}
                    </dd>
                  </div>
                </dl>
                {intake.offer_letter_available && (
                  <div className="mt-4 border-t border-outline-variant pt-4">
                    <p className="text-xs text-on-surface-variant">
                      Sent {formatWATDate(intake.offer_letter_sent_at)}
                    </p>
                    <p className="mt-1 text-xs text-on-surface-variant">
                      Acceptance deadline: {formatWATDate(intake.offer_letter_acceptance_deadline)}
                    </p>
                    <button
                      type="button"
                      onClick={() => downloadOfferLetter(intake)}
                      disabled={downloadingOfferId === intake.intake_id}
                      className="mt-3 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary disabled:opacity-50"
                    >
                      {downloadingOfferId === intake.intake_id ? 'Preparing PDF…' : 'Download offer letter'}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          !error && <p className="mt-4 text-sm text-on-surface-variant">No active intake details were found.</p>
        )}
      </section>

      <section className="rounded-3xl border border-outline-variant bg-surface-container p-6 sm:p-8">
        <h3 className="text-lg font-bold text-on-surface">Notices</h3>
        {loading ? (
          <p className="mt-4 text-sm text-on-surface-variant">Loading notices...</p>
        ) : notices.length ? (
          <div className="mt-4 space-y-3">
            {notices.map((notice) => (
              <article key={notice.id} className="rounded-2xl border border-outline-variant bg-surface-container-lowest p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h4 className="font-semibold text-on-surface">{notice.title}</h4>
                  <time className="text-xs text-on-surface-variant">
                    {new Date(notice.created_at).toLocaleString()}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-on-surface-variant">
                  {notice.message}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-on-surface-variant">There are no notices yet. Check back here for updates.</p>
        )}
      </section>
    </div>
  );
}

function formatWATDate(value) {
  if (!value) return 'Not available';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Lagos',
  }).format(new Date(value));
}
