import { User } from "../models/user.js";
import bcrypt from "bcrypt";
import { sendCookie } from "../utils/features.js";
import ErrorHandler from "../middlewares/error.js";
import cloudinary from "../utils/cloudinary.js";
import streamifier from "streamifier";
import fetch from "node-fetch";
import jwt from "jsonwebtoken";
import { transporter } from "../utils/mailer.js";
import generateEmailTemplate from "../utils/emailTemplate.js";

export const deleteUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) return next(new ErrorHandler('User not found', 404));

    // Delete profile image from Cloudinary
    if (user.profileUrl) {
      const segments = user.profileUrl.split('/');
      const publicIdWithExtension = segments[segments.length - 1];
      const publicId = publicIdWithExtension.split('.')[0];
      await cloudinary.uploader.destroy(`user_profiles/${publicId}`);
    }
    // Finally, delete user
    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: `User ${user.firstName} ${user.lastName} and all associated data deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
};
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return next(new ErrorHandler("Invalid Email or Password", 400));
    }

    // Check if user is verified
    if (!user.verified) {
      return res.status(403).json({
        success: false,
        message: "Account not verified.",
      });
    }

    // ✅ Check if user account is active
    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: `Account is currently ${user.status}. Please contact support.`,
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return next(new ErrorHandler("Invalid Email or Password", 400));
    }

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const cleanedUser = {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      profileUrl: user.profileUrl,
      email: user.email,
      role: user.role,
      verified: user.verified,
      createdAt: user.createdAt,
    };

    sendCookie(user, res, "Login Successful", 200, { user: cleanedUser });

  } catch (error) {
    next(error);
  }
};


export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find(); // Fetch all users

    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    next(error);
  }
};



export const register = async (req, res, next) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
} = req.body;
    const existingUser = await User.findOne({ email });    
    if (existingUser) return next(new ErrorHandler("User Already Exists", 400));
    const hashedPassword = await bcrypt.hash(password, 10);

    let profileUrl = "";
    if (req.file) {
      const bufferStream = streamifier.createReadStream(req.file.buffer);
      const cloudinaryUpload = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: "user_profiles" },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        bufferStream.pipe(stream);
      });
      profileUrl = cloudinaryUpload.secure_url;
    } else {
  profileUrl = "https://res.cloudinary.com/daflot6fo/image/upload/v1752757070/one_ju3l12.png";
}

    const newUserData = {
      firstName,
      lastName,
      email,
      password: hashedPassword,
      profileUrl,
     };

   
    const user = await User.create(newUserData);

   if (user) {

  
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "1d" });
  const verificationLink = `http://localhost:3000/api/users/verify-email?token=${token}`;
await transporter.sendMail({
  from: `"Todo App" <${process.env.ADMIN_EMAIL}>`,
  to: email,
  subject: "Verify Your Email",
  html: generateEmailTemplate({
    firstName,
    subject: "Verify Your Todo App Account",
    content: `
      <p style="margin-bottom:16px;">Hello ${firstName},</p>

      <p style="margin-bottom:16px;">
        Thanks for signing up for <strong>Todo App</strong>.
        Please verify your email address to activate your account and start managing your tasks.
      </p>

      <div style="margin:30px 0; text-align:center;">
        <a
          href="${verificationLink}"
          style="
            padding:12px 22px;
            background:#4f46e5;
            color:#ffffff;
            border-radius:6px;
            text-decoration:none;
            font-size:14px;
            display:inline-block;
          "
        >
          Verify Email
        </a>
      </div>

      <p style="font-size:14px; color:#666;">
        If you did not create this account, you can safely ignore this email.
      </p>
    `,
  }),
});


}


    res.status(201).json({
      success: true,
      message: "Registration successful. Please verify your email.",
      user: {
        _id: user._id,
        firstName,
        lastName,
        email,
        verified: user.verified,
        profileUrl,
        createdAt: user.createdAt,
      },
    });

  } catch (error) {
    next(error);
  }
};



export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId);
    if (!user) return next(new ErrorHandler("Invalid or expired verification link", 400));

    if (user.verified) {
      return res.redirect("http://localhost:3001/status?verified=already");
    }

    user.verified = true;
    await user.save();

    res.redirect("http://localhost:3001/status?verified=success");
  } catch (error) {
    console.error(error);
    res.redirect("http://localhost:3001/status?verified=fail");
  }
};


export const getMyProfile = async (req, res, next) => {
  try {
    const user = req.user;
    const userId = user._id;

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = (req, res) => {
  const nodeEnv = process.env.NODE_ENV;
  const sameSite = nodeEnv === "development" ? "lax" : "none";
  const secure = nodeEnv === "development" ? false : true;
  const currentToken = req.cookies?.token;

  console.log("=== Logout Debug Info ===");
  console.log("NODE_ENV:", nodeEnv);
  console.log("SameSite:", sameSite);
  console.log("Secure:", secure);
  console.log("Current token cookie (if any):", currentToken);

  res
    .status(200)
    .cookie("token", "", {
      expires: new Date(Date.now()),
      sameSite,
      secure,
      httpOnly: true,
    })
    .json({
      success: true,
      user: req.user,
      message: "Token cleared on logout",
      debug: {
        NODE_ENV: nodeEnv,
        sameSite,
        secure,
        receivedToken: currentToken,
      },
    });
};



export const getUserById = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select(
      "firstName lastName email profileUrl country verified"
    );

    if (!user) {
      return next(new ErrorHandler("User not found", 404));
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};




export const updateProfile = async (req, res, next) => {
  console.log(req.body);
  try {
    const {
      userId,
      firstName,
      lastName,
      email,
     } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "Missing userId in request body." });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    // ✅ Dynamically update only provided fields
    if (firstName) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (email) user.email = email;
    
    
    // ✅ Handle image upload if file provided
    if (req.file) {
      if (user.profileUrl && user.profileUrl.includes("cloudinary.com")) {
        const publicId = user.profileUrl.split("/").pop().split(".")[0];
        await cloudinary.uploader.destroy(`user_profiles/${publicId}`);
      }

      const streamUpload = () =>
        new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder: "user_profiles",
              resource_type: "image",
            },
            (error, result) => {
              if (result) resolve(result);
              else reject(error);
            }
          );
          streamifier.createReadStream(req.file.buffer).pipe(stream);
        });

      const result = await streamUpload();
      user.profileUrl = result.secure_url;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    console.error("Update error:", error);
    next(error);
  }
};
