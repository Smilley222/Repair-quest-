# Safety content

General rules live in `src/content/safety-rules.ts`. Each one states the action to avoid, why it is dangerous, the possible damage and the safer alternative.

| Severity | Use it for |
| --- | --- |
| Critical | Injury, electrical hazard, fire or serious equipment damage |
| Warning | High risk of component damage |
| Caution | Minor damage or an incorrect procedure |

- Severity always shows an icon and a word, never colour alone.
- The heading "WHAT NOT TO DO" is fixed in `src/ui/WarningCard.tsx`.
- Components and missions without a warning fail the build.
- Manufacturers disagree on alcohol mixes and vacuums, so cleaning advice belongs in each blueprint.
- If a procedure is not documented for the exact model, say so and stop. Do not adapt another model's steps.

The general rules follow the project brief and common practice. They have not been reviewed by a qualified technician.
