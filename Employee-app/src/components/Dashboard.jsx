import React from 'react';
import { Link, Outlet } from 'react-router-dom';

import { LuLayoutDashboard, LuClipboardCheck } from 'react-icons/lu';
import {
  ImUsers,
  ImParagraphJustify,
  ImBaffled
} from 'react-icons/im';

import { IoLogOut } from 'react-icons/io5';

const Dashboard = () => {
  return (
    <div className="flex min-h-screen">

      {/* Sidebar */}
      <div className="w-56 shrink-0 min-h-screen bg-indigo-600 text-white p-5">

        <div className="text-2xl font-bold mb-8 mt-10">
          <Link to="/dashboard">CWC</Link>
        </div>

        <ul className="space-y-4">

          <li>
            <Link
              to="/dashboard"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-indigo-500 transition"
            >
              <LuLayoutDashboard size={20} />
              Dashboard
            </Link>
          </li>

          <li>
            <Link
              to="/dashboard/employee"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-indigo-500 transition"
            >
              <ImUsers size={20} />
              Manage Employees
            </Link>
          </li>

          <li>
            <Link
              to="/dashboard/category"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-indigo-500 transition"
            >
              <ImParagraphJustify size={20} />
              Category
            </Link>
          </li>

          {/* NEW: LEAVE APPROVAL */}
          <li>
            <Link
              to="/dashboard/leaveApproval"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-indigo-500 transition"
            >
              <LuClipboardCheck size={20} />
              Leave Approval
            </Link>
          </li>

          <li>
            <Link
              to="/dashboard/profile"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-indigo-500 transition"
            >
              <ImBaffled size={20} />
              Profile
            </Link>
          </li>

          <li>
            <Link
              to="/dashboard/logout"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-indigo-500 transition"
            >
              <IoLogOut size={20} />
              Logout
            </Link>
          </li>

        </ul>
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 min-h-screen bg-gray-100">

        {/* Navbar */}
        <div className="sticky top-0 h-16 bg-white/80 backdrop-blur-md shadow-sm flex items-center justify-center z-10">
          <h1 className="text-xl font-bold text-black">
            Welcome to Dashboard - EMP SYS
          </h1>
        </div>

        {/* Nested components render here */}
        <div className="p-5 md:p-8">
          <Outlet />
        </div>

      </div>
    </div>
  );
};

export default Dashboard;