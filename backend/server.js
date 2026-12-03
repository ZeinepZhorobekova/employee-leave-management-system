const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Verify user identity and role
async function authenticate(req, res, next) {
  const token = req.headers.authorization?.match(
    /^Bearer (.+)$/
  )?.[1];

  if (!token) {
    return res.status(401).json({
      message: "Authentication required"
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await db.execute(
      "SELECT id, name, email, role FROM users WHERE id = ?",
      [decoded.id]
    );

    if (!users.length) {
      return res.status(401).json({
        message: "Account not found"
      });
    }

    req.user = users[0];
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired session"
    });
  }
}

// Role-based access control
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    next();
  };
}
// Home route
app.get("/", (req, res) => {
  res.send("Employee Leave Management System API is running!");
});

// Database health check
app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");

    res.json({
      success: true,
      message: "Backend and MySQL connected successfully!",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// Get all leave requests from MySQL
  app.get(
  "/api/leaves",
  authenticate,
  authorize("Employee", "Manager", "Admin"),
  async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT id, employee, type,
      DATE_FORMAT(start_date, '%Y-%m-%d') AS start,
      DATE_FORMAT(end_date, '%Y-%m-%d') AS end,
      days, status, rejection_reason
      FROM leave_requests
      ORDER BY id DESC
    `);

    res.json({
      success: true,
      count: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve leave requests.",
    });
  }
});

// Submit a leave request to MySQL

app.post(
  "/api/leaves",
  authenticate,
  authorize("Employee"),
  async (req, res) => {
  try {
    const { type, start, end } = req.body;
const employee = req.user.name;

    if (!employee || !type || !start || !end) {
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    const startDate = new Date(start + "T00:00:00Z");
    const endDate = new Date(end + "T00:00:00Z");

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      !Number.isFinite(startDate.getTime()) ||
      !Number.isFinite(endDate.getTime()) ||
      startDate.toISOString().slice(0, 10) !== start ||
      endDate.toISOString().slice(0, 10) !== end ||
      endDate < startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter valid leave dates.",
      });
    }

    const days =
      Math.round((endDate - startDate) / 86400000) + 1;

    const [result] = await db.execute(
      `INSERT INTO leave_requests
      (employee, type, start_date, end_date, days, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [employee, type, start, end, days, "Pending"]
    );

    res.status(201).json({
      success: true,
      message: "Leave request submitted successfully!",
      data: {
        id: result.insertId,
        employee,
        type,
        start,
        end,
        days,
        status: "Pending",
      },
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to submit leave request.",
    });
  }
});

// Start server

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const [users] = await db.execute(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    const user = users[0];

    if (!user || !(await bcrypt.compare(
      password, user.password_hash
    ))) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Login failed"
    });
  }
});
// Approve or reject a leave request

app.put(
  "/api/leaves/:id/status",
  authenticate,
  authorize("Manager"),
  async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejection_reason } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid leave status.",
      });
    }

    if (
      status === "Rejected" &&
      (
        typeof rejection_reason !== "string" ||
        !rejection_reason.trim() ||
        rejection_reason.trim().length > 1000
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid rejection reason.",
      });
    }

    const [result] = await db.execute(
      `UPDATE leave_requests
       SET status = ?, rejection_reason = ?
       WHERE id = ? AND status = 'Pending'`,
      [
        status,
        status === "Rejected"
          ? rejection_reason.trim()
          : null,
        id
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(409).json({
        success: false,
        message: "Request not found or already processed.",
      });
    }

    res.json({
      success: true,
      message: `Leave request ${status.toLowerCase()} successfully.`,
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to update leave status.",
    });
  }
});
// Admin account management authorization
async function adminOnly(req, res, next) {
  try {
    const token = req.headers.authorization?.split(" ")[1];

    if (!token) {
      return res.status(401).json({
        message: "Login required"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [users] = await db.execute(
      "SELECT role FROM users WHERE id = ?",
      [decoded.id]
    );

    if (users[0]?.role !== "Admin") {
      return res.status(403).json({
        message: "Admin access required"
      });
    }

    next();
  } catch (error) {
    res.status(401).json({
      message: "Unable to authorize request"
    });
  }
}

// View employee accounts
app.get("/api/employees", adminOnly, async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, name, email, role FROM users ORDER BY id"
    );

    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({
      message: "Unable to load employees"
    });
  }
});

// Add employee account
app.post("/api/employees", adminOnly, async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== "string" || !name.trim() ||
      typeof email !== "string" || !email.includes("@") ||
      typeof password !== "string" || password.length < 8
    ) {
      return res.status(400).json({
        message: "Valid name, email and password required"
      });
    }

    const hash = await bcrypt.hash(password, 10);

    await db.execute(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES (?, ?, ?, 'Employee')`,
      [name.trim(), email.trim().toLowerCase(), hash]
    );

    res.status(201).json({
      success: true,
      message: "Employee added successfully"
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to add employee"
    });
  }
});

// Edit employee email
app.put("/api/employees/:id", adminOnly, async (req, res) => {
  try {
    const { email } = req.body;

    if (typeof email !== "string" || !email.includes("@")) {
      return res.status(400).json({
        message: "Valid email required"
      });
    }

    const [result] = await db.execute(
      "UPDATE users SET email = ? WHERE id = ? AND role = 'Employee'",
      [email.trim().toLowerCase(), req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      message: "Unable to update employee"
    });
  }
});

// Delete employee account
app.delete("/api/employees/:id", adminOnly, async (req, res) => {
  try {
    const [result] = await db.execute(
      "DELETE FROM users WHERE id = ? AND role = 'Employee'",
      [req.params.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({
        message: "Employee not found"
      });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({
      message: "Unable to delete employee"
    });
  }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

