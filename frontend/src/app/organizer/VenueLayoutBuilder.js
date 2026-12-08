
"use client";

import { useEffect, useState } from "react";
import {
  RotateCcw,
  LayoutGrid,
  Move,
  Plus,
  Minus,
  Armchair,
  Users,
  Info,
} from "lucide-react";

const templates = [
  {
    id: "rectangle",
    name: "Rectangular",
    description: "Hall, lapangan, dan venue persegi panjang",
  },
  {
    id: "oval",
    name: "Oval Stadium",
    description: "Stadion atau arena berbentuk oval",
  },
  {
    id: "circle",
    name: "Circular",
    description: "Arena berbentuk lingkaran",
  },
  {
    id: "u-shape",
    name: "U-Shape",
    description: "Panggung dengan area penonton berbentuk U",
  },
  {
    id: "center",
    name: "360° Center Stage",
    description: "Panggung berada di tengah venue",
  },
  {
    id: "runway",
    name: "Stage + Runway",
    description: "Panggung utama dengan runway",
  },
];

const colors = ["#D4AF37", "#8B5CF6", "#38BDF8"];

const defaultStage = {
  x: 40,
  y: 5,
  w: 20,
  h: 10,
};

const createZones = (count, template) => {
  const names = ["VVIP", "VIP", "REGULAR"];

  if (template === "circle" || template === "center") {
    return Array.from({ length: count }, (_, index) => ({
      id: index + 1,
      name: names[index],
      color: colors[index],
      type: "seating",
      shape: "ring",
      ring: index,
    }));
  }

  const layouts = {
    1: [
      { x: 12, y: 25, w: 76, h: 60 },
    ],
    2: [
      { x: 15, y: 20, w: 70, h: 30 },
      { x: 15, y: 55, w: 70, h: 30 },
    ],
    3: [
      { x: 15, y: 17, w: 70, h: 22 },
      { x: 15, y: 42, w: 70, h: 22 },
      { x: 15, y: 67, w: 70, h: 22 },
    ],
  };

  return layouts[count].map((position, index) => ({
    id: index + 1,
    name: names[index],
    color: colors[index],
    type: "standing",
    ...position,
  }));
};

