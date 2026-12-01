"use client";

import {
  createConfigFromPreset,
  PERSONALIZATION_PRESETS,
  summarizeCustomizationConfig,
  type ProductCustomizationConfig,
} from "@/config/personalization";

const fieldClasses =
  "rounded-[10px] border border-line bg-white px-3 py-1.5 text-[13px] text-plum outline-none focus:border-brand";

export function CustomizationBuilder({
  value,
  onChange,
}: {
  value: ProductCustomizationConfig;
  onChange: (next: ProductCustomizationConfig) => void;
}) {
  const badges = summarizeCustomizationConfig(value);

  return (
    <div className="flex flex-col gap-3">
      {/* Quick 1-click Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11.5px] font-bold uppercase tracking-wide text-plum-muted">
          Quick presets:
        </span>
        {PERSONALIZATION_PRESETS.map((preset) => {
          const isActive = value.preset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              title={preset.summary}
              onClick={() => onChange(createConfigFromPreset(preset.id))}
              className={`rounded-full border px-3 py-1 text-[12px] font-semibold transition-colors ${
                isActive
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-white text-plum hover:border-brand hover:text-brand"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-[10px] bg-section/70 px-3 py-2 text-[12px]">
        <span className="font-bold text-plum">Customer will see:</span>
        {badges.length > 0 ? (
          badges.map((badge) => (
            <span
              key={badge}
              className="rounded-full border border-line bg-white px-2.5 py-0.5 font-semibold text-brand-dark"
            >
              {badge}
            </span>
          ))
        ) : (
          <span className="font-semibold text-plum-muted">
            No custom inputs (direct Add to Cart)
          </span>
        )}
      </div>

      {/* Individual Input Toggles */}
      <div className="grid gap-3 md:grid-cols-2">
        {/* 1. Photo upload */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
              <input
                type="checkbox"
                checked={value.photo.enabled}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    photo: {
                      ...value.photo,
                      enabled: e.target.checked,
                      required: e.target.checked ? value.photo.required : false,
                    },
                  })
                }
              />
              Photo Upload
            </label>
            {value.photo.enabled ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={value.photo.required}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      photo: { ...value.photo, required: e.target.checked },
                    })
                  }
                />
                Required
              </label>
            ) : null}
          </div>

          {value.photo.enabled ? (
            <div className="flex flex-col gap-2 border-t border-line/60 pt-2">
              <div className="flex items-center gap-2">
                <label className="text-[12px] font-semibold text-plum-muted">
                  Max photos (1–20):
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={value.photo.maxFiles}
                  onChange={(e) => {
                    const num = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                    onChange({
                      ...value,
                      preset: "custom",
                      photo: { ...value.photo, maxFiles: num },
                    });
                  }}
                  className={`${fieldClasses} w-20`}
                />
              </div>
              <input
                type="text"
                value={value.photo.label}
                maxLength={80}
                placeholder="Prompt label (e.g. Upload your photos)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    photo: { ...value.photo, label: e.target.value },
                  })
                }
                className={fieldClasses}
              />
              <input
                type="text"
                value={value.photo.hint}
                maxLength={120}
                placeholder="Helper tip (e.g. Clear portrait recommended)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    photo: { ...value.photo, hint: e.target.value },
                  })
                }
                className={fieldClasses}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Disabled — e.g. for Name Bracelets or ready-made items.
            </p>
          )}
        </div>

        {/* 2. Name / Text input */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
              <input
                type="checkbox"
                checked={value.text.enabled}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    text: {
                      ...value.text,
                      enabled: e.target.checked,
                      required: e.target.checked ? value.text.required : false,
                    },
                  })
                }
              />
              Name / Engraved Text
            </label>
            {value.text.enabled ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={value.text.required}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      text: { ...value.text, required: e.target.checked },
                    })
                  }
                />
                Required
              </label>
            ) : null}
          </div>

          {value.text.enabled ? (
            <div className="flex flex-col gap-2 border-t border-line/60 pt-2">
              <div className="flex items-center gap-2">
                <label className="text-[12px] font-semibold text-plum-muted">
                  Max characters:
                </label>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={value.text.maxLength}
                  onChange={(e) => {
                    const num = Math.max(5, Math.min(200, Number(e.target.value) || 24));
                    onChange({
                      ...value,
                      preset: "custom",
                      text: { ...value.text, maxLength: num },
                    });
                  }}
                  className={`${fieldClasses} w-20`}
                />
              </div>
              <input
                type="text"
                value={value.text.label}
                maxLength={80}
                placeholder="Label (e.g. Name to engrave)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    text: { ...value.text, label: e.target.value },
                  })
                }
                className={fieldClasses}
              />
              <input
                type="text"
                value={value.text.placeholder}
                maxLength={100}
                placeholder="Example placeholder"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    text: { ...value.text, placeholder: e.target.value },
                  })
                }
                className={fieldClasses}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Disabled — customer will not be asked for engraving or custom text.
            </p>
          )}
        </div>

        {/* 3. Music / Song choice */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
              <input
                type="checkbox"
                checked={value.music.enabled}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    music: {
                      ...value.music,
                      enabled: e.target.checked,
                      required: e.target.checked ? value.music.required : false,
                    },
                  })
                }
              />
              Music / Song / Audio
            </label>
            {value.music.enabled ? (
              <label className="flex cursor-pointer items-center gap-1.5 text-[12px] font-semibold text-brand-dark">
                <input
                  type="checkbox"
                  checked={value.music.required}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      music: { ...value.music, required: e.target.checked },
                    })
                  }
                />
                Required
              </label>
            ) : null}
          </div>

          {value.music.enabled ? (
            <div className="flex flex-col gap-2 border-t border-line/60 pt-2">
              <label className="flex cursor-pointer items-center gap-2 text-[12px] font-semibold text-plum">
                <input
                  type="checkbox"
                  checked={value.music.allowAudioUpload}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      preset: "custom",
                      music: { ...value.music, allowAudioUpload: e.target.checked },
                    })
                  }
                />
                Also allow audio / voice file upload (MP3 / M4A / WAV)
              </label>
              <input
                type="text"
                value={value.music.label}
                maxLength={80}
                placeholder="Label (e.g. Song name or Spotify link)"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    music: { ...value.music, label: e.target.value },
                  })
                }
                className={fieldClasses}
              />
              <input
                type="text"
                value={value.music.placeholder}
                maxLength={100}
                placeholder="Example placeholder"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    music: { ...value.music, placeholder: e.target.value },
                  })
                }
                className={fieldClasses}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Enable for Spotify plaques, musical frames, or voice-note keepsakes.
            </p>
          )}
        </div>

        {/* 4. Notes */}
        <div className="flex flex-col gap-2 rounded-[12px] border border-line bg-white p-3">
          <label className="flex cursor-pointer items-center gap-2 text-[13.5px] font-bold text-plum">
            <input
              type="checkbox"
              checked={value.notes.enabled}
              onChange={(e) =>
                onChange({
                  ...value,
                  preset: "custom",
                  notes: { ...value.notes, enabled: e.target.checked },
                })
              }
            />
            Special Layout / Gift Notes (optional box)
          </label>
          {value.notes.enabled ? (
            <div className="border-t border-line/60 pt-2">
              <input
                type="text"
                value={value.notes.label}
                maxLength={80}
                placeholder="Notes field label"
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "custom",
                    notes: { ...value.notes, label: e.target.value },
                  })
                }
                className={`${fieldClasses} w-full`}
              />
            </div>
          ) : (
            <p className="text-[12px] text-plum-muted">
              Disabled — keeps the form clean with no extra notes box.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
