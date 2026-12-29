import type { WorkspaceRequest } from "@dendronhq/common-all";
import { ExpressUtils } from "@dendronhq/common-server";
import { type Request, type Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { getLogger } from "../core.js";
import { ConfigController } from "../modules/config.js";

const router = Router();
const L = getLogger();
const ctx = "config";

router.get(
  "/get",
  asyncHandler(async (req: Request, res: Response) => {
    L.info({ ctx, msg: "get:enter" });
    const resp = await ConfigController.instance().get(
      req.query as WorkspaceRequest,
    );
    L.info({ ctx, msg: "get:ext", resp });
    ExpressUtils.setResponse(res, resp);
  }),
);

export { router as configRouter };
