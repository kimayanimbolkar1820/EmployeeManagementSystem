import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const Employee = () => {
  const [employee, setEmployee] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(""); 

 
  const refreshEmployees = () => {
    axios
      .get("http://localhost:5000/auth/employee")
      .then((res) => {
        if (res.data.Status) {
          setEmployee(res.data.Result);
        } else {
          setMessage(res.data.Error);
        }
        setLoading(false);
      })
      .catch((err) => {
        console.log(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    refreshEmployees();
  }, []);

  
  const handleLogin = (emp_id) => {
    axios
      .post("http://localhost:5000/auth/employee/login", { emp_id })
      .then(() => {
        setMessage(`✅ Employee ${emp_id} logged in successfully`);
        refreshEmployees();
      })
      .catch((err) => {
        console.log(err);
        setMessage("❌ Login failed");
      });
  };

  
  const handleLogout = (emp_id) => {
    axios
      .post("http://localhost:5000/auth/employee/logout", { emp_id })
      .then(() => {
        setMessage(`✅ Employee ${emp_id} logged out successfully`);
        refreshEmployees();
      })
      .catch((err) => {
        console.log(err);
        setMessage("❌ Logout failed");
      });
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div className="px-5 mt-20">
      {/* Header */}
      <div className="flex justify-center items-center mb-4">
        <h3 className="text-xl font-bold">Employee List</h3>
      </div>

      {/* ✅ Show login/logout message */}
      {message && (
        <div className="mb-4 p-2 bg-blue-100 text-blue-800 rounded">
          {message}
        </div>
      )}

      {/* Employee Table */}
      <div className="bg-gray-100 rounded-lg shadow-md p-4 w-full col-span-full">
        <table className="table-auto w-full border-collapse border border-gray-300">
          <thead className="bg-gray-200">
            <tr>
              <th className="border px-4 py-2 text-left">Name</th>
              <th className="border px-4 py-2 text-left">Email</th>
              <th className="border px-4 py-2 text-left">Address</th>
              <th className="border px-4 py-2 text-left">Department</th>
              <th className="border px-4 py-2 text-left">Image</th>
              <th className="border px-4 py-2 text-left">Actions</th>
            </tr>
          </thead>

          <tbody>
            {employee?.length > 0 ? (
              employee.map((emp) => (
                <tr key={emp.emp_id} className="border-b last:border-b-0">
                  <td className="border px-4 py-2">{emp.emp_name}</td>
                  <td className="border px-4 py-2">{emp.emp_email}</td>
                  <td className="border px-4 py-2">{emp.emp_address}</td>
                  <td className="border px-4 py-2">{emp.category_name}</td>
                  <td className="border px-4 py-2">
                    {emp.emp_image && (
                      <img
                        src={`http://localhost:5000/uploads/${emp.emp_image}`}
                        alt={emp.emp_name}
                        className="w-12 h-12 object-cover rounded-full"
                      />
                    )}
                  </td>
                  <td className="flex gap-2 border px-4 py-2">
                    <button className="bg-red-600 text-white py-1 px-2 rounded hover:bg-red-700">
                      Delete
                    </button>
                    <button className="bg-green-500 text-white py-1 px-2 rounded hover:bg-green-600">
                      Edit
                    </button>
                    <button
                      onClick={() => handleLogin(emp.emp_id)}
                      className="bg-green-500 text-white px-2 py-1 rounded  hover:bg-green-600"
                    >
                      Login
                    </button>
                    <button
                      onClick={() => handleLogout(emp.emp_id)}
                      className="bg-red-600 text-white px-2 py-1 rounded  hover:bg-red-700"
                    >
                      Logout
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="py-4 text-center text-gray-500">
                  No employees found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Button */}
      <div className="flex justify-end mb-4 mt-4">
        <Link
          to="/dashboard/employee/add_employee"
          className="px-4 py-2 rounded-2xl bg-green-700 text-white font-semibold hover:bg-green-600 transition"
        >
          Add Employee
        </Link>
      </div>
    </div>
  );
};

export default Employee;
