"use client";

import Image from "next/image";
import { useState } from "react";

interface MemberPhotoProps {
  picture: string;
  name: string;
  focus?: string | null;
  regionalResponsibility?: string | null;
  responsibilities?: string[] | null;
  labels: { focus: string; region: string; responsibilities: string };
}

export default function MemberPhoto({
  picture,
  name,
  focus,
  regionalResponsibility,
  responsibilities,
  labels,
}: MemberPhotoProps) {
  const [open, setOpen] = useState(false);
  const hasResponsibilities = !!(responsibilities && responsibilities.length > 0);
  const hasDetail = !!focus || !!regionalResponsibility || hasResponsibilities;

  if (!hasDetail) {
    return (
      <div className="relative aspect-3/4 w-full overflow-hidden rounded-sm outline -outline-offset-1 outline-black/5">
        <Image
          src={picture}
          alt={name}
          fill
          sizes="(max-width: 768px) 50vw, 20vw"
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="group relative aspect-3/4 w-full cursor-pointer overflow-hidden rounded-sm outline -outline-offset-1 outline-black/5"
      onClick={() => setOpen((prev) => !prev)}
      role="button"
      tabIndex={0}
      aria-expanded={open}
      aria-label={`${name} — ${labels.responsibilities}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setOpen((prev) => !prev);
        }
      }}
    >
      <Image
        src={picture}
        alt={name}
        fill
        sizes="(max-width: 768px) 50vw, 20vw"
        className="object-cover"
      />

      {/* Hint badge, hidden once the overlay is showing */}
      <span
        className={`absolute right-2 bottom-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-xs font-semibold text-white transition-opacity duration-200 group-hover:opacity-0 ${
          open ? "opacity-0" : "opacity-100"
        }`}
        aria-hidden="true"
      >
        i
      </span>

      <div
        className={`absolute inset-0 flex flex-col gap-3 overflow-y-auto bg-white/95 p-4 text-left text-xs/5 text-gray-700 backdrop-blur-sm transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {focus && (
          <div>
            <p className="font-semibold text-gray-900">{labels.focus}</p>
            <p>{focus}</p>
          </div>
        )}
        {regionalResponsibility && (
          <div>
            <p className="font-semibold text-gray-900">{labels.region}</p>
            <p>{regionalResponsibility}</p>
          </div>
        )}
        {hasResponsibilities && (
          <div>
            <p className="font-semibold text-gray-900">{labels.responsibilities}</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {responsibilities!.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
