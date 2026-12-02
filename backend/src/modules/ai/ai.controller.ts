import { asyncHandler } from "../../middlewares/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import { ApiResponse } from "../../utils/ApiResponse";
import { prefillFromUrlService, streamChatService } from "./ai.service";
import type { ChatDTO, PrefillDTO } from "./ai.validation";

export const prefill = asyncHandler(async (req, res) => {
  const data = req.validatedBody as PrefillDTO;
  const result = await prefillFromUrlService(data);
  res.status(200).json(new ApiResponse(result, "Prefill generated", req.id));
});

export const chat = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    throw new ApiError(401, "Unauthorized");
  }

  try {
    const data = req.validatedBody as ChatDTO;
    await streamChatService(userId, data, res);
  } catch (err) {
    if (!res.headersSent) {
      throw err;
    }
    res.end();
  }
});
