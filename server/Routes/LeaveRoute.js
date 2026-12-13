import express from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";
import pool from "../utils/db.js";

const router = express.Router();

// ---------- AUTHENTICATION ----------

function authenticate(req, res, next) {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_EMPLOYEE_SECRET
        );

        req.user = decoded;
        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid or expired session."
        });
    }
}

function requireEmployee(req, res, next) {
    if (req.user?.role !== "employee" || !req.user?.employee_id) {
        return res.status(403).json({
            message: "Employee access only."
        });
    }

    next();
}

// Admin tokens are signed with JWT_ADMIN_SECRET, not JWT_EMPLOYEE_SECRET.
function authenticateAdmin(req, res, next) {
    const token = req.cookies?.token;

    if (!token) {
        return res.status(401).json({
            message: "Please log in as admin first."
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_ADMIN_SECRET
        );

        if (decoded?.role !== "admin" || !decoded?.admin_id) {
            return res.status(403).json({
                message: "Admin access only."
            });
        }

        req.user = decoded;
        next();
    } catch (error) {
        console.error("ADMIN TOKEN VERIFICATION:", error.message);

        return res.status(401).json({
            message: "Invalid or expired admin session."
        });
    }
}

// ---------- DOCUMENT UPLOAD ----------

const documentDirectory = path.join(
    process.cwd(),
    "uploads",
    "leave-documents"
);

fs.mkdirSync(documentDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, documentDirectory);
    },

    filename: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();

        cb(
            null,
            `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`
        );
    }
});

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowed = [
            "application/pdf",
            "image/jpeg",
            "image/png"
        ];

        if (!allowed.includes(file.mimetype)) {
            return cb(
                new Error("Only PDF, JPG and PNG documents are allowed.")
            );
        }

        cb(null, true);
    }
});

// ---------- HELPER FUNCTIONS ----------

function countWorkingDays(start, end) {
    const current = new Date(`${start}T00:00:00Z`);
    const last = new Date(`${end}T00:00:00Z`);

    let count = 0;

    while (current <= last) {
        const day = current.getUTCDay();

        if (day !== 0 && day !== 6) {
            count++;
        }

        current.setUTCDate(current.getUTCDate() + 1);
    }

    return count;
}

function monthStart(dateValue) {
    const date = new Date(`${dateValue}T00:00:00Z`);

    return new Date(
        Date.UTC(
            date.getUTCFullYear(),
            date.getUTCMonth(),
            1
        )
    ).toISOString().slice(0, 10);
}

// ---------- EMPLOYEE: GET LEAVE BALANCES ----------

