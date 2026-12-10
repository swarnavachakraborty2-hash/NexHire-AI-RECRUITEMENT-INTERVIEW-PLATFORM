import express from "express";
import ttsControllers from "../controllers/tts.controller.js";

const route = express.Router();

route.post("/synthesize", ttsControllers.synthesizeQuestion)

export default route