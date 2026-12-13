
import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../utils/db.js";

const router = express.Router();

// EMPLOYEE LOGIN
router.post("/employeelogin", async (req, res) => {
    try {
        const { emp_email, emp_password } = req.body;

        // Find employee using email
        const result = await pool.query(
            `SELECT * FROM employees WHERE employee_email = $1`,
            [emp_email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                loginStatus: false,
                Error: "Wrong credentials"
            });
        }

        const employee = result.rows[0];

        // Compare entered password with stored bcrypt hash
        const match = await bcrypt.compare(
            emp_password,
            employee.employee_password
        );

        if (!match) {
            return res.status(401).json({
                loginStatus: false,
                Error: "Wrong credentials"
            });
        }

        // Generate JWT
        const token = jwt.sign(
            {
                role: "employee",
                employee_id: employee.employee_id,
                email: employee.employee_email
            },
            process.env.JWT_EMPLOYEE_SECRET
            ,
            { expiresIn: "7d" }
        );

        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax"
        });

        res.json({
            loginStatus: true,
            emp_id: employee.employee_id
        });

    } catch (error) {
        console.error("EMPLOYEE LOGIN ERROR:", error);

        res.status(500).json({
            loginStatus: false,
            Error: "Internal server error"
        });
    }
});


// GET EMPLOYEE PROFILE
router.get("/profile/:id", async (req, res) => {
    try {
        const empId = Number(req.params.id);

        if (!Number.isInteger(empId) || empId <= 0) {
            return res.status(400).json({
                Error: "Invalid employee ID"
            });
        }

        const result = await pool.query(
            `SELECT
                e.employee_id AS emp_id,
                e.employee_name AS emp_name,
                e.employee_email AS emp_email,
                e.employee_address AS emp_address,
                e.employee_image AS emp_image,
                d.department_name AS department
             FROM employees e
             LEFT JOIN departments d
             ON e.department_id = d.department_id
             WHERE e.employee_id = $1`,
            [empId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                Error: "Employee not found"
            });
        }

        const employee = result.rows[0];

        employee.emp_image = employee.emp_image
            ? `http://localhost:5000/uploads/${employee.emp_image}`
            : null;

        res.json(employee);

    } catch (error) {
        console.error("PROFILE ERROR:", error);

        res.status(500).json({
            Error: "Internal server error"
        });
    }
});


// EMPLOYEE LOGOUT
router.post("/logout", (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: false,
        sameSite: "lax"
    });

    res.json({
        message: "Logged out successfully"
    });
});

export { router as EmployeeRouter };
