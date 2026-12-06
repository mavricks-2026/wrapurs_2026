"use client";

import {
  isChoiceFieldType,
  isMediaFieldType,
  type CustomizationField,
} from "@/config/personalization";
import { FieldLabelRow } from "./FieldLabelRow";
import { ScalarFieldInput } from "./ScalarFields";
import { ChoiceFieldInput } from "./ChoiceFields";
import { MediaOrCompositeInput } from "./MediaAndCanvasFields";

export function DynamicFieldRenderer({
  field,
  value,
  onChange,
}: {
  field: CustomizationField;
  value: string;
  onChange: (next: string) => void;
}) {
  const renderInput = () => {
    if (
      isChoiceFieldType(field.type) ||
      field.type === "checkbox" ||
      field.type === "toggle" ||
      field.type === "color_picker"
    ) {
      return <ChoiceFieldInput field={field} value={value} onChange={onChange} />;
    }
    if (isMediaFieldType(field.type) || field.type === "repeatable_group") {
      return <MediaOrCompositeInput field={field} value={value} onChange={onChange} />;
    }
    return <ScalarFieldInput field={field} value={value} onChange={onChange} />;
  };

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabelRow field={field} htmlFor={`dyn-${field.id}`} />
      {renderInput()}
    </div>
  );
}