export default function VenueLayoutBuilder({
  onChange,
  initialValue,
}) {
  const [template, setTemplate] = useState(
    initialValue?.template || "rectangle"
  );

  const [zoneCount, setZoneCount] = useState(
    initialValue?.zoneCount || 3
  );

  const [stage, setStage] = useState(
    initialValue?.stage || defaultStage
  );

  const [zones, setZones] = useState(
    initialValue?.zones ||
      createZones(
        initialValue?.zoneCount || 3,
        initialValue?.template || "rectangle"
      )
  );

  const [selected, setSelected] = useState(null);

  const emitChange = (next) => {
    onChange?.({
      template: next.template,
      zoneCount: next.zoneCount,
      stage: next.stage,
      zones: next.zones,
    });
  };

  useEffect(() => {
    emitChange({
      template,
      zoneCount,
      stage,
      zones,
    });
  }, [template, zoneCount, stage, zones]);

  const changeTemplate = (value) => {
    setTemplate(value);
    setZones(createZones(zoneCount, value));
    setSelected(null);
  };

  const changeZoneCount = (count) => {
    setZoneCount(count);
    setZones(createZones(count, template));
    setSelected(null);
  };

  const updateZone = (id, key, value) => {
    setZones((previous) =>
      previous.map((zone) =>
        zone.id === id
          ? { ...zone, [key]: value }
          : zone
      )
    );
  };

  const updateStage = (key, value) => {
    setStage((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const resetLayout = () => {
    setTemplate("rectangle");
    setZoneCount(3);
    setStage(defaultStage);
    setZones(createZones(3, "rectangle"));
    setSelected(null);
  };

  const handleDrag = (event, item, type) => {
    if (item.ring !== undefined) return;

    event.preventDefault();
    event.stopPropagation();

    const svg = event.currentTarget.closest("svg");
    const rect = svg.getBoundingClientRect();

    const startX = event.clientX;
    const startY = event.clientY;

    const originalX = item.x;
    const originalY = item.y;

    const move = (moveEvent) => {
      const dx =
        ((moveEvent.clientX - startX) / rect.width) * 100;

      const dy =
        ((moveEvent.clientY - startY) / rect.height) * 100;

      const nextX = Math.max(
        0,
        Math.min(100 - item.w, originalX + dx)
      );

      const nextY = Math.max(
        0,
        Math.min(100 - item.h, originalY + dy)
      );

      if (type === "stage") {
        setStage((previous) => ({
          ...previous,
          x: nextX,
          y: nextY,
        }));
      } else {
        setZones((previous) =>
          previous.map((zone) =>
            zone.id === item.id
              ? { ...zone, x: nextX, y: nextY }
              : zone
          )
        );
      }
    };

    const stop = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
  };

  const renderZones = () => {
    if (template === "circle" || template === "center") {
      const radii = [39, 29, 19];

      return zones
        .slice()
        .reverse()
        .map((zone) => {
          const radius = radii[zone.ring] || 15;

          return (
            <circle
              key={zone.id}
              cx="50"
              cy="50"
              r={radius}
              fill={zone.color}
              fillOpacity=".18"
              stroke={zone.color}
              strokeWidth=".8"
              onClick={() => setSelected(zone.id)}
              className="cursor-pointer"
            />
          );
        });
    }

    return zones.map((zone) => (
      <g
        key={zone.id}
        onPointerDown={(event) => {
          setSelected(zone.id);
          handleDrag(event, zone, "zone");
        }}
        className="cursor-move"
      >
        <rect
          x={zone.x}
          y={zone.y}
          width={zone.w}
          height={zone.h}
          rx={template === "oval" ? 8 : 2}
          fill={zone.color}
          fillOpacity=".23"
          stroke={zone.color}
          strokeWidth={selected === zone.id ? 1.5 : 0.7}
        />

        <text
          x={zone.x + zone.w / 2}
          y={zone.y + zone.h / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize="3.5"
          fontWeight="bold"
          fill={zone.color}
          pointerEvents="none"
        >
          {zone.name}
        </text>
      </g>
    ));
  };

  return (
    <div className="space-y-6 rounded-2xl border border-white/10 bg-[#17151D] p-5 text-white md:p-6">
      {/* HEADER */}

      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            Venue Layout Builder
          </h2>

          <p className="mt-1 text-xs text-white/45">
            Atur bentuk venue dan pembagian area konser.
          </p>
        </div>

        <button
          type="button"
          onClick={resetLayout}
          className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/60 hover:bg-white/5"
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </div>

      {/* VENUE TEMPLATE */}

      <div>
        <h3 className="mb-3 text-sm font-semibold">
          1. Pilih Bentuk Venue
        </h3>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => changeTemplate(item.id)}
              className={`rounded-xl border p-3 text-left transition ${
                template === item.id
                  ? "border-[#D4AF37] bg-[#D4AF37]/10"
                  : "border-white/10 bg-white/[.02] hover:bg-white/[.05]"
              }`}
            >
              <p
                className={`text-sm font-bold ${
                  template === item.id
                    ? "text-[#D4AF37]"
                    : "text-white"
                }`}
              >
                {item.name}
              </p>

              <p className="mt-1 text-[11px] leading-relaxed text-white/40">
                {item.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* JUMLAH ZONA */}

      <div className="rounded-xl border border-white/10 bg-white/[.025] p-4">
        <h3 className="text-sm font-semibold">
          2. Jumlah Kategori / Zona
        </h3>

        <p className="mt-1 text-xs text-white/40">
          Pilih jumlah kategori tiket yang akan dibuat.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-3">
          {[1, 2, 3].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => changeZoneCount(count)}
              className={`rounded-xl border py-4 transition ${
                zoneCount === count
                  ? "border-[#D4AF37] bg-[#D4AF37]/10 text-[#D4AF37]"
                  : "border-white/10 text-white/60 hover:bg-white/5"
              }`}
            >
              <p className="text-2xl font-black">{count}</p>
              <p className="mt-1 text-[10px]">
                {count === 1
                  ? "Satu Zona"
                  : `${count} Zona`}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* PREVIEW */}

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#101016] p-3">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">
              3. Denah Venue
            </h3>

            <p className="mt-1 text-[10px] text-white/40">
              Geser panggung dan area untuk menyesuaikan denah.
            </p>
          </div>

          <Move size={15} className="text-white/40" />
        </div>

        <svg
          viewBox="0 0 100 100"
          className="mx-auto block w-full max-w-[520px] touch-none"
          style={{ aspectRatio: "1/1" }}
        >
          <defs>
            <pattern
              id="venue-grid"
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 5 0 L 0 0 0 5"
                fill="none"
                stroke="#ffffff"
                strokeOpacity=".06"
                strokeWidth=".2"
              />
            </pattern>
          </defs>

          <rect
            width="100"
            height="100"
            fill="url(#venue-grid)"
          />

          {/* VENUE BORDER */}

          {template === "rectangle" && (
            <rect
              x="4"
              y="4"
              width="92"
              height="92"
              rx="4"
              fill="#22202A"
              stroke="#ffffff"
              strokeOpacity=".2"
            />
          )}

          {template === "oval" && (
            <ellipse
              cx="50"
              cy="50"
              rx="46"
              ry="43"
              fill="#22202A"
              stroke="#ffffff"
              strokeOpacity=".2"
            />
          )}

          {template === "circle" && (
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="#22202A"
              stroke="#ffffff"
              strokeOpacity=".2"
            />
          )}

          {template === "u-shape" && (
            <path
              d="M8 8 H92 V92 H8 Z M22 22 V72 H78 V22"
              fill="#22202A"
              fillRule="evenodd"
              stroke="#ffffff"
              strokeOpacity=".2"
            />
          )}

          {template === "center" && (
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="#22202A"
              stroke="#ffffff"
              strokeOpacity=".2"
            />
          )}

          {template === "runway" && (
            <rect
              x="7"
              y="4"
              width="86"
              height="92"
              rx="8"
              fill="#22202A"
              stroke="#ffffff"
              strokeOpacity=".2"
            />
          )}

          {/* ZONES */}

          {renderZones()}

          {/* CENTER STAGE */}

          {template === "center" && (
            <>
              <circle
                cx="50"
                cy="50"
                r="10"
                fill="#D4AF37"
                fillOpacity=".95"
              />
              <text
                x="50"
                y="50"
                fontSize="3"
                fill="#17151D"
                textAnchor="middle"
                dominantBaseline="middle"
                fontWeight="bold"
              >
                STAGE
              </text>
            </>
          )}

          {/* RUNWAY */}

          {template === "runway" && (
            <rect
              x="46"
              y="15"
              width="8"
              height="42"
              fill="#D4AF37"
              fillOpacity=".55"
            />
          )}

          {/* STAGE */}

          {template !== "center" && (
            <g
              onPointerDown={(event) =>
                handleDrag(event, stage, "stage")
              }
              className="cursor-move"
            >
              <rect
                x={stage.x}
                y={stage.y}
                width={stage.w}
                height={stage.h}
                rx="2"
                fill="#D4AF37"
              />

              <text
                x={stage.x + stage.w / 2}
                y={stage.y + stage.h / 2}
                fill="#17151D"
                fontSize="3.5"
                fontWeight="bold"
                textAnchor="middle"
                dominantBaseline="middle"
                pointerEvents="none"
              >
                STAGE
              </text>
            </g>
          )}
        </svg>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[10px] text-white/45">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#D4AF37]" />
            Stage
          </span>

          {zones.map((zone) => (
            <span
              key={zone.id}
              className="flex items-center gap-1.5"
            >
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ background: zone.color }}
              />
              {zone.name}
            </span>
          ))}
        </div>
      </div>

      {/* ZONE SETTINGS */}

      <div className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold">
            4. Pengaturan Area
          </h3>

          <p className="mt-1 text-xs text-white/40">
            Tentukan nama zona dan jenis area. Harga serta kuota
            diatur nanti pada halaman Kelola Tiket.
          </p>
        </div>

        {zones.map((zone) => (
          <div
            key={zone.id}
            className="rounded-xl border border-white/10 bg-white/[.025] p-4"
          >
            <div className="mb-4 flex items-center gap-3">
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: zone.color }}
              />

              <input
                value={zone.name}
                onChange={(event) =>
                  updateZone(
                    zone.id,
                    "name",
                    event.target.value
                  )
                }
                className="w-full bg-transparent text-sm font-bold text-white outline-none"
                placeholder="Nama zona"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() =>
                  updateZone(zone.id, "type", "seating")
                }
                className={`flex items-center gap-3 rounded-lg border p-3 text-left ${
                  zone.type === "seating"
                    ? "border-[#D4AF37]/60 bg-[#D4AF37]/10"
                    : "border-white/10"
                }`}
              >
                <Armchair
                  size={19}
                  className={
                    zone.type === "seating"
                      ? "text-[#D4AF37]"
                      : "text-white/40"
                  }
                />

                <span>
                  <span className="block text-xs font-bold">
                    Seating
                  </span>
                  <span className="mt-1 block text-[10px] text-white/40">
                    Kursi bernomor
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  updateZone(zone.id, "type", "standing")
                }
                className={`flex items-center gap-3 rounded-lg border p-3 text-left ${
                  zone.type === "standing"
                    ? "border-[#D4AF37]/60 bg-[#D4AF37]/10"
                    : "border-white/10"
                }`}
              >
                <Users
                  size={19}
                  className={
                    zone.type === "standing"
                      ? "text-[#D4AF37]"
                      : "text-white/40"
                  }
                />

                <span>
                  <span className="block text-xs font-bold">
                    Standing
                  </span>
                  <span className="mt-1 block text-[10px] text-white/40">
                    Area berdiri
                  </span>
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* INFORMATION */}

      <div className="flex gap-2 rounded-lg bg-white/[.035] p-3 text-xs leading-relaxed text-white/45">
        <Info size={15} className="mt-0.5 shrink-0" />
        <p>
          Denah ini merupakan rancangan awal venue. Nama zona dan
          jenis area akan diteruskan ke halaman Kelola Tiket.
          Customer nantinya menggunakan denah ini saat pemesanan.
        </p>
      </div>
    </div>
  );
}