router.get(
    "/employee/balances",
    authenticate,
    requireEmployee,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    lt.leave_type_name AS leave_name,
                    b.entitled_days,
                    b.used_days,
                    b.available_days,
                    b.leave_year
                 FROM employee_leave_balances b
                 JOIN leave_types lt
                    ON lt.leave_type_id = b.leave_type_id
                 WHERE b.employee_id = $1
                   AND b.leave_year = EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER
                 ORDER BY lt.leave_type_id`,
                [req.user.employee_id]
            );

            res.json(result.rows);

        } catch (error) {
            console.error("GET LEAVE BALANCES:", error);

            res.status(500).json({
                message: "Could not load leave balances."
            });
        }
    }
);

// ---------- EMPLOYEE: APPLY FOR LEAVE ----------

router.post(
    "/employee/apply",
    authenticate,
    requireEmployee,
    upload.single("document"),
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            client = await pool.connect();

            const {
                leave_type,
                start_date,
                end_date,
                reason
            } = req.body;

            const employeeId = req.user.employee_id;

            if (
                !leave_type ||
                !start_date ||
                !end_date ||
                !reason?.trim()
            ) {
                return res.status(400).json({
                    message: "Leave type, dates and reason are required."
                });
            }

            if (end_date < start_date) {
                return res.status(400).json({
                    message: "End date cannot be before start date."
                });
            }

            const totalDays = countWorkingDays(
                start_date,
                end_date
            );

            if (totalDays <= 0) {
                return res.status(400).json({
                    message: "The selected dates contain no working days."
                });
            }

            // Get leave type using the actual database column.

            const typeResult = await client.query(
                `SELECT
                    leave_type_id,
                    leave_type_name AS leave_name
                 FROM leave_types
                 WHERE LOWER(leave_type_name) = LOWER($1)`,
                [leave_type]
            );

            if (typeResult.rows.length === 0) {
                return res.status(400).json({
                    message: "Invalid leave type."
                });
            }

            const type = typeResult.rows[0];

            // Prevent overlapping pending or approved applications.

            const overlap = await client.query(
                `SELECT leave_request_id
                 FROM leave_requests
                 WHERE employee_id = $1
                   AND status IN ('Pending', 'Approved')
                   AND start_date <= $3
                   AND end_date >= $2`,
                [employeeId, start_date, end_date]
            );

            if (overlap.rows.length > 0) {
                return res.status(409).json({
                    message:
                        "You already have a pending or approved request for these dates."
                });
            }

            await client.query("BEGIN");
            transactionStarted = true;

            const documentPath = req.file
                ? path.relative(
                    process.cwd(),
                    req.file.path
                ).replaceAll("\\", "/")
                : null;

            // Insert leave request.

            const inserted = await client.query(
                `INSERT INTO leave_requests
                    (
                        employee_id,
                        leave_type_id,
                        start_date,
                        end_date,
                        total_days,
                        reason,
                        document_path
                    )
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING leave_request_id`,
                [
                    employeeId,
                    type.leave_type_id,
                    start_date,
                    end_date,
                    totalDays,
                    reason.trim(),
                    documentPath
                ]
            );

            const requestId = inserted.rows[0].leave_request_id;

            // Insert audit log.

            await client.query(
                `INSERT INTO leave_audit_logs
                    (
                        employee_id,
                        leave_request_id,
                        action,
                        performed_by,
                        details
                    )
                 VALUES ($1, $2, 'Applied', $3, $4)`,
                [
                    employeeId,
                    requestId,
                    String(employeeId),
                    `Applied for ${type.leave_name} leave`
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            res.status(201).json({
                message: "Leave application submitted successfully.",
                leave_request_id: requestId,
                total_days: totalDays
            });

        } catch (error) {
            if (client && transactionStarted) {
                await client.query("ROLLBACK").catch(rollbackError => {
                    console.error("ROLLBACK ERROR:", rollbackError);
                });
            }

            console.error("========== APPLY LEAVE ERROR ==========");
            console.error("Message:", error.message);
            console.error("Code:", error.code);
            console.error("Detail:", error.detail);
            console.error("Table:", error.table);
            console.error("Column:", error.column);
            console.error("Constraint:", error.constraint);
            console.error("========================================");

            if (req.file) {
                fs.unlink(req.file.path, () => {});
            }

            res.status(500).json({
                message: "Could not submit leave application.",
                error: error.message,
                code: error.code
            });

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

// ---------- EMPLOYEE: LEAVE HISTORY ----------

router.get(
    "/employee/history",
    authenticate,
    requireEmployee,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.leave_request_id,
                    lt.leave_type_name AS leave_name,
                    r.start_date,
                    r.end_date,
                    r.total_days,
                    r.reason,
                    r.status,
                    r.admin_comment,
                    r.created_at
                 FROM leave_requests r
                 JOIN leave_types lt
                    ON lt.leave_type_id = r.leave_type_id
                 WHERE r.employee_id = $1
                 ORDER BY r.created_at DESC`,
                [req.user.employee_id]
            );

            res.json(result.rows);

        } catch (error) {
            console.error("LEAVE HISTORY:", error);

            res.status(500).json({
                message: "Could not load leave history."
            });
        }
    }
);

// ---------- EMPLOYEE: NOTIFICATIONS ----------

