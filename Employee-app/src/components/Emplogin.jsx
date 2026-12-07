import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const Emplogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(
        "http://localhost:5000/employee/employeelogin",
        { emp_email: email, emp_password: password },
        { withCredentials: true }
      );

      if (res.data.loginStatus) {
        // Store emp_id in localStorage
        localStorage.setItem("empId", res.data.emp_id);
        navigate("/employeedashboard");
      } else {
        setError(res.data.Error || "Login failed");
      }
    } catch (err) {
      setError("Server error, try again");
      console.log(err);
    }
  };

  return (
    <div className="flex justify-center items-center h-screen">
      <form onSubmit={handleLogin} className="bg-white p-6 rounded shadow-md w-80">
        <h2 className="text-xl font-bold mb-4">Employee Login</h2>
        {error && <p className="text-red-500 mb-2">{error}</p>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border p-2 w-full mb-3 rounded"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border p-2 w-full mb-3 rounded"
        />
        <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded w-full">
          Login
        </button>
      </form>
    </div>
  );
};

export default Emplogin;
