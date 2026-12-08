import { getTranslations } from "next-intl/server";
import Image from "next/image";
import Link from "next/link";
import MemberPhoto from "./member-photo";

interface RoleViewProps {
  picture: string | null;
  name: string | null;
  title: string | null;
  email: string | null;
  sectionKey?: string | null;
  positionTitle?: string | null;
  biography?: any;
  locale?: string;
  buddyRegions?: { _id: string; name: string | null }[] | null;
  focus?: string | null;
  regionalResponsibility?: string | null;
  responsibilities?: string[] | null;
}

function getBiographyText(biography: any, locale?: string): string | null {
  if (!biography || !Array.isArray(biography)) return null;
  const localeBio = biography.find((item: any) => item._key === (locale || "en"));
  if (localeBio?.value) return localeBio.value;
  const enBio = biography.find((item: any) => item._key === "en");
  if (enBio?.value) return enBio.value;
  const firstBio = biography.find((item: any) => item.value);
  return firstBio?.value || null;
}

export default async function RoleView({ picture, name, title, email, sectionKey, positionTitle, biography, locale, buddyRegions, focus, regionalResponsibility, responsibilities }: RoleViewProps) {
  const t = await getTranslations("role")
  const isVacant = !name;
  const isBureau = sectionKey === "bureau";
  // Per-person title override wins over the position's default label.
  const roleLabel = title || positionTitle || null;

  return (
    <div className="flex flex-col gap-3 text-sm/7">
      {picture && !isVacant ? (
        isBureau ? (
          <MemberPhoto
            picture={picture}
            name={name || ""}
            focus={focus}
            regionalResponsibility={regionalResponsibility}
            responsibilities={responsibilities}
            labels={{
              focus: t("focus"),
              region: t("regional-responsibility"),
              responsibilities: t("key-responsibilities"),
            }}
          />
        ) : (
          <div className="relative aspect-3/4 w-full overflow-hidden rounded-sm outline -outline-offset-1 outline-black/5">
            <Image
              src={picture}
              alt={name || ""}
              fill
              sizes="(max-width: 768px) 50vw, 20vw"
              className="object-cover"
            />
          </div>
        )
      ) : (
        <div className="aspect-3/4 w-full overflow-hidden rounded-sm outline -outline-offset-1 outline-black/5 bg-gray-100 flex items-center justify-center">
          {isVacant ? (
            <span className="text-sm font-medium text-gray-400 uppercase tracking-wide">
              {t("vacant")}
            </span>
          ) : (
            <span className="text-xl text-gray-400">{name?.charAt(0) || ""}</span>
          )}
        </div>
      )}
      <div>
        <p className={isVacant ? "font-semibold text-gray-400 italic" : "font-semibold text-gray-900"}>
          {isVacant ? t("vacant") : name}
        </p>
        {roleLabel && (
          <p className="text-gray-600">{roleLabel}</p>
        )}
        {email && !isVacant && (
          <p className="mt-1">
            <Link
              href={`mailto:${email}`}
              className="font-semibold text-gray-900 underline underline-offset-4"
            >
              {email}
            </Link>
          </p>
        )}
        {isBureau && buddyRegions && buddyRegions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {buddyRegions.map((region) =>
              region.name ? (
                <span
                  key={region._id}
                  className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700"
                >
                  {region.name}
                </span>
              ) : null,
            )}
          </div>
        )}
        {!isVacant && getBiographyText(biography, locale) && (
          <p className="mt-2 text-gray-600 text-xs/5">{getBiographyText(biography, locale)}</p>
        )}
      </div>
    </div>
  );
}