router.get(
    "/employee/notifications",
    authenticate,
    requireEmployee,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    notification_id,
                    message,
                    is_read,
                    created_at
                 FROM notifications
                 WHERE employee_id = $1
                 ORDER BY created_at DESC`,
                [req.user.employee_id]
            );

            res.json(result.rows);

        } catch (error) {
            console.error("NOTIFICATIONS:", error);

            res.status(500).json({
                message: "Could not load notifications."
            });
        }
    }
);

// ---------- EMPLOYEE: MARK NOTIFICATION AS READ ----------

router.put(
    "/employee/notifications/:id/read",
    authenticate,
    requireEmployee,
    async (req, res) => {
        try {
            const result = await pool.query(
                `UPDATE notifications
                 SET is_read = TRUE
                 WHERE notification_id = $1
                   AND employee_id = $2
                 RETURNING notification_id`,
                [
                    req.params.id,
                    req.user.employee_id
                ]
            );

            if (result.rowCount === 0) {
                return res.status(404).json({
                    message: "Notification not found."
                });
            }

            res.json({
                message: "Notification marked as read."
            });

        } catch (error) {
            console.error("MARK NOTIFICATION READ:", error);

            res.status(500).json({
                message: "Could not update notification."
            });
        }
    }
);

// ---------- ADMIN: VIEW ALL LEAVE REQUESTS ----------

router.get(
    "/admin/requests",
    authenticateAdmin,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    r.leave_request_id,
                    r.employee_id,
                    COALESCE(e.employee_name, 'Unknown employee') AS employee_name,
                    e.employee_email,
                    COALESCE(lt.leave_type_name, 'Unknown leave type') AS leave_name,
                    r.start_date,
                    r.end_date,
                    r.total_days,
                    r.reason,
                    r.document_path,
                    r.status,
                    r.created_at
                 FROM leave_requests r
                 LEFT JOIN employees e
                    ON e.employee_id = r.employee_id
                 LEFT JOIN leave_types lt
                    ON lt.leave_type_id = r.leave_type_id
                 ORDER BY
                    CASE
                        WHEN r.status = 'Pending' THEN 0
                        ELSE 1
                    END,
                    r.created_at DESC`
            );

            res.json(result.rows);

        } catch (error) {
            console.error("ADMIN LEAVE REQUESTS:", error);

            res.status(500).json({
                message: "Could not load leave requests."
            });
        }
    }
);

// ---------- ADMIN: APPROVE OR REJECT ----------

