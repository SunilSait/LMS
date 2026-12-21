import Link from "next/link";
import { AlertCircle, CheckCircle2, Cloud } from "lucide-react";
import { getAllServicesHealth } from "@/lib/env";

export default async function IntegrationsPage() {
  const services = await getAllServicesHealth();
  const liveCount = services.filter((s) => s.configured).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/admin" className="text-xs font-semibold text-[#406B58] hover:text-[#1B4332]">
            &larr; Back to Admin Console
          </Link>
          <h1 className="font-display mt-2 text-4xl font-semibold text-[#1C211E]">
            Live Service Connections ({liveCount}/{services.length})
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#4E5650]">
            Real-time status for every integration in your MAGTAN stack. Secret values are never shown — only whether each key or Cloudflare R2 binding is present.
          </p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {services.map((service) => (
          <div key={service.id} className="academic-card rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C211E]">
                  {service.name}
                </h2>
                <p className="mt-1 text-xs text-[#4E5650]">{service.purpose}</p>
              </div>
              {service.configured ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E7EFEA] px-2.5 py-1 text-[11px] font-semibold text-[#1B4332]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {service.mode === "binding" ? "R2 Bound" : "Configured"}
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F6EFE2] px-2.5 py-1 text-[11px] font-semibold text-[#82561F]">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Keys Needed
                </span>
              )}
            </div>

            {service.missingEnv.length > 0 && (
              <div className="mt-4 rounded-xl border border-[#E4DDD0] bg-[#FAF8F3] p-3">
                <div className="text-[11px] font-semibold text-[#5A625C] uppercase">
                  Missing Variables / Bindings
                </div>
                <ul className="mt-1.5 flex flex-wrap gap-1.5">
                  {service.missingEnv.map((envName) => (
                    <li
                      key={envName}
                      className="font-mono-code rounded bg-white px-2 py-0.5 text-[11px] text-[#7A271A] border border-[#E6C7C2]"
                    >
                      {envName}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-3 text-xs text-[#5A625C]">{service.notes}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#143225] bg-[#1B4332] p-6 text-[#FAF8F3] shadow-lg">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Cloud className="h-4 w-4 text-[#C8E0D4]" />
          Production Secret Upload on Cloudflare Workers
        </div>
        <pre className="font-mono-code mt-3 overflow-x-auto rounded-xl bg-[#133124] p-4 text-xs leading-relaxed text-[#E7EFEA]">
{`cp .env.example .env.local          # fill keys for local dev
npm run dev                         # run vinext + workerd locally
cf auth login                       # sign in to Cloudflare CLI
cf deploy --secrets-file .env.prod  # deploy Worker + upload secrets + provision R2`}
        </pre>
      </div>
    </div>
  );
}
