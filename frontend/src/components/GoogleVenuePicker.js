
"use client";

import { useEffect, useRef, useState } from "react";

let googleMapsPromise = null;

function loadGoogleMaps(apiKey) {
  if (window.google?.maps?.importLibrary) {
    return Promise.resolve(window.google.maps);
  }

  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(
      'script[data-google-maps="true"]'
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        resolve(window.google.maps);
      });

      existingScript.addEventListener("error", reject);
      return;
    }

    const script = document.createElement("script");

    script.src =
      `https://maps.googleapis.com/maps/api/js?key=${apiKey}&v=weekly&libraries=places`;

    script.async = true;
    script.defer = true;
    script.dataset.googleMaps = "true";

    script.onload = () => resolve(window.google.maps);
    script.onerror = () =>
      reject(new Error("Google Maps gagal dimuat. Periksa API Key."));

    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export default function GoogleVenuePicker({ onSelect, initialVenue = "" }) {
  const containerRef = useRef(null);

  const [selectedVenue, setSelectedVenue] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || !containerRef.current) return;

    let autocomplete;
    let active = true;

    async function initialize() {
      try {
        setLoading(true);
        setError("");

        const maps = await loadGoogleMaps(apiKey);
        const { PlaceAutocompleteElement } =
          await maps.importLibrary("places");

        if (!active || !containerRef.current) return;

        autocomplete = new PlaceAutocompleteElement();

        autocomplete.placeholder = "Cari nama stadion atau gedung...";
        autocomplete.includedRegionCodes = ["id"];

        autocomplete.style.width = "100%";

        autocomplete.addEventListener(
          "gmp-select",
          async (event) => {
            try {
              setLoading(true);
              setError("");

              const place = event.placePrediction.toPlace();

              await place.fetchFields({
                fields: [
                  "displayName",
                  "formattedAddress",
                  "location",
                  "photos",
                  "id",
                ],
              });

              if (!active) return;

              const latitude = place.location?.lat();
              const longitude = place.location?.lng();

              const photo = place.photos?.[0];

              const photoUrl = photo
                ? photo.getURI({ maxWidth: 1200 })
                : "";

              const venueData = {
                name: place.displayName || "",
                address: place.formattedAddress || "",
                latitude: latitude ?? "",
                longitude: longitude ?? "",
                place_id: place.id || "",
                photo_url: photoUrl,
                photo_attributions:
                  photo?.authorAttributions?.map((item) => ({
                    displayName: item.displayName,
                    uri: item.uri,
                    photoUri: item.photoUri,
                  })) || [],
              };

              setSelectedVenue(venueData);

              if (onSelect) {
                onSelect(venueData);
              }
            } catch (err) {
              console.error("Gagal mengambil detail venue:", err);
              setError("Gagal mengambil detail lokasi. Coba pilih lagi.");
            } finally {
              setLoading(false);
            }
          }
        );

        containerRef.current.replaceChildren(autocomplete);
      } catch (err) {
        console.error("Google Maps error:", err);
        setError(
          "Google Maps belum berhasil dimuat. Periksa API Key dan pengaturan API."
        );
      } finally {
        setLoading(false);
      }
    }

    initialize();

    return () => {
      active = false;
      if (containerRef.current) {
        containerRef.current.replaceChildren();
      }
    };
  }, [apiKey, onSelect]);

  if (!apiKey) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
            <span className="text-xl">📍</span>
          </div>

          <div>
            <h3 className="font-semibold text-gray-900">
              Pencarian Lokasi Google Maps
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Fitur akan aktif setelah Google Maps API Key dipasang.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-gray-200 bg-white p-3">
        <label className="mb-2 block text-sm font-semibold text-gray-700">
          Cari Venue
        </label>

        <div
          ref={containerRef}
          className="min-h-12 w-full"
        />

        {loading && (
          <p className="mt-2 text-xs text-blue-600">
            Memuat informasi lokasi...
          </p>
        )}

        {error && (
          <p className="mt-2 text-sm text-red-500">{error}</p>
        )}
      </div>

      {selectedVenue && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {selectedVenue.photo_url ? (
            <img
              src={selectedVenue.photo_url}
              alt={selectedVenue.name}
              className="h-56 w-full object-cover"
            />
          ) : (
            <div className="flex h-40 items-center justify-center bg-gray-100 text-sm text-gray-500">
              Foto venue belum tersedia
            </div>
          )}

          <div className="space-y-3 p-4">
            <div>
              <h3 className="font-bold text-gray-900">
                {selectedVenue.name}
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                {selectedVenue.address}
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200">
              <iframe
                title="Peta lokasi venue"
                src={
                  `https://www.google.com/maps?q=${selectedVenue.latitude},${selectedVenue.longitude}&output=embed`
                }
                width="100%"
                height="240"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="block"
              />
            </div>

            <a
              href={
                `https://www.google.com/maps/search/?api=1&query=${selectedVenue.latitude},${selectedVenue.longitude}`
              }
              target="_blank"
              rel="noreferrer"
              className="inline-flex text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Buka di Google Maps ↗
            </a>

            {selectedVenue.photo_attributions.length > 0 && (
              <div className="text-xs text-gray-400">
                Foto oleh{" "}
                {selectedVenue.photo_attributions.map((item) => (
                  <a
                    key={item.displayName}
                    href={item.uri || "#"}
                    target="_blank"
                    rel="noreferrer"
                    className="underline"
                  >
                    {item.displayName}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
