import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FOCUS_RING } from "@/components/player/controls";

export default function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 items-center gap-2 text-sm font-medium text-white/80 hover:text-white ${FOCUS_RING}`}
    >
      <ArrowLeft size={16} /> {children}
    </Link>
  );
}
