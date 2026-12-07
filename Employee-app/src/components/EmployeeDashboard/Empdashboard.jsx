import React from "react";
import { Link, Outlet } from "react-router-dom";
import { LuLayoutDashboard } from "react-icons/lu";
import { ImParagraphJustify, ImBaffled, ImUsers } from "react-icons/im";
import { IoLogOut } from "react-icons/io5";

const Empdashboard = () => {
  const empId = localStorage.getItem("empId");

  return (
    <div className="flex">
      {/* Sidebar */}
      <div className="w-56 min-h-screen bg-indigo-600 text-white p-5">
        <div className="text-2xl font-bold mb-8 mt-10">
          <Link to="/employeedashboard">CWC</Link>
        </div>

        <ul className="space-y-6">
          <li>
            <Link
              to=""
              className="flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-400 hover:text-black transition"
            >
              <LuLayoutDashboard />
              Dashboard
            </Link>
          </li>

          {empId && (
            <li>
              <Link
                to={`profile/${empId}`}
                className="flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-400 hover:text-black transition"
              >
                <ImBaffled />
                Profile
              </Link>
            </li>
          )}

          <li>
            <Link
              to="attendance"
              className="flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-400 hover:text-black transition"
            >
              <ImParagraphJustify />
              Attendance
            </Link>
          </li>

          <li>
            <Link
              to="tasks"
              className="flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-400 hover:text-black transition"
            >
              <ImBaffled />
              Tasks
            </Link>
          </li>

          <li>
            <Link
              to="leaves"
              className="flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-400 hover:text-black transition"
            >
              <ImUsers />
              Leaves
            </Link>
          </li>

          <li>
            <Link
              to="/employeelogin"
              className="flex items-center gap-3 px-4 py-2 rounded hover:bg-gray-400 hover:text-black transition"
              onClick={() => localStorage.removeItem("empId")}
            >
              <IoLogOut />
              Logout
            </Link>
          </li>
        </ul>
      </div>

      {/* Main content */}
      <div className="flex-1 min-h-screen bg-gray-100">
        <div className="fixed top-0 left-56 right-0 h-16 bg-white/60 backdrop-blur-md shadow-md flex items-center justify-center z-10">
          <h1 className="text-xl font-bold text-black">Welcome to Employee Dashboard</h1>
        </div>

        <div className="p-5 mt-16">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default Empdashboard;
