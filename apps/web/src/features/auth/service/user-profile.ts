import { prisma } from "@haru/db";

export async function userProfileExists(id: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  });

  return user !== null;
}

export async function findUserIdByEmail(email: string): Promise<string | null> {
  const user = await prisma.user.findFirst({
    where: { email, deletedAt: null },
    select: { id: true },
  });

  return user?.id ?? null;
}
