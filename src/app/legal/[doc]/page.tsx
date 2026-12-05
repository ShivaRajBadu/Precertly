import { notFound } from "next/navigation";
import { Logo } from "@/components/logo";

// Placeholders only. These documents must be written or reviewed by healthcare counsel before launch.
const DOCS: Record<string, { title: string; points: string[] }> = {
  baa: {
    title: "Business Associate Agreement",
    points: [
      "Precertly acts as a business associate of the practice under HIPAA (45 CFR 164.502(e), 164.504(e)).",
      "Permitted uses: preparing, submitting and tracking prior authorization requests and appeals for the practice.",
      "Safeguards: encryption in transit and at rest, access controls, audit logging, workforce training.",
      "Subcontractors that handle PHI (cloud hosting, AI model provider, fax provider) are bound by their own BAAs.",
      "Breach notification to the practice without unreasonable delay and within 30 days of discovery.",
      "Return or destruction of PHI at termination.",
    ],
  },
  terms: {
    title: "Terms of Service",
    points: [
      "Precertly prepares documents; licensed clinicians at the practice make and attest to every clinical statement.",
      "The practice is responsible for the accuracy of submissions and for confirming payer policy requirements.",
      "The pilot is free.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    points: [
      "Patient information is used only to provide the service to the practice and is never sold or used for advertising.",
      "AI processing runs under a BAA with zero data retention at the model provider.",
      "Database hosting (Neon), document storage and AI processing run under business associate agreements.",
    ],
  },
};

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <Logo />
      <h1 className="mt-8 text-4xl font-extrabold">{d.title}</h1>
      <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Draft summary. The binding agreement is provided for signature during onboarding.</p>
      <ul className="mt-6 list-disc space-y-3 pl-5 text-[17px]">{d.points.map((p) => <li key={p}>{p}</li>)}</ul>
    </main>
  );
}