router.put(
    "/admin/requests/:id/decision",
    authenticateAdmin,
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            client = await pool.connect();

            const {
                decision,
                comment = ""
            } = req.body;

            if (!["Approved", "Rejected"].includes(decision)) {
                return res.status(400).json({
                    message: "Decision must be Approved or Rejected."
                });
            }

            await client.query("BEGIN");
            transactionStarted = true;

            const requestResult = await client.query(
                `SELECT
                    r.*,
                    lt.leave_type_name AS leave_name
                 FROM leave_requests r
                 JOIN leave_types lt
                    ON lt.leave_type_id = r.leave_type_id
                 WHERE r.leave_request_id = $1
                 FOR UPDATE OF r`,
                [req.params.id]
            );

            if (requestResult.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(404).json({
                    message: "Leave request not found."
                });
            }

            const request = requestResult.rows[0];

            if (request.status !== "Pending") {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(409).json({
                    message: "This request has already been reviewed."
                });
            }

            // Deduct balance only for approved paid leave.

            if (
                decision === "Approved" &&
                request.leave_name !== "Unpaid"
            ) {
                const balanceResult = await client.query(
                    `SELECT *
                     FROM employee_leave_balances
                     WHERE employee_id = $1
                       AND leave_type_id = $2
                       AND leave_year =
                           EXTRACT(YEAR FROM $3::DATE)::INTEGER
                     FOR UPDATE`,
                    [
                        request.employee_id,
                        request.leave_type_id,
                        request.start_date
                    ]
                );

                if (balanceResult.rows.length === 0) {
                    await client.query("ROLLBACK");
                    transactionStarted = false;

                    return res.status(400).json({
                        message:
                            "No leave balance record exists for this employee and year."
                    });
                }

                const balance = balanceResult.rows[0];

                if (
                    Number(balance.available_days) <
                    Number(request.total_days)
                ) {
                    await client.query("ROLLBACK");
                    transactionStarted = false;

                    return res.status(400).json({
                        message:
                            `Insufficient ${request.leave_name} leave balance. Available: ${balance.available_days} days.`
                    });
                }

                await client.query(
                    `UPDATE employee_leave_balances
                     SET
                        used_days = used_days + $1,
                        updated_at = CURRENT_TIMESTAMP
                     WHERE balance_id = $2`,
                    [
                        request.total_days,
                        balance.balance_id
                    ]
                );
            }

            // Update leave request.

            await client.query(
                `UPDATE leave_requests
                 SET
                    status = $1,
                    reviewed_by = $2,
                    reviewed_at = CURRENT_TIMESTAMP,
                    admin_comment = $3
                 WHERE leave_request_id = $4`,
                [
                    decision,
                    req.user.admin_id,
                    comment,
                    request.leave_request_id
                ]
            );

            // Approved unpaid leave creates salary deduction.

            if (
                decision === "Approved" &&
                request.leave_name === "Unpaid"
            ) {
                const salaryResult = await client.query(
                    `SELECT monthly_salary
                     FROM employees
                     WHERE employee_id = $1`,
                    [request.employee_id]
                );

                if (salaryResult.rows.length === 0) {
                    throw new Error("Employee salary record not found.");
                }

                const monthlySalary = Number(
                    salaryResult.rows[0].monthly_salary
                );

                const dailySalary = monthlySalary / 26;

                const deduction =
                    dailySalary * Number(request.total_days);

                await client.query(
                    `INSERT INTO salary_deductions
                        (
                            employee_id,
                            leave_request_id,
                            deduction_month,
                            absent_days,
                            daily_salary,
                            deduction_amount,
                            deduction_reason
                        )
                     VALUES ($1, $2, $3, $4, $5, $6, $7)
                     ON CONFLICT (leave_request_id)
                     WHERE leave_request_id IS NOT NULL
                     DO NOTHING`,
                    [
                        request.employee_id,
                        request.leave_request_id,
                        monthStart(request.start_date),
                        request.total_days,
                        dailySalary,
                        deduction,
                        "Approved unpaid leave"
                    ]
                );
            }

            const message = decision === "Approved"
                ? `Your ${request.leave_name} leave request (${request.start_date} to ${request.end_date}) has been approved.`
                : `Your leave request (${request.start_date} to ${request.end_date}) has been rejected. ${comment}`;

            // Create notification.

            await client.query(
                `INSERT INTO notifications
                    (
                        employee_id,
                        leave_request_id,
                        message
                    )
                 VALUES ($1, $2, $3)`,
                [
                    request.employee_id,
                    request.leave_request_id,
                    message
                ]
            );

            // Record audit log.

            await client.query(
                `INSERT INTO leave_audit_logs
                    (
                        employee_id,
                        leave_request_id,
                        action,
                        performed_by,
                        details
                    )
                 VALUES ($1, $2, $3, $4, $5)`,
                [
                    request.employee_id,
                    request.leave_request_id,
                    decision,
                    String(req.user.admin_id),
                    comment
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            res.json({
                message:
                    `Leave request ${decision.toLowerCase()} successfully.`
            });

        } catch (error) {
            if (client && transactionStarted) {
                await client.query("ROLLBACK").catch(rollbackError => {
                    console.error("ROLLBACK ERROR:", rollbackError);
                });
            }

            console.error("LEAVE DECISION:", error);

            res.status(500).json({
                message: "Could not process leave decision.",
                error: error.message,
                code: error.code
            });

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

// ---------- ADMIN: CONFIRM A NO-SHOW ----------

router.post(
    "/admin/no-show/confirm",
    authenticateAdmin,
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            client = await pool.connect();

            const {
                employee_id,
                attendance_date
            } = req.body;

            if (!employee_id || !attendance_date) {
                return res.status(400).json({
                    message: "Employee and attendance date are required."
                });
            }

            await client.query("BEGIN");
            transactionStarted = true;

            // Check whether employee has approved leave.

            const approvedLeave = await client.query(
                `SELECT leave_request_id
                 FROM leave_requests
                 WHERE employee_id = $1
                   AND status = 'Approved'
                   AND start_date <= $2
                   AND end_date >= $2`,
                [
                    employee_id,
                    attendance_date
                ]
            );

            if (approvedLeave.rows.length > 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(409).json({
                    message:
                        "This employee has approved leave for that date. No deduction was made."
                });
            }

            const attendanceResult = await client.query(
                `INSERT INTO attendance
                    (
                        employee_id,
                        attendance_date,
                        status,
                        verified_by,
                        verified_at
                    )
                 VALUES ($1, $2, 'No Show', $3, CURRENT_TIMESTAMP)
                 ON CONFLICT (employee_id, attendance_date)
                 DO UPDATE SET
                    status = 'No Show',
                    verified_by = EXCLUDED.verified_by,
                    verified_at = CURRENT_TIMESTAMP
                 RETURNING attendance_id`,
                [
                    employee_id,
                    attendance_date,
                    req.user.admin_id
                ]
            );

            const salaryResult = await client.query(
                `SELECT monthly_salary
                 FROM employees
                 WHERE employee_id = $1`,
                [employee_id]
            );

            if (salaryResult.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(404).json({
                    message: "Employee not found."
                });
            }

            const monthlySalary = Number(
                salaryResult.rows[0].monthly_salary
            );

            const dailySalary = monthlySalary / 26;

            await client.query(
                `INSERT INTO salary_deductions
                    (
                        employee_id,
                        attendance_id,
                        deduction_month,
                        absent_days,
                        daily_salary,
                        deduction_amount,
                        deduction_reason
                    )
                 VALUES ($1, $2, $3, 1, $4, $5, 'Admin-confirmed no-show')
                 ON CONFLICT (attendance_id)
                 WHERE attendance_id IS NOT NULL
                 DO NOTHING`,
                [
                    employee_id,
                    attendanceResult.rows[0].attendance_id,
                    monthStart(attendance_date),
                    dailySalary,
                    dailySalary
                ]
            );

            await client.query(
                `INSERT INTO leave_audit_logs
                    (
                        employee_id,
                        action,
                        performed_by,
                        details
                    )
                 VALUES ($1, 'No Show Confirmed', $2, $3)`,
                [
                    employee_id,
                    String(req.user.admin_id),
                    `Confirmed no-show on ${attendance_date}`
                ]
            );

            await client.query(
                `INSERT INTO notifications
                    (
                        employee_id,
                        message
                    )
                 VALUES ($1, $2)`,
                [
                    employee_id,
                    `A no-show was confirmed for ${attendance_date}. A salary deduction of ${dailySalary.toFixed(2)} has been recorded.`
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            res.json({
                message: "No-show confirmed and deduction recorded.",
                daily_salary: dailySalary,
                deduction_amount: dailySalary
            });

        } catch (error) {
            if (client && transactionStarted) {
                await client.query("ROLLBACK").catch(rollbackError => {
                    console.error("ROLLBACK ERROR:", rollbackError);
                });
            }

            console.error("CONFIRM NO-SHOW:", error);

            res.status(500).json({
                message: "Could not confirm no-show.",
                error: error.message,
                code: error.code
            });

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

// ---------- ADMIN: VIEW SALARY DEDUCTIONS ----------

router.get(
    "/admin/deductions",
    authenticateAdmin,
    async (req, res) => {
        try {
            const result = await pool.query(
                `SELECT
                    d.deduction_id,
                    e.employee_name,
                    d.deduction_month,
                    d.absent_days,
                    d.daily_salary,
                    d.deduction_amount,
                    d.deduction_reason,
                    d.created_at
                 FROM salary_deductions d
                 JOIN employees e
                    ON e.employee_id = d.employee_id
                 ORDER BY
                    d.deduction_month DESC,
                    e.employee_name`
            );

            res.json(result.rows);

        } catch (error) {
            console.error("SALARY DEDUCTIONS:", error);

            res.status(500).json({
                message: "Could not load salary deductions."
            });
        }
    }
);

export default router;