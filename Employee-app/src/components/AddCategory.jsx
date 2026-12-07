import { useState } from "react";
import bgImage from "../assets/CategoryImg.jpg";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const AddCategory = () => {
  const [category, setCategory] = useState("");
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    axios
      .post("http://localhost:5000/auth/category/add_category", { category })
      .then((res) => {
        if (res.data.Status) {
          alert("Category added successfully!");
          setCategory("");
          navigate("/dashboard/category");
        } else {
          alert(res.data.Error || "Failed to add category");
        }
      })
      .catch((err) => console.log("Axios Error:", err));
  };

  return (
    <div
      className="flex justify-center items-center min-h-screen bg-cover bg-center pt-20"
      style={{ backgroundImage: `url(${bgImage})` }}
    >
      <div className="bg-white/90 p-8 rounded-2xl shadow-lg w-96 mb-45">
        <h2 className="text-2xl font-semibold text-center mb-6">Add Category</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Select Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">-- Choose Category --</option>
              <option value="IT">IT</option>
              <option value="HR">HR</option>
              <option value="Finance">Finance</option>
              <option value="Marketing">Marketing</option>
              <option value="Sales">Sales</option>
              <option value="Development">Development</option>
              <option value="Design">Design</option>
            </select>
          </div>

          <button className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition">
            Add Category
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddCategory;
