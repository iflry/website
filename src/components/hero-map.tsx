"use client";

import { useEffect, useMemo, useState, type KeyboardEvent, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { merge } from "topojson-client";
import type { Topology, GeometryCollection, Polygon, MultiPolygon } from "topojson-specification";
import type { FeatureCollection } from "geojson";
import { Member } from "@/src/lib/members";

const topologyUrl = "/countries.json";

interface HeroMapProps {
  members: Member[];
  locale: string;
}

/** One dot on the map: all members that share the same city. */
interface CityGroup {
  key: string;
  /** Tooltip title: the member's country name (Catalonia, Senegal, …), falling back to the city. */
  label: string;
  city: string;
  lat: number;
  lng: number;
  members: Member[];
  /** Country code of the first member, used for the link target. */
  country?: string;
}

interface TooltipState {
  group: CityGroup;
  x: number;
  y: number;
}

const EMPTY_LAND: FeatureCollection = { type: "FeatureCollection", features: [] };

const MAP_WIDTH = 800;
const MAP_HEIGHT = 400;

/**
 * Merge every country polygon into a single land silhouette so the map shows
 * no political borders. Merging on shared topology arcs leaves no seams.
 */
function toLandSilhouette(topology: Topology): FeatureCollection {
  const world = topology.objects.world as GeometryCollection;
  // Every country in countries.json is a Polygon or MultiPolygon.
  const geometry = merge(topology, world.geometries as Array<Polygon | MultiPolygon>);
  return {
    type: "FeatureCollection",
    features: [{ type: "Feature", properties: {}, geometry }],
  };
}

function groupByCity(members: Member[]): CityGroup[] {
  const groups = new Map<string, CityGroup>();
  for (const member of members) {
    if (!member.location) continue;
    const { lat, lng } = member.location;
    // Round so tiny coordinate differences for the same city still collapse into one dot.
    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    const existing = groups.get(key);
    if (existing) {
      existing.members.push(member);
    } else {
      groups.set(key, {
        key,
        label: member.countryName || member.city || member.country || "",
        city: member.city || member.countryName || member.country || "",
        lat,
        lng,
        members: [member],
        country: member.country,
      });
    }
  }
  return Array.from(groups.values());
}

function dotRadius(count: number): number {
  // 1 member → 3.5, grows gently so Dakar's nine members don't swamp the map.
  return 3.5 + Math.min(count - 1, 8) * 0.55;
}

export default function HeroMap({ members, locale }: HeroMapProps) {
  const router = useRouter();
  const [land, setLand] = useState<FeatureCollection>(EMPTY_LAND);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(topologyUrl)
      .then((res) => res.json())
      .then((topology: Topology) => {
        if (!cancelled) setLand(toLandSilhouette(topology));
      })
      .catch(() => {
        // Leave the land empty; the dots still render.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const groups = useMemo(() => groupByCity(members), [members]);

  const navigateTo = (group: CityGroup) => {
    if (group.country) {
      router.push(`/${locale}/members/${group.country}`);
    }
  };

  const showTooltip = (group: CityGroup, e: MouseEvent) => {
    setHoveredKey(group.key);
    setTooltip({ group, x: e.clientX, y: e.clientY });
  };

  const moveTooltip = (e: MouseEvent) => {
    setTooltip((current) => (current ? { ...current, x: e.clientX, y: e.clientY } : current));
  };

  const hideTooltip = () => {
    setHoveredKey(null);
    setTooltip(null);
  };

  const onKeyDown = (group: CityGroup) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      navigateTo(group);
    }
  };

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col" onMouseMove={moveTooltip}>
      <ComposableMap
        // A 2:1 canvas matches the wide hero slot far better than the 4:3
        // default, so the map renders larger. Scale and centre were derived by
        // fitting the Equal Earth projection to the land outline (Alaska to New
        // Zealand, Cape Horn to Greenland) with 14px padding; every member city
        // lands inside x 180..728, y 55..343.
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        projectionConfig={{
          scale: 152.7,
          center: [10.64, 6.89],
        }}
        className="block h-full min-h-0 w-full min-w-0 flex-1 max-h-none max-w-none"
        style={{
          width: "100%",
          height: "100%",
          maxWidth: "100%",
          maxHeight: "100%",
        }}
      >
        <Geographies geography={land}>
          {({ geographies }: { geographies: any[] }) =>
            geographies.map((geo: any) => {
              const style = { outline: "none", pointerEvents: "none" as const };
              return (
                <Geography
                  key={geo.rsmKey}
                  geography={geo}
                  fill="rgba(255, 255, 255, 0.14)"
                  stroke="none"
                  style={{ default: style, hover: style, pressed: style }}
                />
              );
            })
          }
        </Geographies>

        {groups.map((group) => {
          const r = dotRadius(group.members.length);
          const isHovered = hoveredKey === group.key;
          const label = `${group.label}: ${group.members.map((m) => m.name).join(", ")}`;
          return (
            <Marker
              key={group.key}
              coordinates={[group.lng, group.lat]}
              onMouseEnter={(e: MouseEvent) => showTooltip(group, e)}
              onMouseLeave={hideTooltip}
              onClick={() => navigateTo(group)}
              onKeyDown={onKeyDown(group)}
              tabIndex={0}
              role="link"
              aria-label={label}
              style={{ default: { cursor: "pointer", outline: "none" } }}
            >
              {/* Soft halo */}
              <circle
                r={r * 2.4}
                fill="rgba(255, 255, 255, 0.18)"
                style={{
                  transition: "r 0.2s ease, fill 0.2s ease",
                  ...(isHovered ? { fill: "rgba(255, 255, 255, 0.3)" } : {}),
                }}
              />
              {/* Dot */}
              <circle
                r={isHovered ? r * 1.25 : r}
                fill="#ffffff"
                stroke="rgba(255, 255, 255, 0.6)"
                strokeWidth={1}
                style={{ transition: "r 0.2s ease" }}
              />
            </Marker>
          );
        })}
      </ComposableMap>

      {tooltip && (
        <div
          className="pointer-events-none fixed z-50 max-w-xs rounded-lg border border-white/15 bg-gray-900/90 px-3 py-2 text-white shadow-lg backdrop-blur-sm"
          style={{ left: `${tooltip.x + 12}px`, top: `${tooltip.y + 12}px` }}
        >
          <div className="text-sm font-semibold">{tooltip.group.label}</div>
          <ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto text-xs text-white/80">
            {tooltip.group.members.map((member) => (
              <li key={member.id}>{member.name}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
