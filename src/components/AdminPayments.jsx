import { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import SidebarLayout from './SidebarLayout';

const emptySummary = { total_revenue: 0, overdue: 0, pending: 0 };

export default function AdminPayments() {
    const [filterStatus, setFilterStatus] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');
    const [payments, setPayments] = useState([]);
    const [summary, setSummary] = useState(emptySummary);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [deletingPaymentId, setDeletingPaymentId] = useState(null);

    const fetchPayments = useCallback(async () => {
        try {
            const response = await api.get('payments/admin/');
            setPayments(response.data.payments || []);
            setSummary(response.data.summary || emptySummary);
            setError('');
        } catch (err) {
            console.error('Failed to load payment data:', err);
            setError('Unable to load live payment data right now.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const initialFetch = window.setTimeout(fetchPayments, 0);
        const intervalId = setInterval(fetchPayments, 30000);
        return () => {
            window.clearTimeout(initialFetch);
            clearInterval(intervalId);
        };
    }, [fetchPayments]);

    const deletePayment = async (payment) => {
        const confirmed = window.confirm(
            `Permanently delete the ${payment.status.toLowerCase()} payment ${payment.id}? This cannot be undone. Verify pending transactions with Paystack first. Successful payments cannot be deleted.`
        );
        if (!confirmed) return;

        setDeletingPaymentId(payment.record_id);
        setError('');
        setNotice('');
        try {
            await api.delete(`payments/admin/${payment.record_id}/`);
            setNotice(`Payment ${payment.id} was deleted.`);
            await fetchPayments();
        } catch (requestError) {
            console.error('Unable to delete payment:', requestError);
            setError(
                requestError.response?.data?.detail ||
                'Unable to delete this payment. Please try again.'
            );
        } finally {
            setDeletingPaymentId(null);
        }
    };

    const filteredPayments = payments.filter((payment) =>
        (filterStatus === 'All' || payment.status === filterStatus) &&
        (payment.student.toLowerCase().includes(searchTerm.toLowerCase()) ||
            payment.id.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const navItems = [
        { icon: 'home', label: 'Home', to: '/' },
        { icon: 'dashboard', label: 'Dashboard', to: '/admin/dashboard' },
        { icon: 'people', label: 'Users', to: '/admin/users' },
        { icon: 'school', label: 'Courses', to: '/admin/courses' },
        { icon: 'library_books', label: 'Academic Management', to: '/admin/academics' },
        { icon: 'quiz', label: 'Exams & Tests', to: '/admin/exams' },
        { icon: 'account_balance_wallet', label: 'Payments', to: '/admin/payments', active: true },
        { icon: 'assessment', label: 'Reports', to: '/admin/reports' },
    ];

    return (
    <SidebarLayout
        title="EKSU Admin Portal"
        subtitle="Admin Portal"
        headerTitle="Payment History"
        navItems={navItems}
        headerActions={
            <div className="relative hidden lg:block">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
                <input 
                    type="text" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search students or invoice..." 
                    className="w-56 xl:w-72 rounded-full border border-outline-variant bg-surface-container-lowest py-2 pl-10 pr-4 focus:border-primary focus:outline-none"
                />
            </div>
        }
    >
        <div className="p-4 sm:p-6 md:p-10 max-w-7xl mx-auto">
            {error && (
                <div className="mb-6 rounded-2xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                    {error}
                </div>
            )}
            {notice && (
                <div role="status" className="mb-6 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-primary">
                    {notice}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-10">
            <div className="bg-surface-container p-5 sm:p-8 rounded-3xl border-l-4 border-primary">
                <p className="text-on-surface-variant uppercase tracking-widest text-xs sm:text-sm">Total Revenue</p>
                <p className="text-2xl sm:text-4xl font-bold text-primary mt-2 break-words">{loading ? '…' : formatCurrency(summary.total_revenue)}</p>
                <p className="text-primary text-sm mt-2">Live data</p>
            </div>
            <div className="bg-surface-container p-5 sm:p-8 rounded-3xl border-l-4 border-error">
                <p className="text-on-surface-variant uppercase tracking-widest text-xs sm:text-sm">Overdue</p>
                <p className="text-2xl sm:text-4xl font-bold text-primary mt-2 break-words">{loading ? '…' : formatCurrency(summary.overdue)}</p>
                <p className="text-error text-sm mt-2">Failed payments</p>
            </div>
            <div className="bg-surface-container p-5 sm:p-8 rounded-3xl border-l-4 border-secondary">
                <p className="text-on-surface-variant uppercase tracking-widest text-xs sm:text-sm">Pending</p>
                <p className="text-2xl sm:text-4xl font-bold text-primary mt-2 break-words">{loading ? '…' : formatCurrency(summary.pending)}</p>
                <p className="text-secondary text-sm mt-2">Awaiting settlement</p>
            </div>
            </div>

            <div className="relative mb-4 lg:hidden">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search students or invoice..."
                    className="w-full rounded-full border border-outline-variant bg-surface-container-lowest py-2.5 pl-10 pr-4 text-sm focus:border-primary focus:outline-none"
                />
            </div>

            <div className="flex flex-wrap gap-2 sm:gap-3 mb-6 sm:mb-8">
            {["All", "Paid", "Pending", "Overdue"].map((status) => (
                <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2 sm:px-6 sm:py-3 rounded-2xl text-sm font-medium transition-all ${
                    filterStatus === status 
                    ? 'bg-primary text-on-primary' 
                    : 'bg-surface-container border border-outline-variant hover:border-primary'
                }`}
                >
                {status}
                </button>
            ))}
            </div>

            <div className="bg-surface-container rounded-3xl overflow-hidden border border-outline-variant">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[680px]">
                <thead>
                <tr className="border-b border-outline-variant">
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-4 sm:py-5 font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Student</th>
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-4 sm:py-5 font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Invoice #</th>
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-4 sm:py-5 font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Description</th>
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-4 sm:py-5 font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Date</th>
                    <th className="text-left px-4 sm:px-6 lg:px-8 py-4 sm:py-5 font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Status</th>
                    <th className="text-right px-4 sm:px-6 lg:px-8 py-4 sm:py-5 font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Amount</th>
                    <th className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5 text-right font-label-md text-on-surface-variant uppercase text-xs tracking-widest">Action</th>
                </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                {filteredPayments.length === 0 ? (
                    <tr>
                        <td colSpan="7" className="px-6 py-10 text-center text-sm text-on-surface-variant">
                            No payments match the selected filters.
                        </td>
                    </tr>
                ) : filteredPayments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-surface-container-high transition-colors">
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                        <div className="font-medium text-on-surface">{payment.student}</div>
                        <div className="text-xs text-on-surface-variant">{payment.level}</div>
                    </td>
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 font-mono text-on-surface-variant text-sm">{payment.id}</td>
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-on-surface text-sm">{payment.description}</td>
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-on-surface-variant text-sm whitespace-nowrap">{formatDate(payment.date)}</td>
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
                        <span className={`inline-flex px-3 sm:px-4 py-1 rounded-full text-xs font-medium ${
                        payment.status === 'Paid' ? 'bg-primary/10 text-primary' :
                        payment.status === 'Overdue' ? 'bg-error/10 text-error' : 
                        'bg-secondary/10 text-secondary'
                        }`}>
                        {payment.status}
                        </span>
                    </td>
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-right font-bold text-primary whitespace-nowrap">{formatCurrency(payment.amount)}</td>
                    <td className="px-4 sm:px-6 lg:px-8 py-4 sm:py-6 text-right">
                        {payment.status === 'Paid' ? (
                            <span
                                title="Successful payments are protected"
                                className="inline-flex items-center gap-1 text-xs text-on-surface-variant"
                            >
                                <span className="material-symbols-outlined text-base">lock</span>
                                Protected
                            </span>
                        ) : (
                            <button
                                type="button"
                                onClick={() => deletePayment(payment)}
                                disabled={deletingPaymentId === payment.record_id}
                                aria-label={`Delete payment ${payment.id}`}
                                className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-error hover:bg-error/10 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <span className="material-symbols-outlined text-base">delete</span>
                                {deletingPaymentId === payment.record_id ? 'Deleting…' : 'Delete'}
                            </button>
                        )}
                    </td>
                    </tr>
                ))}
                </tbody>
            </table>
            </div>
            </div>
        </div>
    </SidebarLayout>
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