// import express from "express";
// import cors from "cors";
// import cookieParser from "cookie-parser";
// import { errorHandler } from "./middlewares/error.middleware.js";
// import { ApiError } from "./utils/ApiError.js";

// const app = express();

// app.use(cors({
//     origin:process.env.CORS_ORIGIN,
//     credentials:true,
// }))
// app.use(express.json({limit:"16kb"})) //to accept json data
// app.use(express.urlencoded({extended:true,limit:"16kb"})) //to accept the data from url
// app.use(express.static("public")); //to server static files
// app.use(cookieParser()); //to handle cookies

// //import routers
// import userRouter from "./routes/user.route.js"
// import orderRouter from "./routes/order.route.js"
// import productRouter from "./routes/product.route.js"
// import tailorRouter from "./routes/tailor.route.js"
// import measurementRouter from "./routes/measurement.route.js";
// import reviewRouter from "./routes/review.route.js"


// //router declaration
// app.use("/api/v1/users", userRouter);
// app.use("/api/v1/orders", orderRouter);
// app.use("/api/v1/products", productRouter);
// app.use("/api/v1/tailors", tailorRouter);
// app.use("/api/v1/measurements", measurementRouter);
// app.use("/api/v1/reviews", reviewRouter);


// // Catch 404 and forward to error handler - add this before errorHandler
// app.use("*", (req, _, next) => {
//     next(new ApiError(404, `Route ${req.originalUrl} not found`));
// });

// app.use(errorHandler) //It must be last

// export {app};


// For Production ==================================================================================

// import express from "express";
// import cors from "cors";
// import helmet from "helmet";
// import cookieParser from "cookie-parser";
// import mongoSanitize from "express-mongo-sanitize";
// import xss from "xss-clean";
// import rateLimit from 'express-rate-limit';
// import { errorHandler } from "./middlewares/error.middleware.js";
// import { ApiError } from "./utils/ApiError.js";

// const app = express();

// // 1. Global Middlewares =======================================================

// // Rate limiting - should be first
// const limiter = rateLimit({
//     windowMs: 15 * 60 * 1000, // 15 minutes
//     max: 100, // Limit each IP to 100 requests per window
//     message: 'Too many requests from this IP, please try again later',
//     standardHeaders: true,
//     legacyHeaders: false,
// });

// app.use(limiter);

// // Secure headers with Helmet
// app.use(helmet({
//     contentSecurityPolicy: {
//         directives: {
//             defaultSrc: ["'self'"],
//             scriptSrc: ["'self'", "'unsafe-inline'"],
//             styleSrc: ["'self'", "'unsafe-inline'"],
//             imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
//             connectSrc: ["'self'"],
//         }
//     }
// }));

// // Enable CORS
// app.use(cors({
//     origin: process.env.CORS_ORIGIN?.split(',') || '*',
//     methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
//     allowedHeaders: ['Content-Type', 'Authorization'],
//     credentials: true
// }));

// // Body parsers
// app.use(express.json({ limit: "16kb" }));
// app.use(express.urlencoded({ extended: true, limit: "16kb" }));

// // Data sanitization against NoSQL injection
// app.use(mongoSanitize());

// // Data sanitization against XSS
// app.use(xss());

// // Cookie parser
// app.use(cookieParser());

// // Static files
// app.use(express.static("public"));

// // 2. Routes ===================================================================
// import userRouter from "./routes/user.route.js";
// import orderRouter from "./routes/order.route.js";
// import productRouter from "./routes/product.route.js";
// import tailorRouter from "./routes/tailor.route.js";
// import measurementRouter from "./routes/measurement.route.js";
// import reviewRouter from "./routes/review.route.js";

// app.use("/api/v1/users", userRouter);
// app.use("/api/v1/orders", orderRouter);
// app.use("/api/v1/products", productRouter);
// app.use("/api/v1/tailors", tailorRouter);
// app.use("/api/v1/measurements", measurementRouter);
// app.use("/api/v1/reviews", reviewRouter);

