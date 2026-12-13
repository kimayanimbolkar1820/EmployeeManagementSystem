
import express from "express";
import bcrypt from "bcrypt";
import multer from "multer";
import fs from "fs";
import path from "path";
import jwt from "jsonwebtoken";
import pool from "../utils/db.js";

const router = express.Router();

// -------------------- ADMIN LOGIN --------------------

router.post("/adminlogin", async (req, res) => {
    try {
        const { email, password } = req.body;

        const result = await pool.query(
            "SELECT * FROM admins WHERE admin_email = $1",
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                loginStatus: false,
                Error: "Wrong credentials"
            });
        }

        const admin = result.rows[0];

        const match = await bcrypt.compare(
            password,
            admin.admin_password
        );

        if (!match) {
            return res.status(401).json({
                loginStatus: false,
                Error: "Wrong credentials"
            });
        }

        const token = jwt.sign(
    {
        role: "admin",
        admin_id: admin.admin_id,
        email: admin.admin_email
    },
    process.env.JWT_ADMIN_SECRET,
    { expiresIn: "7d" }
);

        res.cookie("token", token, {
            httpOnly: true,
            secure: false,
            sameSite: "lax"
        });

        return res.json({ loginStatus: true });

    } catch (error) {
        console.error("ADMIN LOGIN ERROR:", error);
        return res.status(500).json({
            loginStatus: false,
            Error: "Internal server error"
        });
    }
});

router.post("/admin/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        await pool.query(
            `INSERT INTO admins (admin_name, admin_email, admin_password)
             VALUES ($1, $2, $3)`,
            [name, email, hashedPassword]
        );

        res.json({ Status: true, Message: "Admin registered successfully" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ Status: false, Error: error.message });
    }
});
// -------------------- MULTER SETUP --------------------

const uploadPath = path.resolve("uploads");

if (!fs.existsSync(uploadPath)) {
    fs.mkdirSync(uploadPath, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + "-" + file.originalname);
    }
});

const upload = multer({ storage });


// -------------------- DEPARTMENTS --------------------

// Add department
router.post("/category/add_category", async (req, res) => {
    try {
        const { category } = req.body;

        const result = await pool.query(
            `INSERT INTO departments (department_name)
             VALUES ($1)
             RETURNING department_id AS id,
                       department_name AS name`,
            [category]
        );

        return res.json({
            Status: true,
            message: "Category added successfully",
            Result: result.rows[0]
        });

    } catch (error) {
        console.error("ADD DEPARTMENT ERROR:", error);
        return res.status(500).json({
            Status: false,
            Error: "Could not add department"
        });
    }
});


// Get all departments
router.get("/category", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT department_id AS id,
                    department_name AS name
             FROM departments
             ORDER BY department_id`
        );

        return res.json({
            Status: true,
            Result: result.rows
        });

    } catch (error) {
        console.error("GET DEPARTMENTS ERROR:", error);
        return res.status(500).json({
            Status: false,
            Error: "Could not fetch departments"
        });
    }
});


// -------------------- EMPLOYEES --------------------

// Get all employees
router.get("/employee", async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                e.employee_id AS emp_id,
                e.employee_name AS emp_name,
                e.employee_email AS emp_email,
                e.department_id AS category_id,
                e.employee_address AS emp_address,
                e.employee_image AS emp_image,
                d.department_name AS category_name
             FROM employees e
             LEFT JOIN departments d
             ON e.department_id = d.department_id
             ORDER BY e.employee_id`
        );

        return res.json({
            Status: true,
            Result: result.rows
        });

    } catch (error) {
        console.error("GET EMPLOYEES ERROR:", error);
        return res.status(500).json({
            Status: false,
            Error: "Could not fetch employees"
        });
    }
});


// Add employee
router.post(
    "/employee/add_employee",
    upload.single("emp_image"),
    async (req, res) => {
        try {
            const {
                emp_name,
                emp_email,
                emp_password,
                emp_address,
                category_id
            } = req.body;

            const emp_image = req.file ? req.file.filename : null;

            if (!emp_name || !emp_email || !emp_password) {
                return res.status(400).json({
                    Status: false,
                    Error: "Name, email and password are required"
                });
            }

            const hashedPassword = await bcrypt.hash(emp_password, 10);

            const result = await pool.query(
                `INSERT INTO employees
                (employee_name, employee_email, employee_password,
                 employee_address, employee_image, department_id)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 RETURNING employee_id AS emp_id`,
                [
                    emp_name,
                    emp_email,
                    hashedPassword,
                    emp_address || null,
                    emp_image,
                    category_id ? Number(category_id) : null
                ]
            );

            return res.status(201).json({
                Status: true,
                message: "Employee added successfully",
                emp_id: result.rows[0].emp_id
            });

        } catch (error) {
            console.error("ADD EMPLOYEE ERROR:", error);

            return res.status(500).json({
                Status: false,
                Error: "Could not add employee"
            });
        }
    }
);


// -------------------- EMPLOYEE ACTIVITY --------------------

// Save employee login time
router.post("/employee/login", async (req, res) => {
    try {
        const { emp_id } = req.body;

        const result = await pool.query(
            `INSERT INTO employee_activity (employee_id, login_time)
             VALUES ($1, CURRENT_TIMESTAMP)
             RETURNING activity_id`,
            [emp_id]
        );

        return res.json({
            Status: true,
            Message: "Login time saved",
            activity_id: result.rows[0].activity_id
        });

    } catch (error) {
        console.error("ACTIVITY LOGIN ERROR:", error);
        return res.status(500).json({
            Status: false,
            Error: "Could not save login time"
        });
    }
});


// Save employee logout time
router.post("/employee/logout", async (req, res) => {
    try {
        const { emp_id } = req.body;

        const result = await pool.query(
            `WITH latest_activity AS (
                SELECT activity_id
                FROM employee_activity
                WHERE employee_id = $1
                  AND logout_time IS NULL
                ORDER BY login_time DESC, activity_id DESC
                LIMIT 1
             )
             UPDATE employee_activity
             SET logout_time = CURRENT_TIMESTAMP
             WHERE activity_id IN (
                SELECT activity_id FROM latest_activity
             )
             RETURNING activity_id`,
            [emp_id]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                Status: false,
                Error: "No active login record found"
            });
        }

        return res.json({
            Status: true,
            Message: "Logout time saved"
        });

    } catch (error) {
        console.error("ACTIVITY LOGOUT ERROR:", error);
        return res.status(500).json({
            Status: false,
            Error: "Could not save logout time"
        });
    }
});


export { router as adminRouter };
