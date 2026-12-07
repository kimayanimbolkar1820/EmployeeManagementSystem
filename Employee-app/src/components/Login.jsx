import { useState } from "react";
import bgImage from "../assets/Employee-Management-System.png"
import axios from "axios";
import { useNavigate } from "react-router-dom";

const Login = () => {
    const[values,setValues]= useState({
        email:'',
        password:''
    })
    const navigate = useNavigate()  
    axios.defaults.withCredentials = true;

    const handleSubmit = (event) => {
  event.preventDefault();
  console.log("Sending values", values);

  axios.post("http://localhost:5000/auth/adminlogin", values)
    .then((result) => {
      console.log("Response:", result);

      // Only navigate if login is successful
      if (result.data.loginStatus) {
        navigate("/dashboard");
      } else {
        alert(result.data.Error || "Login failed");
      }
    })
    .catch((err) => {
      console.log("Axios error:", err);
      alert("Network error. Check backend server.");
    });
};



  return (
    <div
      className="flex justify-center items-center min-h-screen bg-cover bg-center"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      {/* Center Box */}
      <div className="bg-white opacity-90 p-8 rounded-2xl shadow-lg w-96">
        <h2 className="text-2xl font-semibold text-center mb-6">Login</h2>
        
        <form onSubmit={handleSubmit}className="space-y-4">
          {/* Email Field */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              autoComplete="on"
              placeholder="Enter your email"
              className="mt-1 w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              onChange={(e)=> setValues({...values, email :e.target.value})}
            />
          </div>

          {/* Password Field */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="Enter your password"
              className="mt-1 w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              onChange={(e)=> setValues({...values, password :e.target.value})}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Login
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