// // 3. Error Handling ==========================================================
// // Catch 404
// app.use("*", (req, _, next) => {
//     next(new ApiError(404, `Route ${req.originalUrl} not found`));
// });

// // Global error handler
// app.use(errorHandler);

// // 4. Production Security (Optional) ===========================================
// if (process.env.NODE_ENV === 'production') {
//     // Force HTTPS
//     app.use((req, res, next) => {
//         if (req.headers['x-forwarded-proto'] !== 'https') {
//             return res.redirect(`https://${req.headers.host}${req.url}`);
//         }
//         next();
//     });
// }

// export { app };



// For development ==================================================================================
// Import Modules
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import xss from "xss-clean";
import rateLimit from "express-rate-limit";
import { errorHandler } from "./middlewares/error.middleware.js";
import { ApiError } from "./utils/ApiError.js";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();

// Create HTTP server and attach Socket.io ✅
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: process.env.CORS_ORIGIN, credentials: true }
});

// =================== Socket.io Setup ====================
const onlineUsers = new Map();
// app.js — ensure this is exactly in place
io.on("connection", (socket) => {
  console.log("⚡ User connected:", socket.id);

  socket.on("join", ({ userId }) => {
    console.log("👤 [Server] Received join for", userId, "socket:", socket.id);
    socket.userId = userId;
    // join the socket into a room named after the user
    socket.join(userId);
    onlineUsers.set(userId, socket.id);
    console.log(`   Socket ${socket.id} joined user-room ${userId}`);
  });

  socket.on("send-message", ({ toUserId, content, orderId }) => {
    const messagePayload = {
      sender:   socket.userId,
      receiver: toUserId,
      order:    orderId,
      content,
      timestamp: new Date(),
    };
    // broadcast to everyone in that order-room
    io.to(toUserId).emit("receive-message", messagePayload);
    socket.emit("message-sent", messagePayload);
  });

  socket.on("disconnect", () => {
    console.log("⚡ User disconnected:", socket.id);
    // cleanup onlineUsers
    for (const [uid, sid] of onlineUsers) {
      if (sid === socket.id) {
        onlineUsers.delete(uid);
        break;
      }
    }
  });
});

// =================== Middleware & Routes ====================
// 1. Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'development' ? 1000 : 100,
  message: 'Too many requests from this IP',
  standardHeaders: true,
});
app.use(limiter);

// 2. Security Headers
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https://res.cloudinary.com"],
    }
  } : false
}));

// 3. CORS
app.use(cors({
  origin: process.env.CORS_ORIGIN.split(','),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

// Webhook routes (needs to be before JSON parsing)
import webhookRoutes from "./routes/webhook.route.js";
app.use("/api/v1/webhook", webhookRoutes);

// JSON body parser (after webhook)
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(cookieParser());
app.use(mongoSanitize());
app.use(xss());
app.use(express.static("public"));

// Routers
import userRouter from "./routes/user.route.js";
import orderRouter from "./routes/order.route.js";
import gigRouter from "./routes/gig.route.js";
import reviewRouter from "./routes/review.route.js";
import paymentRouter from './routes/checkout.routes.js';
import messageRouter from './routes/message.route.js';
import earningRouter from './routes/earning.routes.js'

app.use("/api/v1/users", userRouter);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1/gigs", gigRouter);
app.use("/api/v1/reviews", reviewRouter);
app.use("/api/v1/checkout", paymentRouter);
app.use("/api/v1/message", messageRouter);
app.use("/api/v1/earning", earningRouter);

// Catch-all 404
app.use("*", (req, _, next) => {
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
});

// Global error handler
app.use(errorHandler);

// Optional: HTTPS enforcement
if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect(`https://${req.headers.host}${req.url}`);
    }
    next();
  });
}

// Export both app and httpServer for use in `index.js` or similar
export { app, httpServer };


