import { Router, Request, Response } from 'express';
import path from 'path';
const router: Router = Router();
import { staticRateLimiter } from '../../middlewares/ratelimit.js';
import { frontendRoot } from '../../app.js';
import { Env } from '@aiostreams/core';

export default router;

router.get('/', staticRateLimiter, (req: Request, res: Response) => {
  if (!Env.SERVE_FRONTEND) {
    res.status(404).json({ error: 'Frontend not served by this instance' });
    return;
  }
  res.sendFile(path.join(frontendRoot, 'index.html'));
});
