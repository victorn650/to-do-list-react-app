import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import "./App.css";
import {
  deleteTodo,
  editTodo,
  getTodoList,
  insertTodo,
} from "./utils/todoListUtil";

interface Todo {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
}
type Filter = "all" | "active" | "completed";

function Leaf({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M25 6C11 3 4 10 8 20c9 5 19-1 17-14Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="m6 27 14-15M12 21l-1-7m5 3 6 1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getTodoList()
      .then((result) => {
        if (active && Array.isArray(result)) setTodos(result);
      })
      .catch(() => {
        if (active)
          setError(
            "Your tasks could not be loaded. Please refresh to try again.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function update(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch {
      setError("That change could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function addTodo(event: FormEvent) {
    event.preventDefault();
    if (!newTitle.trim() || busy) return;
    void update(async () => {
      await insertTodo(newTitle.trim());
      setTodos(await getTodoList());
      setNewTitle("");
      setFilter("all");
    });
  }

  function toggleComplete(todo: Todo) {
    void update(async () => {
      await editTodo(todo.id, undefined, !todo.completed);
      setTodos((items) =>
        items.map((item) =>
          item.id === todo.id ? { ...item, completed: !item.completed } : item,
        ),
      );
    });
  }

  function removeTodo(id: number) {
    void update(async () => {
      await deleteTodo(id);
      setTodos((items) => items.filter((item) => item.id !== id));
      if (editingId === id) setEditingId(null);
    });
  }

  function saveEdit(event: FormEvent, todo: Todo) {
    event.preventDefault();
    if (!editTitle.trim() || busy) return;
    void update(async () => {
      await editTodo(todo.id, editTitle.trim(), todo.completed);
      setTodos((items) =>
        items.map((item) =>
          item.id === todo.id ? { ...item, title: editTitle.trim() } : item,
        ),
      );
      setEditingId(null);
    });
  }

  const completedCount = todos.filter((todo) => todo.completed).length;
  const remainingCount = todos.length - completedCount;
  const progress = todos.length
    ? Math.round((completedCount / todos.length) * 100)
    : 0;
  const visibleTodos = todos.filter(
    (todo) =>
      filter === "all" ||
      (filter === "completed" ? todo.completed : !todo.completed),
  );
  const today = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <div className="app-shell">
      <aside className="garden-panel" aria-label="A moment of inspiration">
        <a className="wordmark" href="#main">
          <Leaf />{" "}
          <span>
            evergreen<span className="wordmark-dot">.</span>
          </span>
        </a>
        <div className="garden-copy">
          <p className="eyebrow">A LITTLE SPACE TO GROW</p>
          <h1>
            Small steps.
            <br />
            Good things.
          </h1>
          <p>
            A quieter place for your plans,
            <br /> one thoughtful task at a time.
          </p>
        </div>
        <img className="foliage" src="/foliage.svg" alt="" />
        <div className="garden-note">
          <span className="note-line" />
          <p>
            Progress has its own pace.
            <br />
            <span>Give yourself room to grow.</span>
          </p>
        </div>
      </aside>

      <main className="workspace" id="main">
        <header className="workspace-top">
          <span className="workspace-label">
            <span className="status-dot" /> YOUR PERSONAL SPACE
          </span>
          <time dateTime={new Date().toLocaleDateString("en-CA")}>{today}</time>
        </header>
        <section className="intro">
          <p className="eyebrow">LESS NOISE. MORE INTENTION.</p>
          <h2>
            Make room for
            <br />
            <em>what matters.</em>
          </h2>
          <p>Gather your thoughts. Set your intentions. Take the next step.</p>
        </section>

        <section className="task-card" aria-labelledby="tasks-heading">
          <div className="card-heading">
            <div>
              <p className="eyebrow">ONE THING AT A TIME</p>
              <h3 id="tasks-heading">Your to-do list</h3>
            </div>
            <span className="task-count">{remainingCount} to go</span>
          </div>
          <form className="add-todo" onSubmit={addTodo}>
            <span className="input-plus" aria-hidden="true">
              +
            </span>
            <label className="sr-only" htmlFor="new-task">
              New task
            </label>
            <input
              id="new-task"
              type="text"
              maxLength={255}
              placeholder="What would you like to get done?"
              value={newTitle}
              onChange={(event) => setNewTitle(event.target.value)}
              disabled={busy || loading}
            />
            <button
              className="primary-button"
              disabled={!newTitle.trim() || busy || loading}
            >
              Add task <span aria-hidden="true">↗</span>
            </button>
          </form>
          <div className="list-toolbar">
            <div className="filters" role="group" aria-label="Filter tasks">
              {(["all", "active", "completed"] as Filter[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={filter === value}
                  className={filter === value ? "selected" : ""}
                  onClick={() => setFilter(value)}
                >
                  {value === "all"
                    ? "All tasks"
                    : value === "active"
                      ? "Active"
                      : "Completed"}
                  <span>
                    {value === "all"
                      ? todos.length
                      : value === "active"
                        ? remainingCount
                        : completedCount}
                  </span>
                </button>
              ))}
            </div>
          </div>
          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}
          <ul
            className="todo-list"
            aria-label="Tasks"
            aria-busy={loading || busy}
          >
            {loading ? (
              <li className="empty-state">
                <Leaf />
                <h4>Gathering your tasks…</h4>
              </li>
            ) : visibleTodos.length === 0 ? (
              <li className="empty-state">
                <Leaf />
                <h4>
                  {todos.length === 0
                    ? "A fresh start, just for you."
                    : filter === "completed"
                      ? "Good things take small steps."
                      : "A little breathing room."}
                </h4>
                <p>
                  {todos.length === 0
                    ? "Add your first task and let a little progress take root."
                    : filter === "completed"
                      ? "Your completed tasks will find a home here."
                      : "You’re all caught up. Enjoy the moment."}
                </p>
              </li>
            ) : (
              visibleTodos.map((todo) => (
                <li
                  key={todo.id}
                  className={`todo-item ${todo.completed ? "completed" : ""}`}
                >
                  {editingId === todo.id ? (
                    <form
                      className="edit-mode"
                      onSubmit={(event) => saveEdit(event, todo)}
                    >
                      <label className="sr-only" htmlFor={`edit-${todo.id}`}>
                        Edit task title
                      </label>
                      <input
                        id={`edit-${todo.id}`}
                        maxLength={255}
                        autoFocus
                        value={editTitle}
                        onChange={(event) => setEditTitle(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") setEditingId(null);
                        }}
                      />
                      <button
                        className="save-button"
                        disabled={busy || !editTitle.trim()}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <>
                      <input
                        id={`task-${todo.id}`}
                        className="todo-checkbox"
                        type="checkbox"
                        checked={todo.completed}
                        disabled={busy}
                        onChange={() => toggleComplete(todo)}
                      />
                      <label className="todo-title" htmlFor={`task-${todo.id}`}>
                        {todo.title}
                      </label>
                      <div className="todo-actions">
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Edit ${todo.title}`}
                          onClick={() => {
                            setEditingId(todo.id);
                            setEditTitle(todo.title);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="delete-button"
                          disabled={busy}
                          aria-label={`Delete ${todo.title}`}
                          onClick={() => removeTodo(todo.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))
            )}
          </ul>
          <footer className="card-footer">
            <span>
              <span className="footer-check" aria-hidden="true">
                ✓
              </span>{" "}
              {completedCount} of {todos.length} completed
            </span>
            <div className="progress-group">
              <span>{progress}%</span>
              <progress value={progress} max="100" aria-label="Tasks completed">
                {progress}%
              </progress>
            </div>
          </footer>
        </section>
        <footer className="workspace-footer">
          <Leaf />
          <span>A little intention goes a long way.</span>
        </footer>
      </main>
    </div>
  );
}
export default App;
