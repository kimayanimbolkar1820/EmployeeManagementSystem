import React, { useState, useEffect } from "react";
import axios from "axios";
import backgroundImage from "../assets/addemp.png";
import { useNavigate } from "react-router-dom";

const AddEmp = () => {
  const [employee, setEmployee] = useState({
    emp_name: "",
    emp_email: "",
    category_id: "",
    emp_password: "",
    emp_address: "",
    emp_image: null,
  });

  const [categories, setCategories] = useState([]);
  const navigate = useNavigate()
  // Fetch categories on mount
  useEffect(() => {
    axios
      .get("http://localhost:5000/auth/category")
      .then((res) => {
        if (res.data.Status) setCategories(res.data.Result);
        else alert(res.data.Error);
      })
      .catch((err) => console.log(err));
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();

    const formData = new FormData();
    formData.append("emp_name", employee.emp_name);
    formData.append("emp_email", employee.emp_email);
    formData.append("emp_password", employee.emp_password);
    formData.append("emp_address", employee.emp_address);
    formData.append("category_id", employee.category_id);
    formData.append("emp_image", employee.emp_image);

    axios
      .post("http://localhost:5000/auth/employee/add_employee", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((res) => {
        if (res.data.Status){
          alert("Employee Added Succesfully")
          navigate('/dashboard/employee')
        } else {
          alert(result.data.Error)
        }
      })
      .catch((err) => console.log(err));
  };

  return (
    <div
      className="flex justify-center items-center min-h-screen bg-cover bg-center"
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      <div className="bg-white opacity-95 p-6 rounded-2xl shadow-lg w-[500px]">
        <h2 className="text-2xl font-semibold text-center mb-6">Add Employee</h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* Name */}
          <input
            type="text"
            placeholder="Employee Name"
            className="w-full border p-2 rounded"
            onChange={(e) =>
              setEmployee({ ...employee, emp_name: e.target.value })
            }
          />

          {/* Email */}
          <input
            type="email"
            placeholder="Employee Email"
            className="w-full border p-2 rounded"
            onChange={(e) =>
              setEmployee({ ...employee, emp_email: e.target.value })
            }
          />

          {/* Department */}
          <select
            className="w-full border p-2 rounded"
            onChange={(e) =>
              setEmployee({ ...employee, category_id: e.target.value })
            }
          >
            <option value="">Select Department</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {/* Password */}
          <input
            type="password"
            placeholder="Password"
            className="w-full border p-2 rounded"
            onChange={(e) =>
              setEmployee({ ...employee, emp_password: e.target.value })
            }
          />

          {/* Address */}
          <textarea
            placeholder="Address"
            rows={3}
            className="w-full border p-2 rounded"
            onChange={(e) =>
              setEmployee({ ...employee, emp_address: e.target.value })
            }
          />

          {/* Image */}
          <input
            type="file"
            accept="image/*"
            className="w-full"
            onChange={(e) =>
              setEmployee({ ...employee, emp_image: e.target.files[0] })
            }
          />

          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
          >
            Add Employee
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddEmp;
