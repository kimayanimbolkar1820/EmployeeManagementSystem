import express from "express";
import jwt from "jsonwebtoken";
import pool from "../utils/db.js"

const AttendanceRouter = express.Router();


// =====================================
// EMPLOYEE AUTHENTICATION MIDDLEWARE
// =====================================

const employeeAuth =(req,res,next) => {
    try{
        const token = req.cookies?.token;
         if (!token) {
            return res.status(401).json({
                message: "Authentication required. Please login."
            });
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_EMPLOYEE_SECRET
        );
        if (decoded.role !== "employee") {
            return res.status(403).json({
                message: "Access denied. Employee access only."
            });
        }

        req.employee_id = decoded.employee_id;

        next();
        } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired authentication token."
        });
    }
};

// =====================================
// EMPLOYEE CHECK-IN
// =====================================

AttendanceRouter.post("/check-in", employeeAuth, async (req, res) => {

    try {

        const result = await pool.query(
            `
           
WITH clock_data AS (
    SELECT timezone(
        'Asia/Kolkata',
        clock_timestamp()
    ) AS now_local
)

INSERT INTO attendance (
    employee_id,
    attendance_date,
    check_in,
    status,
    remark
)

SELECT
    $1,
    now_local::date,
    now_local,
    'Present',

    CASE
        WHEN now_local::time < TIME '09:30'
            THEN 'Early'

        WHEN now_local::time = TIME '09:30'
            THEN 'On Time'

        ELSE 'Late'
    END

FROM clock_data

ON CONFLICT (employee_id, attendance_date)
DO NOTHING

RETURNING *;

            `,
            [req.employee_id]
        );


        if (result.rows.length === 0) {
            return res.status(409).json({
                message: "Attendance already exists for today."
            });
        }


        return res.status(201).json({
            message: "Shift started successfully.",
            attendance: result.rows[0]
        });


    } catch (error) {

        console.error("CHECK-IN ERROR:", error);

        return res.status(500).json({
            message: "Unable to record attendance."
        });

    }

});


// =====================================
// EMPLOYEE CHECK-OUT
// =====================================

AttendanceRouter.post("/check-out", employeeAuth, async (req, res) => {

    try {

        const result = await pool.query(
            `
            
WITH clock_data AS (
    SELECT timezone(
        'Asia/Kolkata',
        clock_timestamp()
    ) AS now_local
),

open_attendance AS (
    SELECT attendance_id
    FROM attendance
    WHERE employee_id = $1
    AND check_in IS NOT NULL
    AND check_out IS NULL
    ORDER BY attendance_date DESC
    LIMIT 1
    FOR UPDATE
)

UPDATE attendance AS a

SET
    check_out = t.now_local,

    working_hours = ROUND(
        (
            EXTRACT(
                EPOCH FROM (t.now_local - a.check_in)
            ) / 3600
        )::numeric,
        2
    )

FROM clock_data AS t,
     open_attendance AS o

WHERE a.attendance_id = o.attendance_id

RETURNING a.*;

            `,
            [req.employee_id]
        );


        if (result.rows.length === 0) {
            return res.status(400).json({
                message: "No active shift found. Please check in first."
            });
        }


        return res.status(200).json({
            message: "Shift completed successfully.",
            attendance: result.rows[0]
        });


    } catch (error) {

        console.error("CHECK-OUT ERROR:", error);

        return res.status(500).json({
            message: "Unable to record checkout."
        });

    }

});

// GET EMPLOYEE ATTENDANCE HISTORY
AttendanceRouter.get("/my-attendance", employeeAuth, async (req, res) => {
    try {
        const { month } = req.query; // Format: YYYY-MM

        const result = await pool.query(
            `
            SELECT
                attendance_id,
                TO_CHAR(attendance_date, 'YYYY-MM-DD') AS attendance_date,
                TO_CHAR(check_in, 'HH12:MI AM') AS check_in,
                TO_CHAR(check_out, 'HH12:MI AM') AS check_out,
                status,
                remark,
                working_hours
            FROM attendance
            WHERE employee_id = $1
            AND (
                $2::text IS NULL
                OR TO_CHAR(attendance_date, 'YYYY-MM') = $2
            )
            ORDER BY attendance_date DESC;
            `,
            [req.employee_id, month || null]
        );

        res.json(result.rows);

    } catch (error) {
        console.error("ATTENDANCE HISTORY ERROR:", error);
        res.status(500).json({
            message: "Unable to fetch attendance history."
        });
    }
});


export default AttendanceRouter;
