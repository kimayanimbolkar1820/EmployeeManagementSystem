
import { useEffect, useState } from "react";

const API = "http://localhost:5000/leave";

export default function LeaveApproval() {
  const [requests, setRequests] = useState([]);
  const [deductions, setDeductions] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [absenceDate, setAbsenceDate] = useState("");
  const [comment, setComment] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  async function loadAdminData() {
    try {
      const options = { credentials: "include" };

      const [requestRes, deductionRes] = await Promise.all([
        fetch(`${API}/admin/requests`, options),
        fetch(`${API}/admin/deductions`, options),
      ]);

      if (!requestRes.ok || !deductionRes.ok) {
        throw new Error("Could not load admin data. Check your login.");
      }

      setRequests(await requestRes.json());
      setDeductions(await deductionRes.json());
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function decideRequest(id, decision) {
    try {
      setProcessing(id);

      const response = await fetch(
        `${API}/admin/requests/${id}/decision`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            comment: comment[id] || "",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not process request.");
      }

      setMessage(result.message);
      await loadAdminData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setProcessing(null);
    }
  }

  async function confirmNoShow(event) {
    event.preventDefault();

    try {
      setProcessing("no-show");

      const response = await fetch(`${API}/admin/no-show/confirm`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_id: Number(employeeId),
          attendance_date: absenceDate,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not confirm no-show.");
      }

      setMessage(
        `${result.message} Deduction: ₹${Number(
          result.deduction_amount
        ).toFixed(2)}`
      );

      setEmployeeId("");
      setAbsenceDate("");
      await loadAdminData();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setProcessing(null);
    }
  }

  const pendingCount = requests.filter(
    (item) => item.status === "Pending"
  ).length;

  const approvedCount = requests.filter(
    (item) => item.status === "Approved"
  ).length;

  const rejectedCount = requests.filter(
    (item) => item.status === "Rejected"
  ).length;

  const totalDeduction = deductions.reduce(
    (sum, item) => sum + Number(item.deduction_amount || 0),
    0
  );

  const statusStyle = {
    Pending: "bg-amber-50 text-amber-700 ring-amber-200",
    Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-500">
        Loading leave management...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
              Employee Management System
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Leave Management
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Review employee leave applications and manage attendance.
            </p>
          </div>

          <button
            onClick={loadAdminData}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100"
          >
            ↻ Refresh Data
          </button>
        </div>

        {/* Message */}
        {message && (
          <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
            <span>{message}</span>
            <button
              onClick={() => setMessage("")}
              className="ml-4 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Requests"
            value={requests.length}
            subtitle="All applications"
            icon="📋"
            color="indigo"
          />
          <SummaryCard
            title="Pending Requests"
            value={pendingCount}
            subtitle="Awaiting your decision"
            icon="⏳"
            color="amber"
          />
          <SummaryCard
            title="Approved Requests"
            value={approvedCount}
            subtitle="Approved applications"
            icon="✓"
            color="emerald"
          />
          <SummaryCard
            title="Total Deductions"
            value={`₹${totalDeduction.toLocaleString("en-IN", {
              maximumFractionDigits: 2,
            })}`}
            subtitle={`${rejectedCount} rejected requests`}
            icon="₹"
            color="rose"
          />
        </div>

        {/* Leave requests */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Leave Applications
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Review requests submitted by employees.
                </p>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700">
                {pendingCount} pending
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Leave Type</th>
                  <th className="px-5 py-4">Dates</th>
                  <th className="px-5 py-4">Days</th>
                  <th className="px-5 py-4">Reason</th>
                  <th className="px-5 py-4">Document</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {requests.map((item) => (
                  <tr
                    key={item.leave_request_id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-800">
                        {item.employee_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.employee_email}
                      </p>
                      <p className="text-xs text-slate-400">
                        ID: {item.employee_id}
                      </p>
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {item.leave_name}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {String(item.start_date).slice(0, 10)}
                      <span className="mx-1 text-slate-400">→</span>
                      {String(item.end_date).slice(0, 10)}
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-700">
                      {item.total_days}
                    </td>

                    <td className="max-w-[180px] px-5 py-4 text-slate-600">
                      <p className="line-clamp-3">{item.reason}</p>
                    </td>

                    <td className="px-5 py-4">
                      {item.document_path ? (
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          Attached
                        </span>
                      ) : (
                        <span className="text-slate-400">No document</span>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                          statusStyle[item.status] ||
                          "bg-slate-100 text-slate-600 ring-slate-200"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {item.status === "Pending" ? (
                        <div className="w-48 space-y-2">
                          <textarea
                            rows="2"
                            placeholder="Optional admin comment..."
                            value={comment[item.leave_request_id] || ""}
                            onChange={(e) =>
                              setComment((previous) => ({
                                ...previous,
                                [item.leave_request_id]: e.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 p-2 text-xs outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                          />

                          <div className="flex gap-2">
                            <button
                              disabled={processing === item.leave_request_id}
                              onClick={() =>
                                decideRequest(item.leave_request_id, "Approved")
                              }
                              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Approve
                            </button>

                            <button
                              disabled={processing === item.leave_request_id}
                              onClick={() =>
                                decideRequest(item.leave_request_id, "Rejected")
                              }
                              className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">
                          Reviewed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

                {requests.length === 0 && (
                  <tr>
                    <td colSpan="8" className="px-5 py-12 text-center">
                      <p className="font-semibold text-slate-700">
                        No leave applications yet
                      </p>
                      <p className="mt-1 text-sm text-slate-400">
                        New employee requests will appear here.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* No show section */}
        <section className="rounded-2xl border border-amber-200 bg-white shadow-sm">
          <div className="border-b border-amber-100 bg-amber-50/70 px-5 py-5 sm:px-6">
            <h2 className="text-lg font-bold text-slate-900">
              Attendance & No-Show Verification
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Verify an employee's absence before recording an unpaid day.
            </p>
          </div>

          <form
            onSubmit={confirmNoShow}
            className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-3 sm:items-end sm:p-6"
          >
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Employee ID
              </span>
              <input
                type="number"
                min="1"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="Enter employee ID"
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">
                Absence Date
              </span>
              <input
                type="date"
                value={absenceDate}
                onChange={(e) => setAbsenceDate(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </label>

            <button
              type="submit"
              disabled={processing === "no-show"}
              className="rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
            >
              {processing === "no-show"
                ? "Processing..."
                : "Confirm No-Show"}
            </button>
          </form>

          <p className="px-5 pb-5 text-xs text-amber-700 sm:px-6">
            Important: Confirm only after checking attendance and ensuring
            that no approved leave exists. The backend should prevent duplicate
            deductions.
          </p>
        </section>

        {/* Salary deductions */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
            <h2 className="text-lg font-bold text-slate-900">
              Salary Deduction History
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Records of unpaid absences and salary deductions.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Month</th>
                  <th className="px-5 py-4">Unpaid Days</th>
                  <th className="px-5 py-4">Daily Salary</th>
                  <th className="px-5 py-4">Deduction</th>
                  <th className="px-5 py-4">Reason</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {deductions.map((item) => (
                  <tr
                    key={item.deduction_id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {item.employee_name}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {String(item.deduction_month).slice(0, 10)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.absent_days}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      ₹{Number(item.daily_salary).toFixed(2)}
                    </td>
                    <td className="px-5 py-4 font-bold text-rose-600">
                      ₹{Number(item.deduction_amount).toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {item.deduction_reason}
                    </td>
                  </tr>
                ))}

                {deductions.length === 0 && (
                  <tr>
                    <td colSpan="6" className="px-5 py-12 text-center text-slate-400">
                      No salary deductions recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
}

function SummaryCard({ title, value, subtitle, icon, color }) {
  const colors = {
    indigo: "bg-indigo-50 text-indigo-600",
    amber: "bg-amber-50 text-amber-600",
    emerald: "bg-emerald-50 text-emerald-600",
    rose: "bg-rose-50 text-rose-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold ${colors[color]}`}>
          {icon}
        </span>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}
