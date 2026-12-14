
import React, { useEffect, useState } from "react";

const API = "http://localhost:5000/attendance";

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const EmpAttendance = () => {
  const [records, setRecords] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(
    getToday().slice(0, 7)
  );
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState("");

  const todayRecord = records.find(
    (record) => record.attendance_date === getToday()
  );

  const fetchAttendance = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        `${API}/my-attendance?month=${selectedMonth}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Unable to fetch attendance records.");
      }

      const data = await response.json();
      setRecords(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [selectedMonth]);

  const handleAttendance = async (action) => {
    try {
      setActionLoading(true);
      setMessage("");

      const response = await fetch(`${API}/${action}`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Attendance action failed.");
      }

      setMessage(data.message);
      await fetchAttendance();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="p-6 bg-gray-100 min-h-screen">

      <h1 className="text-2xl font-bold mb-2">
        My Attendance
      </h1>

      <p className="text-gray-600 mb-6">
        View your daily attendance and working hours.
      </p>

      {/* Today's Attendance */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">
          Today's Shift
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">

          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-500">Check In</p>
            <p className="font-semibold text-lg">
              {todayRecord?.check_in || "--"}
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-500">Check Out</p>
            <p className="font-semibold text-lg">
              {todayRecord?.check_out || "--"}
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-500">Working Hours</p>
            <p className="font-semibold text-lg">
              {todayRecord?.working_hours ?? "0.00"} hrs
            </p>
          </div>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={() => handleAttendance("check-in")}
            disabled={actionLoading || !!todayRecord}
            className="bg-green-600 text-white px-5 py-2 rounded-lg
            hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            {actionLoading ? "Please wait..." : "Check In"}
          </button>

          <button
            onClick={() => handleAttendance("check-out")}
            disabled={
              actionLoading ||
              !todayRecord ||
              !!todayRecord.check_out
            }
            className="bg-red-600 text-white px-5 py-2 rounded-lg
            hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            Check Out
          </button>

        </div>

        {message && (
          <p className="mt-4 text-sm text-blue-700">
            {message}
          </p>
        )}
      </div>

      {/* Attendance History */}
      <div className="bg-white rounded-xl shadow p-6">

        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
          <h2 className="text-lg font-semibold">
            Attendance History
          </h2>

          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border rounded-lg px-3 py-2"
          />
        </div>

        {loading ? (
          <p className="text-gray-500">Loading attendance...</p>
        ) : records.length === 0 ? (
          <p className="text-gray-500 py-6 text-center">
            No attendance records found for this month.
          </p>
        ) : (

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">

              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Check In</th>
                  <th className="p-3">Check Out</th>
                  <th className="p-3">Remark</th>
                  <th className="p-3">Working Hours</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>

              <tbody>
                {records.map((record) => (
                  <tr
                    key={record.attendance_id}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="p-3">
                      {record.attendance_date}
                    </td>

                    <td className="p-3">
                      {record.check_in || "--"}
                    </td>

                    <td className="p-3">
                      {record.check_out || "--"}
                    </td>

                    <td className="p-3">
                      {record.remark || "--"}
                    </td>

                    <td className="p-3">
                      {record.working_hours ?? "0.00"} hrs
                    </td>

                    <td className="p-3">
                      <span className="px-3 py-1 rounded-full text-xs bg-gray-100">
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default EmpAttendance;

