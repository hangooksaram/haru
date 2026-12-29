import Image from "next/image";
import { redirect } from "next/navigation";

import { VerifyEmailForm } from "@/features/auth/components/VerifyEmailForm";

type Props = {
  searchParams: Promise<{
    email?: string;
    next?: string;
    pending?: string;
  }>;
};

export default async function VerifyEmailPage({ searchParams }: Props) {
  const { email, next, pending } = await searchParams;

  if (!email) redirect("/signup");

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-8 px-6 py-20">
      <div className="flex items-center justify-center gap-2 text-2xl font-black tracking-tight">
        <Image src="/icon.svg" alt="" width={28} height={28} />
        haru<span className="text-brand">.</span>
      </div>
      <VerifyEmailForm
        email={email}
        next={next}
        isPendingResignup={pending === "1"}
      />
    </div>
  );
}
