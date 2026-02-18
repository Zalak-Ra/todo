const express = require("express");
const Database = require("better-sqlite3");

const app = express();
const db = new Database("todos.db");

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    priority TEXT DEFAULT 'medium',
    completed INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// HTML page
app.get("/", (req, res) => {
  const active = db.prepare("SELECT * FROM todos WHERE completed = 0 ORDER BY created_at DESC").all();
  const done = db.prepare("SELECT * FROM todos WHERE completed = 1 ORDER BY created_at DESC").all();

  const todoRows = active.map(t => `
    <tr>
      <td>${t.id}</td>
      <td>${t.title}</td>
      <td>${t.description}</td>
      <td>${t.priority}</td>
      <td>${t.created_at}</td>
      <td>
        <form method="POST" action="/comp_todo">
          <input type="hidden" name="id" value="${t.id}" />
          <button type="submit">Complete</button>
        </form>
        <form method="POST" action="/delete_todo">
          <input type="hidden" name="id" value="${t.id}" />
          <button type="submit">Delete</button>
        </form>
        <form method="POST" action="/update_todo">
          <input type="hidden" name="id" value="${t.id}" />
          <input type="text" name="title" value="${t.title}" required />
          <input type="text" name="description" value="${t.description}" />
          <select name="priority">
            <option value="low" ${t.priority === "low" ? "selected" : ""}>Low</option>
            <option value="medium" ${t.priority === "medium" ? "selected" : ""}>Medium</option>
            <option value="high" ${t.priority === "high" ? "selected" : ""}>High</option>
          </select>
          <button type="submit">Update</button>
        </form>
      </td>
    </tr>
  `).join("");

  const doneRows = done.map(t => `
    <tr>
      <td>${t.id}</td>
      <td>${t.title}</td>
      <td>${t.description}</td>
      <td>${t.priority}</td>
      <td>${t.created_at}</td>
      <td>
        <form method="POST" action="/delete_comp_todo">
          <input type="hidden" name="id" value="${t.id}" />
          <button type="submit">Delete</button>
        </form>
      </td>
    </tr>
  `).join("");

  res.send(`
    <!DOCTYPE html>
    <html>
    <head><title>Todo App</title></head>
    <body>
      <h1>Todo App</h1>

      <h2>Add New Todo</h2>
      <form method="POST" action="/add_todo">
        <label>Title: <input type="text" name="title" required /></label><br/>
        <label>Description: <input type="text" name="description" /></label><br/>
        <label>Priority:
          <select name="priority">
            <option value="low">Low</option>
            <option value="medium" selected>Medium</option>
            <option value="high">High</option>
          </select>
        </label><br/><br/>
        <button type="submit">Add Todo</button>
      </form>

      <hr/>

      <h2>Active Todos (${active.length})</h2>
      ${active.length === 0 ? "<p>No active todos.</p>" : `
        <table border="1" cellpadding="6">
          <thead>
            <tr>
              <th>ID</th><th>Title</th><th>Description</th><th>Priority</th><th>Created</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>${todoRows}</tbody>
        </table>
      `}

      <hr/>

      <h2>Completed Todos (${done.length})</h2>
      ${done.length === 0 ? "<p>No completed todos.</p>" : `
        <table border="1" cellpadding="6">
          <thead>
            <tr>
              <th>ID</th><th>Title</th><th>Description</th><th>Priority</th><th>Completed</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>${doneRows}</tbody>
        </table>
      `}
    </body>
    </html>
  `);
});

// Add todo (form POST)
app.post("/add_todo", (req, res) => {
  const { title, description = "", priority = "medium" } = req.body;
  if (!title) return res.status(400).send("Title is required");
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  db.prepare("INSERT INTO todos (id, title, description, priority) VALUES (?, ?, ?, ?)")
    .run(id, title, description, priority);
  res.redirect("/");
});

// Delete active todo
app.post("/delete_todo", (req, res) => {
  const { id } = req.body;
  db.prepare("DELETE FROM todos WHERE id = ?").run(id);
  res.redirect("/");
});

// Complete todo
app.post("/comp_todo", (req, res) => {
  const { id } = req.body;
  db.prepare("UPDATE todos SET completed = 1 WHERE id = ?").run(id);
  res.redirect("/");
});

// Delete completed todo
app.post("/delete_comp_todo", (req, res) => {
  const { id } = req.body;
  db.prepare("DELETE FROM todos WHERE id = ? AND completed = 1").run(id);
  res.redirect("/");
});

// Update todo
app.post("/update_todo", (req, res) => {
  const { id, title, description = "", priority = "medium" } = req.body;
  db.prepare("UPDATE todos SET title = ?, description = ?, priority = ? WHERE id = ?")
    .run(title, description, priority, id);
  res.redirect("/");
});

app.listen(3000, () => console.log("Running on http://localhost:3000"));