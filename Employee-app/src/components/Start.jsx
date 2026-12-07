import React from "react";
import { useNavigate } from "react-router-dom";
import bgImage from "../assets/Employee-Management-System.png";

const LoginSelection = () => {
  const navigate = useNavigate();

  return (
    <div
      className="flex items-center justify-center min-h-screen bg-gray-100 bg-cover bg-center"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="bg-white/70 shadow-2xl rounded-2xl p-10 w-96 text-center">
        <h1 className="text-2xl font-bold mb-6 text-gray-800">Login As</h1>

        <div className="flex flex-col gap-4">
          {/* Admin Button */}
          <button
            onClick={() => navigate("/adminlogin")}
            className="bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition"
          >
            Admin
          </button>


          {/* Employee Button */}
          <button
            onClick={() => navigate("/employeelogin")}
            className="bg-green-600 text-white py-3 rounded-xl hover:bg-green-700 transition"
          >
            Employee
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginSelection;
