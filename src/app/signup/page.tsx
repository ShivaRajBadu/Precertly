import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getUser } from "@/lib/auth";
import { signup } from "@/app/actions/auth";
import { ActionForm, Submit } from "@/components/action-form";
import { AuthShell } from "@/components/logo";

export const metadata: Metadata = { title: "Start your pilot" };

const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");

const signupBreadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Precertly", "item": "https://www.precertly.site/" },
    { "@type": "ListItem", "position": 2, "name": "Start your 30-day pilot", "item": "https://www.precertly.site/signup" }
  ]
} as const;

export default async function SignupPage() {
  if (await getUser()) redirect("/app");
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(signupBreadcrumb) }}
      />
      <AuthShell
        title="Start your 30-day pilot"
        aside={<ul className="mt-6 space-y-2 text-[#dfe4ff]">
          <li>No credit card for the pilot</li>
          <li>Works alongside any EHR: upload the chart, get the packet</li>
          <li>Built first for orthopedic, spine, pain and wound-care practices</li>
        </ul>}
      >
        <ActionForm action={signup} className="space-y-4">
          <div>
            <label className="label" htmlFor="practice">Practice name</label>
            <input className="input" id="practice" name="practice" required autoComplete="organization" />
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-3">
            <div>
              <label className="label" htmlFor="specialty">Specialty</label>
              <select className="input" id="specialty" name="specialty" defaultValue="orthopedics">
                <option value="orthopedics">Orthopedics</option>
                <option value="spine_pain">Spine and pain</option>
                <option value="wound_care">Wound care</option>
                <option value="imaging">Imaging</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="state">State</label>
              <select className="input" id="state" name="state" defaultValue="TX">
                {STATES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input className="input" id="name" name="name" required autoComplete="name" />
          </div>
          <div>
            <label className="label" htmlFor="email">Work email</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input className="input" id="password" name="password" type="password" required minLength={12} autoComplete="new-password" />
            <p className="muted mt-1">At least 12 characters, with letters and a number.</p>
          </div>
          <fieldset>
            <legend className="label">Are you a clinician who signs prior auth requests?</legend>
            <div className="flex gap-6">
              <label className="flex min-h-11 items-center gap-2"><input type="radio" name="clinician" value="yes" defaultChecked /> Yes</label>
              <label className="flex min-h-11 items-center gap-2"><input type="radio" name="clinician" value="no" /> No, I manage the office</label>
            </div>
          </fieldset>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="baa" className="mt-1 size-4" required />
            <span>On behalf of the practice, I accept the <Link className="text-cobalt underline" href="/legal/baa">Business Associate Agreement</Link>, <Link className="text-cobalt underline" href="/legal/terms">Terms</Link> and <Link className="text-cobalt underline" href="/legal/privacy">Privacy Policy</Link>.</span>
          </label>
          <Submit className="btn-primary w-full" pendingText="Creating your workspace…">Create workspace</Submit>
        </ActionForm>
        <p className="muted mt-6">Already have an account? <Link className="font-semibold text-cobalt underline" href="/login">Sign in</Link></p>
      </AuthShell>
    </>
  );
}
