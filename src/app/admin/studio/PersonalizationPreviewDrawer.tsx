"use client";

import { useState } from "react";
import {
  normalizeCustomizationConfig,
  hasAnyCustomizationInput,
  type ProductCustomizationConfig,
} from "@/config/personalization";
import { CustomizationBuilder } from "../products/CustomizationBuilder";
import { PersonalizeCard } from "@/features/product/PersonalizeCard";

/**
 * PersonalizationPreviewDrawer — lets the admin toggle Photos / Name / Music /
 * Notes inputs for ANY product while watching a live preview of what customers
 * will see on the product page.
 */
export function PersonalizationPreviewDrawer({
  productTitle,
  productSlug,
  isBuiltin,
  initialConfig,
  onSave,
}: {
  productTitle: string;
  productSlug: string;
  isBuiltin: boolean;
  initialConfig: ProductCustomizationConfig;
  onSave: (next: ProductCustomizationConfig) => Promise<void>;
}) {
  const [config, setConfig] = useState<ProductCustomizationConfig>(
    normalizeCustomizationConfig(initialConfig),
  );
  const [sampleName, setSampleName] = useState("");
  const [sampleMusic, setSampleMusic] = useState("");
  const [sampleNotes, setSampleNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const hasInputs = hasAnyCustomizationInput(config);

  async function handleSave() {
    setBusy(true);
    try {
      await onSave(config);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[14px] border border-line bg-surface/70 px-3.5 py-2.5 text-[12.5px] text-plum-muted">
        Configuring{" "}
        <strong className="text-plum">{isBuiltin ? "built-in product" : "store product"}</strong>{" "}
        <span className="font-mono text-[11.5px]">/product/{productSlug}</span>
      </div>

      <CustomizationBuilder value={config} onChange={setConfig} />

      <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
        <h3 className="font-display text-[20px] text-plum">
          Live Customer View Preview
        </h3>
        <span className="rounded-full bg-section px-2.5 py-0.5 text-[11px] font-bold text-brand-dark">
          Updates live
        </span>
      </div>

      {hasInputs ? (
        <div className="rounded-[20px] border border-dashed border-brand/35 bg-surface/50 p-3">
          <PersonalizeCard
            config={config}
            photos={[]}
            onUploadPhotos={() => {}}
            onRemovePhoto={() => {}}
            name={sampleName}
            onNameChange={setSampleName}
            musicText={sampleMusic}
            onMusicTextChange={setSampleMusic}
            onUploadAudio={() => {}}
            onRemoveAudio={() => {}}
            onLedColorChange={() => {}}
            notes={sampleNotes}
            onNotesChange={setSampleNotes}
            onPreview={() => {}}
          />
        </div>
      ) : (
        <div className="rounded-[18px] border border-dashed border-line bg-surface p-6 text-center text-[13.5px] text-plum-muted">
          No customer inputs enabled for <strong>{productTitle}</strong> — shoppers will go
          straight to <strong>Add to Cart</strong> / <strong>Buy It Now</strong>.
        </div>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => void handleSave()}
        className="rounded-full bg-brand px-6 py-2.5 text-[14px] font-bold text-white shadow-soft hover:bg-brand-dark disabled:opacity-50"
      >
        {busy ? "Saving Input Rules…" : "Save Customer Inputs"}
      </button>
    </div>
  );
}
