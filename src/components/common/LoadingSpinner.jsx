import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({
  label = 'Loading...',
  fullPage = false,
}) {
  if (fullPage) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 py-12">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
        <p className="text-sm text-slate-600">{label}</p>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2 text-sm text-slate-600">
      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
      <span>{label}</span>
    </div>
  );
}
