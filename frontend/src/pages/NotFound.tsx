import { ArrowLeft } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";

export function NotFound() {
  return (
    <div className="container grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="font-mono text-sm text-brand">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-white">This page does not exist</h1>
        <p className="mt-2 text-slate-400">The link may be old. Everything on this site starts from the home page.</p>
        <ButtonLink to="/" className="mt-6">
          <ArrowLeft className="h-4 w-4" /> Back home
        </ButtonLink>
      </div>
    </div>
  );
}
