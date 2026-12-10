import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import { register, login, me } from '../controllers/authController.js'

const router = Router()

router.post('/register', asyncHandler(register))
router.post('/login', asyncHandler(login))
router.get('/me', authenticate, asyncHandler(me))

export default router