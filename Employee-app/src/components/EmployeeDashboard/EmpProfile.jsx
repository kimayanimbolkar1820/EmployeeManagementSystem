import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const EmpProfile = () => {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) {
      setError("Employee ID not found.");
      return;
    }

    axios
      .get(`http://localhost:5000/employee/profile/${id}`, { withCredentials: true })
      .then((res) => setEmployee(res.data))
      .catch(() => setError("Failed to fetch profile."));
  }, [id]);

  if (error) return <p className="text-red-500">{error}</p>;
  if (!employee) return <p>Loading...</p>;
  

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Employee Profile</h1>

  <div>
    <h2>{employee.emp_name}</h2>
    <p>{employee.category}</p>

    {/* Safe render check */}
    {employee.emp_image ? (
      <img
        src={employee.emp_image}
        alt="Employee"
        className="w-47 h-45 rounded-full border-2"
      />
    ) : (
      <p>No image</p>
    )}
  </div>


      <p><strong>ID:</strong> {employee.emp_id}</p>
      <p><strong>Name:</strong> {employee.emp_name}</p>
      <p><strong>Email:</strong> {employee.emp_email}</p>
      <p><strong>Department:</strong> {employee.department}</p>
    </div>
  );
};

export default EmpProfile;
