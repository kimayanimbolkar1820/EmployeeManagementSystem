import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const Category = () => {
  const [category, setCategory] = useState([]);

  useEffect(() => {
    axios
      .get("http://localhost:5000/auth/category")
      .then((result) => {
        if (result.data.Status) {
          setCategory(result.data.Result);
        } else {
          alert(result.data.Error);
        }
      })
      .catch((err) => console.log(err));
  }, []);

  return (
    <div className="px-5 mt-20">
      {/* Header */}
      <div className="flex justify-center items-center mb-4">
        <h3 className="text-xl font-bold">Category List</h3>
      </div>

      {/* Add Category Button */}
      <div className="flex justify-end mb-4">
        <Link
          to="/dashboard/category/add_category"
          className="px-4 py-2 rounded-2xl bg-green-700 text-white font-semibold hover:bg-green-600 transition"
        >
          Add Category
        </Link>
      </div>

      {/* Category Table */}
      <div className="bg-gray-100 rounded-lg shadow-md p-4 w-full col-span-full ">
        {/* Header */}
        <div className="font-bold  py-2 border-b">Departments</div>

        {/* Category List */}
        {category.length > 0 ? (
          <ul>
            {category.map((c, index) => (
              <li
                key={index}
                className="py-2 border-b last:border-b-0 "
              >
                {c.name}
              </li>
            ))}
          </ul>
        ) : (
          <div className="py-4 text-center text-gray-500">No categories found.</div>
        )}
      </div>
    </div>
  );
};

export default Category;
