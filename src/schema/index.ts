import { z } from "zod";

const text = z.string().trim().min(1);

export const factStatuses = ["verified", "manufacturer", "user", "assumption", "needed"] as const;
export const factStatusSchema = z.enum(factStatuses);
export type FactStatus = z.infer<typeof factStatusSchema>;

/**
 * A specification with its evidence. An unknown is stored as null and "needed",
 * so a guess can never look like a specification.
 */
export const factSchema = <T extends z.ZodType>(value: T) =>
  z
    .strictObject({
      value: value.nullable(),
      status: factStatusSchema,
      sourceIds: z.array(text),
      note: text.optional(),
    })
    .superRefine((fact: { value?: unknown; status: FactStatus; sourceIds: string[] }, ctx) => {
      if (fact.status === "needed" && fact.value !== null) {
        ctx.addIssue({ code: "custom", message: 'A "needed" fact must have a null value' });
      }
      if (fact.status !== "needed" && fact.value === null) {
        ctx.addIssue({ code: "custom", message: `A "${fact.status}" fact must have a value` });
      }
      if ((fact.status === "verified" || fact.status === "manufacturer") && fact.sourceIds.length === 0) {
        ctx.addIssue({ code: "custom", message: `A "${fact.status}" fact must name a source` });
      }
    });

const textFact = factSchema(text);
const listFact = factSchema(z.array(text).min(1));
export type TextFact = z.infer<typeof textFact>;
export type ListFact = z.infer<typeof listFact>;

export const sourceSchema = z.strictObject({
  id: text,
  title: text,
  publisher: text,
  url: z.url({ protocol: /^https$/ }),
  edition: text.optional(),
  page: text.optional(),
  checkedOn: z.iso.date(),
  kind: z.enum(["official", "specialist", "general"]),
  note: text.optional(),
});
export type Source = z.infer<typeof sourceSchema>;

export const severities = ["critical", "warning", "caution"] as const;
export type Severity = (typeof severities)[number];

export const warningSchema = z.strictObject({
  id: text,
  topic: z.enum(["power", "static", "cleaning", "disassembly", "battery"]),
  severity: z.enum(severities),
  action: text,
  why: text,
  damage: text,
  saferAlternative: text,
});
export type Warning = z.infer<typeof warningSchema>;

export const procedureSchema = z
  .strictObject({
    scope: z.enum(["general", "model-specific"]),
    appliesTo: z.array(text).optional(),
    steps: z.array(z.strictObject({ text, sourceIds: z.array(text), critical: z.boolean() })).min(1),
  })
  .superRefine((procedure, ctx) => {
    if (procedure.scope !== "model-specific") return;
    if (!procedure.appliesTo?.length) {
      ctx.addIssue({ code: "custom", message: "A model-specific procedure must name what it applies to" });
    }
    procedure.steps.forEach((step, index) => {
      if (step.sourceIds.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["steps", index],
          message: "Every model-specific step must name a source",
        });
      }
    });
  });

export const componentSchema = z.strictObject({
  id: text,
  name: text,
  illustrationId: text,
  location: textFact,
  purpose: text,
  howItWorks: text,
  dustSigns: z.array(text).min(1),
  cleaning: procedureSchema,
  tools: z.array(text),
  warnings: z.array(warningSchema).min(1),
  modelNotes: z.array(textFact),
  sourceIds: z.array(text),
  status: factStatusSchema,
});

export const missionSchema = z.strictObject({
  id: text,
  title: text,
  level: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  difficulty: z.enum(["easy", "medium", "hard"]),
  objective: text,
  minutes: z.number().int().positive(),
  tools: z.array(text),
  prerequisites: z.array(text),
  procedure: procedureSchema,
  visualIds: z.array(text),
  warnings: z.array(warningSchema).min(1),
  commonMistakes: z.array(text).min(1),
  quiz: z
    .array(
      z
        .strictObject({
          prompt: text,
          choices: z.array(text).min(2),
          answer: z.number().int().nonnegative(),
          explanation: text,
          critical: z.boolean(),
        })
        .refine((question) => question.answer < question.choices.length, "The answer must be one of the choices"),
    )
    .min(1),
  checklist: z.array(text).min(1),
  xp: z.number().int().positive(),
});

export const specKeys = [
  "cpu",
  "gpu",
  "ram",
  "storage",
  "motherboard",
  "cooling",
  "fans",
  "heatPipes",
  "battery",
  "display",
  "keyboard",
  "trackpad",
  "ports",
  "wireless",
] as const;
export type SpecKey = (typeof specKeys)[number];

export const blueprintSchema = z.strictObject({
  id: text,
  manufacturer: textFact,
  model: textFact,
  machineTypes: listFact,
  generation: textFact,
  specs: z.record(z.enum(specKeys), textFact),
  layout: z.array(
    z.strictObject({
      view: z.enum(["exterior", "bottom", "internal"]),
      diagramId: text,
      hotspots: z.array(
        z.strictObject({
          componentId: text,
          x: z.number().min(0).max(100),
          y: z.number().min(0).max(100),
        }),
      ),
      status: factStatusSchema,
      sourceIds: z.array(text),
    }),
  ),
  components: z.array(componentSchema),
  serviceability: z.array(textFact).min(1),
  cleaningRequirements: z.array(textFact).min(1),
  documentation: z.array(text),
});
export type Blueprint = z.infer<typeof blueprintSchema>;

export const contentSchema = z.strictObject({
  sources: z.array(sourceSchema),
  safetyRules: z.array(warningSchema).min(1),
  blueprints: z.array(blueprintSchema).min(1),
  missions: z.array(missionSchema),
});
export type Content = z.infer<typeof contentSchema>;

const productKey = /\b[A-Z0-9]{5}(?:-[A-Z0-9]{5}){4}\b/i;
const ownerText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Use ${max} characters or fewer`)
    .refine((value) => !productKey.test(value), "This looks like a Windows product key. Do not store it here.");

/** A laptop the user owns. It is stored only in this browser. */
export const ownedLaptopSchema = z.strictObject({
  id: text,
  blueprintId: z.string().nullable(),
  nickname: ownerText(60).min(1, "Enter a name for this laptop"),
  manufacturer: ownerText(60).min(1, "Enter the manufacturer"),
  model: ownerText(80).min(1, "Enter the model, or the product family if that is all you know"),
  productNumber: ownerText(60),
  serialNumber: ownerText(60),
  specs: z.partialRecord(z.enum(specKeys), ownerText(120).min(1)),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type OwnedLaptop = z.infer<typeof ownedLaptopSchema>;
export type LaptopDraft = Omit<OwnedLaptop, "id" | "createdAt" | "updatedAt">;
export const laptopDraftSchema = ownedLaptopSchema.omit({ id: true, createdAt: true, updatedAt: true });
