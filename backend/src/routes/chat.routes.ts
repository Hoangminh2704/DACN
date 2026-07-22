import { Router } from "express";
import { handleUserChat } from "../controllers/chat.controller";
// Import middleware xác thực JWT của bạn nếu cần bảo mật API này
// import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// Endpoint: POST /api/chat
router.post("/", handleUserChat);
// Nếu muốn bắt buộc user đăng nhập mới được chat: router.post('/', authenticateToken, handleUserChat);

export default router;
