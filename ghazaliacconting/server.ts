import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mysql from "mysql2/promise";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
  });

  // MySQL Connection Pool for Liara
  const pool = mysql.createPool({
    host: "ghazal-db", 
    user: "root",
    password: "hSutvu4rU3yBSToKeOrfCyRX",
    database: "laughing_tereshkova",
    port: 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  console.log(`✅ MySQL connection pool configured.`);

  // Helper to ensure compatibility with frontend's _id expectation
  const mapId = (rows: any[]) => rows.map(r => ({ ...r, _id: String(r.id), id: String(r.id) }));

  // API Endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", database: "mysql" });
  });

  app.get("/api/terms", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM terms ORDER BY createdAt DESC");
      res.json(mapId(rows as any[]));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/terms", async (req, res) => {
    try {
      const { name, status } = req.body;
      const [result] = await pool.execute("INSERT INTO terms (name, status) VALUES (?, ?)", [name, status || 'active']);
      const insertId = (result as any).insertId;
      res.json({ _id: String(insertId), id: String(insertId), name, status: status || 'active' });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.patch("/api/terms/:id", async (req, res) => {
    try {
      const { name, status } = req.body;
      await pool.execute("UPDATE terms SET name = COALESCE(?, name), status = COALESCE(?, status) WHERE id = ?", [name, status, req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/terms/:id", async (req, res) => {
    try {
      const [studentCount]: any = await pool.query("SELECT COUNT(*) as count FROM students WHERE termId = ?", [req.params.id]);
      if (studentCount[0].count > 0) return res.status(400).json({ error: "Cannot delete term with enrolled students" });
      
      const [salaryCount]: any = await pool.query("SELECT COUNT(*) as count FROM salaries WHERE termId = ?", [req.params.id]);
      if (salaryCount[0].count > 0) return res.status(400).json({ error: "Cannot delete term with payroll records" });

      const [expenseCount]: any = await pool.query("SELECT COUNT(*) as count FROM expenses WHERE termId = ?", [req.params.id]);
      if (expenseCount[0].count > 0) return res.status(400).json({ error: "Cannot delete term with expense records" });

      await pool.execute("DELETE FROM terms WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/students", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM students ORDER BY createdAt DESC");
      res.json(mapId(rows as any[]));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/students", async (req, res) => {
    try {
      const { firstName, lastName, level, phone, classType, totalPayable, amountPaid, debt, status, termId, receiptUrl } = req.body;
      const [result] = await pool.execute(
        "INSERT INTO students (firstName, lastName, level, phone, classType, totalPayable, amountPaid, debt, status, termId, receiptUrl) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [firstName, lastName, level, phone, classType, totalPayable, amountPaid, debt, status, termId, receiptUrl || null]
      );
      const insertId = (result as any).insertId;
      res.json({ _id: String(insertId), id: String(insertId), ...req.body });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/students/batch", async (req, res) => {
    try {
      const students = req.body;
      if (!Array.isArray(students)) return res.status(400).json({ error: "Expected an array" });

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        for (const s of students) {
          await connection.execute(
            "INSERT INTO students (firstName, lastName, level, phone, classType, totalPayable, amountPaid, debt, status, termId, receiptUrl) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [s.firstName, s.lastName, s.level, s.phone, s.classType, s.totalPayable, s.amountPaid, s.debt, s.status, s.termId, s.receiptUrl || null]
          );
        }
        await connection.commit();
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
      
      res.json({ success: true, count: students.length });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.patch("/api/students/:id/status", async (req, res) => {
    try {
      await pool.execute("UPDATE students SET status = ?, amountPaid = totalPayable, debt = 0 WHERE id = ?", [req.body.status, req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/students/:id", async (req, res) => {
    try {
      await pool.execute("DELETE FROM students WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.patch("/api/students/:id", async (req, res) => {
    try {
      const { amountPaid, receiptUrl } = req.body;
      const [rows]: any = await pool.query("SELECT totalPayable FROM students WHERE id = ?", [req.params.id]);
      if (rows.length === 0) return res.status(404).json({ error: "Student not found" });

      const totalPayable = rows[0].totalPayable || 0;
      const debt = totalPayable - amountPaid;
      const status = debt <= 0 ? 'paid' : 'unpaid';

      await pool.execute(
        "UPDATE students SET amountPaid = ?, debt = ?, status = ?, receiptUrl = COALESCE(?, receiptUrl) WHERE id = ?",
        [amountPaid, debt, status, receiptUrl || null, req.params.id]
      );
      
      res.json({ success: true, debt, status });
    } catch (err) {
      console.error("PATCH /api/students/:id error:", err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/salaries", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM salaries ORDER BY createdAt DESC");
      res.json(mapId(rows as any[]));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/salaries", async (req, res) => {
    try {
      const { teacherName, amount, month, status, termId, receiptUrl } = req.body;
      const [result] = await pool.execute(
        "INSERT INTO salaries (teacherName, amount, month, status, termId, receiptUrl) VALUES (?, ?, ?, ?, ?, ?)",
        [teacherName, amount, month, status || 'unpaid', termId, receiptUrl || null]
      );
      const insertId = (result as any).insertId;
      res.json({ _id: String(insertId), id: String(insertId), ...req.body });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.patch("/api/salaries/:id", async (req, res) => {
    try {
      const { teacherName, amount, month, status, termId, receiptUrl } = req.body;
      await pool.execute(`
        UPDATE salaries 
        SET teacherName = COALESCE(?, teacherName),
            amount = COALESCE(?, amount),
            month = COALESCE(?, month),
            status = COALESCE(?, status),
            termId = COALESCE(?, termId),
            receiptUrl = COALESCE(?, receiptUrl)
        WHERE id = ?
      `, [teacherName, amount, month, status, termId, receiptUrl, req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/salaries/:id", async (req, res) => {
    try {
      await pool.execute("DELETE FROM salaries WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/expenses", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM expenses ORDER BY createdAt DESC");
      res.json(mapId(rows as any[]));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/expenses", async (req, res) => {
    try {
      const { title, amount, category, date, termId, receiptUrl } = req.body;
      const [result] = await pool.execute(
        "INSERT INTO expenses (title, amount, category, date, termId, receiptUrl) VALUES (?, ?, ?, ?, ?, ?)",
        [title, amount, category, date, termId, receiptUrl || null]
      );
      const insertId = (result as any).insertId;
      res.json({ _id: String(insertId), id: String(insertId), ...req.body });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.patch("/api/expenses/:id", async (req, res) => {
    try {
      const { title, amount, category, date, termId, receiptUrl } = req.body;
      await pool.execute(`
        UPDATE expenses 
        SET title = COALESCE(?, title),
            amount = COALESCE(?, amount),
            category = COALESCE(?, category),
            date = COALESCE(?, date),
            termId = COALESCE(?, termId),
            receiptUrl = COALESCE(?, receiptUrl)
        WHERE id = ?
      `, [title, amount, category, date, termId, receiptUrl, req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    try {
      await pool.execute("DELETE FROM expenses WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.get("/api/levels", async (req, res) => {
    try {
      const [rows] = await pool.query("SELECT * FROM levels");
      res.json(mapId(rows as any[]));
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.post("/api/levels", async (req, res) => {
    try {
      const { name, fee } = req.body;
      const [result] = await pool.execute("INSERT INTO levels (name, fee) VALUES (?, ?)", [name, fee]);
      const insertId = (result as any).insertId;
      res.json({ _id: String(insertId), id: String(insertId), ...req.body });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  app.delete("/api/levels/:id", async (req, res) => {
    try {
      await pool.execute("DELETE FROM levels WHERE id = ?", [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Internal Server Error" });
    }
  });

  // 404 for API routes
  app.use("/api/*", (req, res) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
  });

  // Vite Integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
  }

  // Global Error Handler
  app.use((err: any, req: any, res: any, next: any) => {
    console.error("Global Error:", err);
    res.status(500).json({ error: "Something went wrong on the server" });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at port ${PORT}`);
  });
}

startServer();