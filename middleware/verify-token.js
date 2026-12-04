
import jwt from "jsonwebtoken";

function verifyToken(req, res, next) {
  const header = req.headers.authorization || "";

  if (!header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Authentication required.",
    });
  }

  try {
    const token = header.slice(7);

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      {
        issuer: "togetherwe-client",
        audience: "togetherwe-api",
      }
    );

    if (!decoded.email) {
      throw new Error("Token has no user email.");
    }

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired access token.",
    });
  }
}

export default verifyToken;
