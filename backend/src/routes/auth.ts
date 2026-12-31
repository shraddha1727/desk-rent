import bcrypt from "bcryptjs";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, signToken } from "../lib/auth";
import { ah, HttpError } from "../lib/http";
import { prisma } from "../lib/prisma";
import { publicUser } from "../lib/serialize";

const router = Router();

const signupSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(6),
  role: z.enum(["worker", "host"]),
  phone: z.string().trim().optional(),
});

router.post(
  "/signup",
  ah(async (req, res) => {
    const body = signupSchema.parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: body.email } });
    if (exists) throw new HttpError(409, "An account with this email already exists");
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        role: body.role,
        passwordHash: await bcrypt.hash(body.password, 10),
      },
    });
    const token = signToken({ id: user.id, role: user.role as "worker" | "host", email: user.email });
    res.status(201).json({ token, user: publicUser(user) });
  })
);

const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

router.post(
  "/login",
  ah(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      throw new HttpError(401, "Invalid email or password");
    }
    const token = signToken({ id: user.id, role: user.role as "worker" | "host", email: user.email });
    res.json({ token, user: publicUser(user) });
  })
);

router.get(
  "/me",
  requireAuth,
  ah(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new HttpError(404, "User not found");
    res.json({ user: publicUser(user) });
  })
);

export default router;
