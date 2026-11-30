import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

/** Verify JWT from cookie. Sets req.id and req.userRole. */
export const requireAuth = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ message: "User not authenticated", success: false });
    }
    const decode = jwt.verify(token, process.env.SECRET_KEY);
    if (!decode) {
      return res.status(401).json({ message: "Invalid token", success: false });
    }
    req.id = decode.userId;

    // Fetch role from DB (not from token — token only has userId)
    const user = await User.findById(req.id).select("role");
    if (!user) {
      return res.status(401).json({ message: "User not found", success: false });
    }
    req.userRole = user.role;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Authentication failed", success: false });
  }
};

/** Require one of the listed roles. Must be used after requireAuth. */
export const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.userRole)) {
      return res.status(403).json({ message: "Forbidden: insufficient role", success: false });
    }
    next();
  };
};
