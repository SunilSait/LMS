import { NextResponse } from "next/server";
import { getAllServicesHealth } from "@/lib/env";

export async function GET() {
  const services = await getAllServicesHealth();
  const configuredCount = services.filter((s) => s.configured).length;
  return NextResponse.json({
    ok: true,
    runtime: "cloudflare-workers-vinext",
    configuredCount,
    totalServices: services.length,
    services: services.map(({ id, name, configured, mode, missingEnv }) => ({
      id,
      name,
      configured,
      mode,
      missingEnv,
    })),
  });
}
