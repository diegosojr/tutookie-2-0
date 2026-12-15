import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import { rateLimit } from '../middlewares/rateLimit.js'
import { register, login, me, changePassword } from '../controllers/authController.js'

const router = Router()

const registerLimit = rateLimit({
  max: 10,
  minutes: 60,
  message: 'Muitos cadastros seguidos. Tente de novo mais tarde.',
})

router.post('/register', registerLimit, asyncHandler(register))
router.post('/login', asyncHandler(login))
router.get('/me', authenticate, asyncHandler(me))
router.put('/senha', authenticate, asyncHandler(changePassword))

export default router