import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { content, findBlueprint } from "../content";
import { specLabels } from "../laptop-facts";
import { laptopDraftSchema, specKeys, type LaptopDraft, type OwnedLaptop, type SpecKey } from "../schema";
import { addLaptop, updateLaptop, useLaptop } from "../storage/laptops";
import { LoadingPage, Page, StorageFailedPage } from "../ui/Page";
import { NotFound } from "./NotFound";

const blueprintNames: Record<string, string> = Object.fromEntries(
  content.blueprints.map((blueprint) => [
    blueprint.id,
    blueprint.model.value
      ? `${blueprint.manufacturer.value} ${blueprint.model.value}`
      : `${blueprint.manufacturer.value}, exact model unknown`,
  ]),
);

interface FieldProps {
  name: string;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  required?: boolean;
  onChange: (value: string) => void;
}

function Field({ name, label, hint, value, error, required, onChange }: FieldProps) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ");
  return (
    <div className="field">
      <label htmlFor={name}>
        {label}
        {required && <span className="quiet"> (required)</span>}
      </label>
      {hint && (
        <p id={`${name}-hint`} className="quiet">
          {hint}
        </p>
      )}
      <input
        id={name}
        name={name}
        value={value}
        autoComplete="off"
        aria-required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={`${name}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function LaptopEditor({ laptop }: { laptop?: OwnedLaptop }) {
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<LaptopDraft>({
    blueprintId: laptop?.blueprintId ?? null,
    nickname: laptop?.nickname ?? "",
    manufacturer: laptop?.manufacturer ?? "",
    model: laptop?.model ?? "",
    productNumber: laptop?.productNumber ?? "",
    serialNumber: laptop?.serialNumber ?? "",
    specs: laptop?.specs ?? {},
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveState, setSaveState] = useState<"idle" | "saving" | "failed">("idle");

  type TextKey = "nickname" | "manufacturer" | "model" | "productNumber" | "serialNumber";
  const textField = (key: TextKey) => ({
    name: key,
    value: draft[key],
    error: errors[key],
    onChange: (value: string) => setDraft((current) => ({ ...current, [key]: value })),
  });
  const specField = (key: SpecKey) => ({
    name: `specs.${key}`,
    label: specLabels[key],
    value: draft.specs[key] ?? "",
    error: errors[`specs.${key}`],
    onChange: (value: string) => setDraft((current) => ({ ...current, specs: { ...current.specs, [key]: value } })),
  });

  const chooseBlueprint = (id: string) => {
    const blueprint = findBlueprint(id);
    setDraft((current) => ({
      ...current,
      blueprintId: blueprint?.id ?? null,
      // Fill empty fields only, so a choice never overwrites what was typed.
      manufacturer: current.manufacturer || (blueprint?.manufacturer.value ?? ""),
      model: current.model || (blueprint?.model.value ?? ""),
    }));
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (saveState === "saving") return;
    const filled = Object.entries(draft.specs).filter(([, value]) => value.trim() !== "");
    const parsed = laptopDraftSchema.safeParse({ ...draft, specs: Object.fromEntries(filled) });
    if (!parsed.success) {
      const found: Record<string, string> = {};
      for (const issue of parsed.error.issues) found[issue.path.join(".")] ??= issue.message;
      setErrors(found);
      const firstInvalid = [...(form.current?.elements ?? [])].find(
        (element) => element instanceof HTMLInputElement && found[element.name],
      );
      if (firstInvalid instanceof HTMLElement) firstInvalid.focus();
      return;
    }
    setErrors({});
    setSaveState("saving");
    try {
      let id = laptop?.id;
      if (id) await updateLaptop(id, parsed.data);
      else id = await addLaptop(parsed.data);
      navigate(`/laptops/${id}`);
    } catch {
      setSaveState("failed");
    }
  };

  return (
    <Page title={laptop ? `Edit ${laptop.nickname}` : "Add a laptop"}>
      <form ref={form} className="stack form" noValidate onSubmit={save}>
        <div className="field">
          <label htmlFor="blueprintId">Documentation to use</label>
          <p id="blueprintId-hint" className="quiet">
            Choose a model only if it matches yours exactly.
          </p>
          <select
            id="blueprintId"
            aria-describedby="blueprintId-hint"
            value={draft.blueprintId ?? ""}
            onChange={(event) => chooseBlueprint(event.target.value)}
          >
            <option value="">Another laptop, not documented yet</option>
            {content.blueprints.map((blueprint) => (
              <option key={blueprint.id} value={blueprint.id}>
                {blueprintNames[blueprint.id]}
              </option>
            ))}
          </select>
        </div>
        <Field {...textField("nickname")} label="Name for this laptop" required />
        <Field {...textField("manufacturer")} label="Manufacturer" required />
        <Field {...textField("model")} label="Model" required />
        <Field {...textField("productNumber")} label="Product number" />
        <Field
          {...textField("serialNumber")}
          label="Serial number"
          hint="Optional. It stays in this browser and is hidden on the laptop's page."
        />
        <fieldset>
          <legend>Specifications</legend>
          <p className="quiet">Leave a field empty if you are not sure.</p>
          <div className="field-grid">
            {specKeys.map((key) => (
              <Field key={key} {...specField(key)} />
            ))}
          </div>
        </fieldset>
        {saveState === "failed" && (
          <p role="alert" className="field-error">
            The laptop was not saved. Check that this browser allows storage and has free space, then try again.
          </p>
        )}
        <div className="row">
          <button type="submit" className="button">
            Save laptop
          </button>
          <Link className="button plain" to={laptop ? `/laptops/${laptop.id}` : "/laptops"}>
            Cancel
          </Link>
        </div>
      </form>
    </Page>
  );
}

export const NewLaptop = () => <LaptopEditor />;

export function EditLaptop() {
  const { id = "" } = useParams();
  const result = useLaptop(id);
  if (result.state === "loading") return <LoadingPage />;
  if (result.state === "failed") return <StorageFailedPage />;
  if (!result.data) return <NotFound />;
  return <LaptopEditor key={id} laptop={result.data} />;
}
