import { AccessPanel } from "@/components/AccessPanel";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  const safeNext = typeof next === "string" && /^\/(?![\\/])/.test(next) ? next : "/dashboard";

  return <AccessPanel mode="login" nextPath={safeNext} />;
}
