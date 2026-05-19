import { Router } from "express";
import { handleUserChat } from "../controllers/chat.controller";

const router = Router();

router.post("/", handleUserChat);
// Enable auth if required: router.post('/', authenticateToken, handleUserChat);

export default router;
