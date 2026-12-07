
import { useEffect, useState } from "react";

const API = "http://localhost:5000/leave";

const leaveStyles = {
    Casual: {
        icon: "🌴",
        color: "bg-blue-50 text-blue-600",
        bar: "bg-blue-500"
    },
    Paid: {
        icon: "💰",
        color: "bg-violet-50 text-violet-600",
        bar: "bg-violet-500"
    },
    Sick: {
        icon: "🩺",
        color: "bg-rose-50 text-rose-600",
        bar: "bg-rose-500"
    },
    Unpaid: {
        icon: "📅",
        color: "bg-amber-50 text-amber-600",
        bar: "bg-amber-500"
    }
};

const statusStyles = {
    Pending: "bg-amber-50 text-amber-700 ring-amber-200",
    Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    Rejected: "bg-rose-50 text-rose-700 ring-rose-200"
};

export default function LeaveDashboard() {
    const [balances, setBalances] = useState([]);
    const [history, setHistory] = useState([]);
    const [notifications, setNotifications] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [messageType, setMessageType] = useState("success");

    const [form, setForm] = useState({
        leave_type: "Casual",
        start_date: "",
        end_date: "",
        reason: "",
        document: null
    });

    async function loadDashboard() {
        try {
            const options = { credentials: "include" };

            const [balanceRes, historyRes, notificationRes] =
                await Promise.all([
                    fetch(`${API}/employee/balances`, options),
                    fetch(`${API}/employee/history`, options),
                    fetch(`${API}/employee/notifications`, options)
                ]);

            if (!balanceRes.ok || !historyRes.ok || !notificationRes.ok) {
                throw new Error("Unable to load your dashboard. Please log in again.");
            }

            const [balanceData, historyData, notificationData] =
                await Promise.all([
                    balanceRes.json(),
                    historyRes.json(),
                    notificationRes.json()
                ]);

            setBalances(balanceData);
            setHistory(historyData);
            setNotifications(notificationData);

        } catch (error) {
            setMessage(error.message);
            setMessageType("error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadDashboard();
    }, []);

    function handleChange(event) {
        const { name, value, files } = event.target;

        setForm(previous => ({
            ...previous,
            [name]: name === "document" ? files[0] : value
        }));
    }

    async function submitLeave(event) {
        event.preventDefault();
        setMessage("");

        if (form.end_date < form.start_date) {
            setMessage("End date cannot be before start date.");
            setMessageType("error");
            return;
        }

        setSubmitting(true);

        const data = new FormData();

        data.append("leave_type", form.leave_type);
        data.append("start_date", form.start_date);
        data.append("end_date", form.end_date);
        data.append("reason", form.reason);

        if (form.document) {
            data.append("document", form.document);
        }

        try {
            const response = await fetch(`${API}/employee/apply`, {
                method: "POST",
                credentials: "include",
                body: data
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Application failed.");
            }

            setMessage("Your leave request has been submitted successfully!");
            setMessageType("success");

            setForm({
                leave_type: "Casual",
                start_date: "",
                end_date: "",
                reason: "",
                document: null
            });

            event.target.reset();
            await loadDashboard();

        } catch (error) {
            setMessage(error.message);
            setMessageType("error");
        } finally {
            setSubmitting(false);
        }
    }

    async function markRead(notificationId) {
        try {
            const response = await fetch(
                `${API}/employee/notifications/${notificationId}/read`,
                {
                    method: "PUT",
                    credentials: "include"
                }
            );

            if (!response.ok) {
                throw new Error("Could not update notification.");
            }

            await loadDashboard();

        } catch (error) {
            setMessage(error.message);
            setMessageType("error");
        }
    }

    const unreadCount = notifications.filter(item => !item.is_read).length;
    const pendingCount = history.filter(item => item.status === "Pending").length;
    const approvedCount = history.filter(item => item.status === "Approved").length;

    const totalAvailable = balances.reduce(
        (total, item) => total + Number(item.available_days || 0),
        0
    );

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto" />
                    <p className="mt-4 text-slate-500 font-medium">
                        Loading your dashboard...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-800">

            {/* TOP NAVIGATION */}
            <header className="bg-white border-b border-slate-200 px-5 md:px-10 py-4 flex justify-between items-center sticky top-0 z-20">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-lg">
                        H
                    </div>
                    <div>
                        <h1 className="font-bold text-lg text-slate-900">
                            HR Portal
                        </h1>
                        <p className="text-xs text-slate-400">
                            Employee Workspace
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div className="relative">
                        <span className="text-xl">🔔</span>
                        {unreadCount > 0 && (
                            <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">
                                {unreadCount}
                            </span>
                        )}
                    </div>

                    <div className="hidden sm:flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                            E
                        </div>
                        <div>
                            <p className="text-sm font-semibold">Employee</p>
                            <p className="text-xs text-slate-400">Workspace</p>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-5 md:px-10 py-8">

                {/* PAGE INTRO */}
                <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 mb-8">
                    <div>
                        <p className="text-sm text-indigo-600 font-semibold mb-2">
                            EMPLOYEE SELF SERVICE
                        </p>
                        <h2 className="text-3xl font-bold text-slate-900">
                            Leave Management
                        </h2>
                        <p className="text-slate-500 mt-2">
                            Track your leave balance, submit requests and stay updated.
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
                        <p className="text-xs text-slate-400">Current leave year</p>
                        <p className="font-semibold text-slate-800">
                            {new Date().getFullYear()}
                        </p>
                    </div>
                </div>

                {/* ALERT MESSAGE */}
                {message && (
                    <div className={`mb-6 p-4 rounded-xl border flex items-center gap-3 ${
                        messageType === "success"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}>
                        <span>{messageType === "success" ? "✓" : "⚠"}</span>
                        <p className="text-sm font-medium">{message}</p>
                        <button
                            onClick={() => setMessage("")}
                            className="ml-auto font-bold"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* OVERVIEW CARDS */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-9">

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-slate-500">Total Available</p>
                            <span className="text-xl">📊</span>
                        </div>
                        <h3 className="text-3xl font-bold mt-3 text-slate-900">
                            {totalAvailable}
                        </h3>
                        <p className="text-xs text-slate-400 mt-2">
                            Days across all leave types
                        </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-slate-500">Pending Requests</p>
                            <span className="text-xl">⏳</span>
                        </div>
                        <h3 className="text-3xl font-bold mt-3 text-amber-600">
                            {pendingCount}
                        </h3>
                        <p className="text-xs text-slate-400 mt-2">
                            Awaiting admin approval
                        </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-slate-500">Approved Requests</p>
                            <span className="text-xl">✅</span>
                        </div>
                        <h3 className="text-3xl font-bold mt-3 text-emerald-600">
                            {approvedCount}
                        </h3>
                        <p className="text-xs text-slate-400 mt-2">
                            Successfully approved
                        </p>
                    </div>

                    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-center">
                            <p className="text-sm text-slate-500">Notifications</p>
                            <span className="text-xl">🔔</span>
                        </div>
                        <h3 className="text-3xl font-bold mt-3 text-indigo-600">
                            {unreadCount}
                        </h3>
                        <p className="text-xs text-slate-400 mt-2">
                            Unread updates
                        </p>
                    </div>

                </section>

                {/* LEAVE BALANCE */}
                <section className="mb-10">
                    <div className="flex justify-between items-center mb-5">
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">
                                My Leave Balance
                            </h3>
                            <p className="text-sm text-slate-500 mt-1">
                                Your annual leave entitlement and usage
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {balances.map(item => {
                            const style = leaveStyles[item.leave_name] || leaveStyles.Casual;
                            const percentage = Number(item.entitled_days) > 0
                                ? Math.min(
                                    100,
                                    (Number(item.used_days) / Number(item.entitled_days)) * 100
                                )
                                : 0;

                            return (
                                <article
                                    key={item.leave_name}
                                    className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition"
                                >
                                    <div className="flex justify-between items-center">
                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl ${style.color}`}>
                                            {style.icon}
                                        </div>
                                        <span className="text-xs text-slate-400">
                                            {item.leave_year}
                                        </span>
                                    </div>

                                    <h4 className="font-semibold mt-4 text-slate-700">
                                        {item.leave_name} Leave
                                    </h4>

                                    <div className="flex items-end gap-2 mt-2">
                                        <span className="text-3xl font-bold text-slate-900">
                                            {item.available_days}
                                        </span>
                                        <span className="text-sm text-slate-400 mb-1">
                                            days left
                                        </span>
                                    </div>

                                    <div className="w-full h-2 bg-slate-100 rounded-full mt-4 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${style.bar}`}
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>

                                    <div className="flex justify-between text-xs text-slate-400 mt-2">
                                        <span>Used: {item.used_days}</span>
                                        <span>Entitled: {item.entitled_days}</span>
                                    </div>
                                </article>
                            );
                        })}

                        {balances.length === 0 && (
                            <div className="col-span-full bg-white rounded-xl border p-6 text-slate-500">
                                No leave balances have been assigned yet.
                            </div>
                        )}
                    </div>
                </section>

                {/* APPLICATION FORM */}
                <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">

                    <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm p-6 md:p-8">
                        <div className="mb-6">
                            <h3 className="text-xl font-bold text-slate-900">
                                Apply for Leave
                            </h3>
                            <p className="text-sm text-slate-500 mt-1">
                                Fill in the details below to submit a new request.
                            </p>
                        </div>

                        <form onSubmit={submitLeave} className="space-y-5">

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Leave Category
                                </label>

                                <select
                                    name="leave_type"
                                    value={form.leave_type}
                                    onChange={handleChange}
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                                >
                                    <option value="Casual">Casual Leave</option>
                                    <option value="Paid">Paid Leave</option>
                                    <option value="Sick">Sick Leave</option>
                                    <option value="Unpaid">Unpaid Leave</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Start Date
                                    </label>
                                    <input
                                        type="date"
                                        name="start_date"
                                        value={form.start_date}
                                        onChange={handleChange}
                                        min={new Date().toISOString().slice(0, 10)}
                                        required
                                        className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        End Date
                                    </label>
                                    <input
                                        type="date"
                                        name="end_date"
                                        value={form.end_date}
                                        onChange={handleChange}
                                        min={form.start_date || new Date().toISOString().slice(0, 10)}
                                        required
                                        className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Reason for Leave
                                </label>
                                <textarea
                                    name="reason"
                                    value={form.reason}
                                    onChange={handleChange}
                                    placeholder="Please explain the reason for your leave..."
                                    rows="4"
                                    required
                                    className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Supporting Document
                                    <span className="font-normal text-slate-400 ml-2">
                                        (Optional)
                                    </span>
                                </label>

                                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 rounded-xl p-6 cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/30 transition">
                                    <span className="text-3xl mb-2">📎</span>
                                    <span className="text-sm font-medium text-slate-700">
                                        {form.document
                                            ? form.document.name
                                            : "Click to upload a document"}
                                    </span>
                                    <span className="text-xs text-slate-400 mt-1">
                                        PDF, JPG or PNG · Maximum 5 MB
                                    </span>
                                    <input
                                        type="file"
                                        name="document"
                                        accept=".pdf,.jpg,.jpeg,.png"
                                        onChange={handleChange}
                                        className="hidden"
                                    />
                                </label>
                            </div>

                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
                                <p className="text-xs text-slate-400">
                                    Your request will be sent to the admin for approval.
                                </p>

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="w-full sm:w-auto px-7 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-semibold rounded-xl shadow-lg shadow-indigo-100 transition"
                                >
                                    {submitting ? "Submitting..." : "Submit Request →"}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* HELPFUL INFO */}
                    <aside className="bg-indigo-950 rounded-2xl p-6 md:p-7 text-white">
                        <div className="text-3xl mb-5">💡</div>
                        <h3 className="text-xl font-bold">
                            Before you apply
                        </h3>

                        <div className="space-y-5 mt-6">
                            <div>
                                <p className="font-semibold text-indigo-200 text-sm">
                                    01. Select leave type
                                </p>
                                <p className="text-sm text-indigo-100/70 mt-1">
                                    Choose casual, paid, sick or unpaid leave.
                                </p>
                            </div>

                            <div>
                                <p className="font-semibold text-indigo-200 text-sm">
                                    02. Add your dates
                                </p>
                                <p className="text-sm text-indigo-100/70 mt-1">
                                    Select the dates for which you need leave.
                                </p>
                            </div>

                            <div>
                                <p className="font-semibold text-indigo-200 text-sm">
                                    03. Explain your reason
                                </p>
                                <p className="text-sm text-indigo-100/70 mt-1">
                                    Provide details and attach supporting documents if needed.
                                </p>
                            </div>

                            <div>
                                <p className="font-semibold text-indigo-200 text-sm">
                                    04. Wait for approval
                                </p>
                                <p className="text-sm text-indigo-100/70 mt-1">
                                    You will receive a notification once the admin reviews your request.
                                </p>
                            </div>
                        </div>

                        <div className="border-t border-indigo-800 mt-8 pt-5">
                            <p className="text-xs text-indigo-200">
                                Note: Unpaid leave may result in salary deductions
                                according to your organisation's payroll policy.
                            </p>
                        </div>
                    </aside>
                </section>

                {/* LEAVE HISTORY */}
                <section className="bg-white border border-slate-200 rounded-2xl shadow-sm mb-10">
                    <div className="p-6 border-b border-slate-100">
                        <h3 className="text-xl font-bold text-slate-900">
                            Leave Application History
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Track the progress of your previous applications.
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
                                <tr>
                                    <th className="px-6 py-4">Leave Type</th>
                                    <th className="px-6 py-4">Start Date</th>
                                    <th className="px-6 py-4">End Date</th>
                                    <th className="px-6 py-4">Days</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Admin Comment</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {history.map(item => (
                                    <tr
                                        key={item.leave_request_id}
                                        className="hover:bg-slate-50 transition"
                                    >
                                        <td className="px-6 py-4 font-semibold text-slate-800">
                                            {item.leave_name}
                                        </td>

                                        <td className="px-6 py-4 text-slate-500">
                                            {String(item.start_date).slice(0, 10)}
                                        </td>

                                        <td className="px-6 py-4 text-slate-500">
                                            {String(item.end_date).slice(0, 10)}
                                        </td>

                                        <td className="px-6 py-4 font-medium">
                                            {item.total_days}
                                        </td>

                                        <td className="px-6 py-4">
                                            <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ring-1 ${
                                                statusStyles[item.status] || "bg-slate-100 text-slate-600"
                                            }`}>
                                                {item.status}
                                            </span>
                                        </td>

                                        <td className="px-6 py-4 text-slate-500">
                                            {item.admin_comment || "—"}
                                        </td>
                                    </tr>
                                ))}

                                {history.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="text-center py-12 text-slate-400">
                                            <div className="text-3xl mb-2">📭</div>
                                            No leave applications yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* NOTIFICATIONS */}
                <section className="bg-white border border-slate-200 rounded-2xl shadow-sm">
                    <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                        <div>
                            <h3 className="text-xl font-bold text-slate-900">
                                Notifications
                            </h3>
                            <p className="text-sm text-slate-500 mt-1">
                                Updates about your leave applications
                            </p>
                        </div>

                        {unreadCount > 0 && (
                            <span className="bg-indigo-50 text-indigo-700 text-xs font-semibold px-3 py-2 rounded-full">
                                {unreadCount} unread
                            </span>
                        )}
                    </div>

                    <div className="divide-y divide-slate-100">
                        {notifications.map(item => (
                            <article
                                key={item.notification_id}
                                className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                    !item.is_read ? "bg-indigo-50/40" : ""
                                }`}
                            >
                                <div className="flex gap-3">
                                    <div className="w-10 h-10 shrink-0 rounded-full bg-indigo-100 flex items-center justify-center">
                                        🔔
                                    </div>

                                    <div>
                                        <p className="text-sm text-slate-700 font-medium">
                                            {item.message}
                                        </p>
                                        <p className="text-xs text-slate-400 mt-1">
                                            {new Date(item.created_at).toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                {!item.is_read && (
                                    <button
                                        type="button"
                                        onClick={() => markRead(item.notification_id)}
                                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 whitespace-nowrap"
                                    >
                                        Mark as read
                                    </button>
                                )}
                            </article>
                        ))}

                        {notifications.length === 0 && (
                            <p className="text-center py-10 text-slate-400">
                                You're all caught up. No notifications yet.
                            </p>
                        )}
                    </div>
                </section>

                <footer className="text-center text-xs text-slate-400 py-8">
                    HR Portal · Employee Leave Management
                </footer>

            </main>
        </div>
    );
}
