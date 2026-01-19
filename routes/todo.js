import express from "express";
import {
  getMyTodos,
  createTodo,
  updateTodo,
  deleteTodo,
  toggleTodoCompleted,
  bulkUpdateTodos,
  bulkDeleteTodos,
} from "../controllers/todo.js";
import { isAuthenticated } from "../middlewares/auth.js";

const router = express.Router();

// All routes are protected
router.use(isAuthenticated);


// Bulk delete multiple tasks
router.delete("/bulk-del", bulkDeleteTodos);

// List tasks with optional filters + pagination
router.get("/", getMyTodos);

// Create a new task
router.post("/", createTodo);

// Update a single task (partial updates allowed)
router.put("/:id", updateTodo);

// Delete a task
router.delete("/:id", deleteTodo);

// Toggle completed status (convenience)
router.patch("/:id/complete", toggleTodoCompleted);

// Bulk update multiple tasks
router.patch("/bulk", bulkUpdateTodos);


export default router;
