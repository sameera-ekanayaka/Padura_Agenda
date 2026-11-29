import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminBackstageClient from "@/components/AdminBackstageClient";
import { verifyAdminRouteKey } from "@/lib/adminPin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Backstage Control — Padura 2026",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function SecretBackstagePage({
  params,
}: {
  params: Promise<{ secret: string }>;
}) {
  const { secret } = await params;

  if (!verifyAdminRouteKey(secret)) {
    notFound();
  }

  return <AdminBackstageClient />;
}
