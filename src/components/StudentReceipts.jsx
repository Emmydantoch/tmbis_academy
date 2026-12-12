import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { EKSU_LOGO_URL } from '../constants/branding';

export default function StudentReceipts() {
  const [student, setStudent] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get('payments/receipts/')
      .then(({ data }) => {
        if (!active) return;
        setStudent(data.student);
        setReceipts(data.receipts || []);
        setError('');
      })
      .catch((requestError) => {
        console.error('Unable to load student receipts:', requestError);
        if (active) setError('Unable to load your receipts right now. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredReceipts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return receipts;
    return receipts.filter((receipt) =>
      [
        receipt.reference,
        receipt.payment_type,
        receipt.semester,
      ].some((value) => value?.toLowerCase().includes(query))
    );
  }, [receipts, searchTerm]);

  const totalPaid = receipts.reduce(
    (total, receipt) => total + Number(receipt.amount || 0),
    0
  );

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 md:p-10">
      <style>{`
        @page { margin: 16mm; }
        @media print {
          body * { visibility: hidden !important; }
          .printable-receipt, .printable-receipt * { visibility: visible !important; }
          .printable-receipt {
            display: block !important;
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            border: 0 !important;
            border-radius: 0 !important;
            background: #fff !important;
            box-shadow: none !important;
            color: #111 !important;
          }
          .printable-receipt * { color: #111 !important; }
        }
      `}</style>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
            Student portal
          </p>
          <h1 className="mt-2 text-3xl font-bold text-on-surface sm:text-4xl">
            Payment receipts
          </h1>
          <p className="mt-2 max-w-2xl text-on-surface-variant">
            View and print receipts for each successful payment made through the platform.
          </p>
        </div>
        <Link
          to="/dashboard/payment"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-on-primary transition hover:brightness-110"
        >
          <span className="material-symbols-outlined">add</span>
          Make a payment
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          {error}
        </div>
      )}

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
            Successful payments
          </p>
          <p className="mt-3 text-3xl font-bold text-primary">
            {loading ? '…' : receipts.length}
          </p>
        </div>
        <div className="rounded-3xl border border-outline-variant bg-surface-container p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
            Total paid
          </p>
          <p className="mt-3 break-words text-3xl font-bold text-primary">
            {loading ? '…' : formatCurrency(totalPaid)}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-3xl border border-outline-variant bg-surface-container">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant px-5 py-5 sm:px-7">
          <div>
            <h2 className="text-xl font-bold text-on-surface">Payment history</h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              Only confirmed successful payments are shown.
            </p>
          </div>
          <label className="relative w-full sm:max-w-xs">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
              search
            </span>
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search receipts..."
              className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-4 text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="border-b border-outline-variant text-left">
                <th className="px-5 py-4 text-xs font-semibold uppercase tracking-widest text-on-surface-variant sm:px-7">Item</th>
                <th className="px-5 py-4 text-xs font-semibold uppercase tracking-widest text-on-surface-variant sm:px-7">Session</th>
                <th className="px-5 py-4 text-xs font-semibold uppercase tracking-widest text-on-surface-variant sm:px-7">Receipt / Reference</th>
                <th className="px-5 py-4 text-xs font-semibold uppercase tracking-widest text-on-surface-variant sm:px-7">Date</th>
                <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-widest text-on-surface-variant sm:px-7">Amount</th>
                <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-widest text-on-surface-variant sm:px-7">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/30">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-on-surface-variant">
                    Loading your payment history…
                  </td>
                </tr>
              ) : filteredReceipts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <span className="material-symbols-outlined text-4xl text-on-surface-variant">
                      receipt_long
                    </span>
                    <p className="mt-3 font-medium text-on-surface">
                      {receipts.length ? 'No receipts match your search.' : 'No successful payments yet.'}
                    </p>
                    {!receipts.length && (
                      <p className="mt-1 text-sm text-on-surface-variant">
                        A receipt will appear here after your payment is confirmed.
                      </p>
                    )}
                  </td>
                </tr>
              ) : filteredReceipts.map((receipt) => (
                <tr key={receipt.reference} className="transition-colors hover:bg-surface-container-high">
                  <td className="px-5 py-5 font-medium text-on-surface sm:px-7">
                    {receipt.payment_type}
                  </td>
                  <td className="px-5 py-5 text-sm text-on-surface-variant sm:px-7">
                    {receipt.semester || '—'}
                  </td>
                  <td className="px-5 py-5 font-mono text-sm text-on-surface-variant sm:px-7">
                    {receipt.reference}
                  </td>
                  <td className="whitespace-nowrap px-5 py-5 text-sm text-on-surface-variant sm:px-7">
                    {formatDate(receipt.date)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-5 text-right font-bold text-primary sm:px-7">
                    {formatCurrency(receipt.amount)}
                  </td>
                  <td className="px-5 py-5 text-right sm:px-7">
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(receipt)}
                      className="inline-flex items-center gap-2 rounded-xl border border-primary/30 px-3 py-2 text-sm font-semibold text-primary transition hover:bg-primary/10"
                    >
                      <span className="material-symbols-outlined text-lg">print</span>
                      View / Print
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {selectedReceipt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedReceipt(null);
          }}
        >
          <section
            className="printable-receipt my-auto w-full max-w-2xl rounded-3xl border border-outline-variant bg-surface-container-lowest p-6 text-on-surface shadow-2xl sm:p-10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
          >
            <div className="mb-8 flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={EKSU_LOGO_URL}
                  alt="Ekiti State University"
                  className="h-16 w-16 rounded-full object-contain"
                />
                <div>
                  <p className="text-sm font-bold uppercase tracking-widest text-primary">
                    Ekiti State University
                  </p>
                  <p className="text-sm text-on-surface-variant">Part-Time Programme</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Close receipt"
                className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="border-y border-dashed border-outline-variant py-6">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="receipt-title" className="text-2xl font-bold text-on-surface">Payment Receipt</h2>
                  <p className="mt-1 text-sm text-on-surface-variant">Official confirmation of payment</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary">
                  <span className="material-symbols-outlined text-base">check_circle</span>
                  Successful
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                <ReceiptDetail label="Student" value={student?.name || 'Student'} />
                <ReceiptDetail label="Email" value={student?.email || '—'} />
                <ReceiptDetail label="Matric number" value={student?.matric_no || '—'} />
                <ReceiptDetail label="Payment item" value={selectedReceipt.payment_type} />
                <ReceiptDetail label="Academic session" value={selectedReceipt.semester || '—'} />
                <ReceiptDetail label="Payment date" value={formatDate(selectedReceipt.date)} />
                <ReceiptDetail label="Receipt number" value={selectedReceipt.reference} mono />
                <ReceiptDetail label="Payment gateway" value="Paystack" />
              </dl>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-on-surface-variant">Amount paid</p>
              <p className="text-2xl font-bold text-primary">{formatCurrency(selectedReceipt.amount)}</p>
            </div>
            <div className="mt-8 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="rounded-xl border border-outline-variant px-5 py-3 font-semibold text-on-surface hover:bg-surface-container"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-semibold text-on-primary hover:brightness-110"
              >
                <span className="material-symbols-outlined">print</span>
                Print / Save PDF
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function ReceiptDetail({ label, value, mono = false }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-semibold uppercase tracking-widest text-on-surface-variant">
        {label}
      </dt>
      <dd className={`mt-1 break-words font-medium text-on-surface ${mono ? 'font-mono text-sm' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
