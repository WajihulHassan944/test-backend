import { Todo } from "../models/todo.js";

/**
 * @desc    Create a new task
 * @route   POST /api/todos
 * @access  Private
 */
export const createTodo = async (req, res) => {
  try {
    const { title, description, priority, dueDate } = req.body;

    // Validation
    if (!title || title.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Title is required and must be at least 3 characters",
      });
    }

    if (priority && !["low", "medium", "high"].includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Priority must be one of: low, medium, high",
      });
    }

    const todo = await Todo.create({
      user: req.user._id,
      title: title.trim(),
      description: description?.trim() || "",
      priority: priority || "medium",
      dueDate: dueDate || null,
    });

    res.status(201).json({ success: true, todo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    List tasks with optional filters + pagination
 * @route   GET /api/todos
 * @access  Private
 */
export const getMyTodos = async (req, res) => {
  try {
    const { status, priority, page = 1, limit = 10 } = req.query;

    const filter = { user: req.user._id };
    if (status && ["pending", "completed"].includes(status)) filter.status = status;
    if (priority && ["low", "medium", "high"].includes(priority)) filter.priority = priority;

    const skip = (Number(page) - 1) * Number(limit);

    const todos = await Todo.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Todo.countDocuments(filter);

    res.status(200).json({
      success: true,
      todos,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      totalTasks: total,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Update a single task (partial updates)
 * @route   PUT /api/todos/:id
 * @access  Private
 */
export const updateTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) return res.status(404).json({ success: false, message: "Task not found" });

    if (todo.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    const { title, description, status, priority, dueDate } = req.body;

    if (title && title.trim().length < 3) {
      return res.status(400).json({ success: false, message: "Title must be at least 3 characters" });
    }

    if (status && !["pending", "completed"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    if (priority && !["low", "medium", "high"].includes(priority)) {
      return res.status(400).json({ success: false, message: "Invalid priority value" });
    }

    // Update only provided fields
    if (title !== undefined) todo.title = title.trim();
    if (description !== undefined) todo.description = description.trim();
    if (status !== undefined) todo.status = status;
    if (priority !== undefined) todo.priority = priority;
    if (dueDate !== undefined) todo.dueDate = dueDate;

    await todo.save();

    res.status(200).json({ success: true, todo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Bulk update tasks (status)
 * @route   PATCH /api/todos/bulk
 * @access  Private
 */
export const bulkUpdateTodos = async (req, res) => {
  try {
    const { taskIds, status } = req.body;

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res.status(400).json({ success: false, message: "taskIds must be a non-empty array" });
    }

    if (!["pending", "completed"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const result = await Todo.updateMany(
      { _id: { $in: taskIds }, user: req.user._id },
      { $set: { status } }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} task(s) updated`,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Bulk delete tasks
 * @route   DELETE /api/todos/bulk
 * @access  Private
 */
export const bulkDeleteTodos = async (req, res) => {
  try {
    console.log(req.body);
    const { taskIds } = req.body; 

    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "taskIds must be a non-empty array" });
    }

    const result = await Todo.deleteMany({ _id: { $in: taskIds }, user: req.user._id });

    res.status(200).json({
      success: true,
      message: `${result.deletedCount} task(s) deleted`,
    });
  } catch (error) {
    console.error("Bulk Delete Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


/**
 * @desc    Delete a task by ID
 * @route   DELETE /api/todos/:id
 * @access  Private
 */
export const deleteTodo = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) return res.status(404).json({ success: false, message: "Task not found" });

    if (todo.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    await todo.deleteOne();
    res.status(200).json({ success: true, message: "Task deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * @desc    Toggle task completed status (convenience)
 * @route   PATCH /api/todos/:id/complete
 * @access  Private
 */
export const toggleTodoCompleted = async (req, res) => {
  try {
    const todo = await Todo.findById(req.params.id);
    if (!todo) return res.status(404).json({ success: false, message: "Task not found" });

    if (todo.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized" });
    }

    todo.status = todo.status === "completed" ? "pending" : "completed";
    await todo.save();

    res.status(200).json({ success: true, todo });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
