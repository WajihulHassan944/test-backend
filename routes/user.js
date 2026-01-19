import express from "express";
import {   deleteUserById, getAllUsers, getMyProfile, getUserById,    login, logout,  register,   updateProfile,  verifyEmail } from "../controllers/user.js";
import { isAuthenticated } from "../middlewares/auth.js";
import upload from "../middlewares/upload.js";

const router = express.Router();

router.post('/register', upload.single('profileImage'), register);
router.post("/login", login);
router.get("/logout", logout);
router.get("/userdetails", isAuthenticated, getMyProfile);
router.get("/all", getAllUsers);
router.delete("/delete-user/:id", deleteUserById);
router.get("/verify-email", verifyEmail);
router.get("/getUserById/:userId", getUserById);
router.put("/update-profile", upload.single("profileImg"), updateProfile);

export default router;
