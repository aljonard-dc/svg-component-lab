# AGENTS.md

## Project purpose

This repository contains **SVG to React**, a web-based converter that transforms uploaded SVG files into reusable, typed React components.

The application must provide a polished drag-and-drop interface inspired by the supplied upload UI reference. It supports:

- `.svg` files for full conversion into React/TypeScript components.
- `.png` files only when useful as a visual reference or preview.
- Copying generated component code.
- Downloading generated output as `.tsx` files.
- Clear validation, conversion, success, preview-only, and error states.

PNG files must never be presented as if they were losslessly converted to SVG. Raster-to-vector tracing is outside the initial scope unless the user explicitly requests it later.

---

## Core product rules

1. SVG is the primary supported conversion format.
2. PNG is preview-only unless a future raster-tracing feature is explicitly requested.
3. Uploaded files are processed in memory and must not be permanently stored by default.
4. The application does not require authentication, a database, or cloud file storage for the MVP.
5. The generated React component must preserve the source SVG's appearance and geometry.
6. Generated output must be valid TypeScript and JSX.
7. Generated components must support standard SVG props, `className`, and an optional numeric `size` prop.
8. Conversion failures must be shown clearly and must never silently produce incomplete output.
9. Never claim that a task is complete when validation or the production build fails.

---

## Required technology stack

Use the existing project configuration and prefer the following stack:

- Next.js 16
- App Router
- React Server Components by default
- Client Components only for browser interaction and local state
- TypeScript with strict typing
- Tailwind CSS v4
- ESLint
- Yarn as the only package manager
- Motion for subtle UI transitions when useful
- Lucide React for interface icons
- `clsx` and `tailwind-merge` for class composition
- `react-dropzone` for drag-and-drop file handling when installed or when adding it is approved by the task
- `@svgr/core` and its official plugins for SVG-to-React conversion
- Prettier for generated code formatting
- Zod for shared runtime validation when installed or needed

Do not introduce a second UI framework, styling system, state-management library, or icon library without a clear requirement.

Use Lucide React for new interface icons. Do not mix Lucide and React Icons in the same feature unless an icon is genuinely unavailable in Lucide.

Do not use Embla Carousel for this converter UI unless the user later requests a carousel feature.

---

## Package manager and command policy

Yarn is mandatory.

Allowed examples:

```bash
yarn
yarn dev
yarn lint
yarn build
yarn add <package>
yarn add -D <package>
yarn remove <package>
yarn dlx <command>
```

Do not use:

```bash
npm
npx
pnpm
bun
```

The original project may have been initialized with `npx create-next-app`, but all work inside the created repository must use Yarn.

Never create or commit `package-lock.json`, `pnpm-lock.yaml`, or `bun.lockb`. Preserve and update `yarn.lock` when dependencies change.

Before installing a dependency:

1. Inspect `package.json`.
2. Confirm that an existing dependency cannot solve the requirement cleanly.
3. Use `yarn add` or `yarn add -D`.
4. Avoid unnecessary packages.

---

## Mandatory completion command

After implementing or modifying code, always run:

```bash
yarn lint
yarn build
```

`yarn build` is mandatory and must be the final validation command after linting and any relevant tests.

A task is not complete until `yarn build` succeeds.

When the build fails:

1. Read the complete error.
2. Fix errors caused by the current changes.
3. Run `yarn build` again.
4. If the failure is caused by an unrelated pre-existing issue, report the exact issue honestly and do not claim success.

Do not omit the build because a change appears small.

---

## Working rules for coding agents

Before editing:

1. Read this file completely.
2. Inspect `package.json`, `tsconfig.json`, `next.config.*`, `eslint.config.*`, `app/globals.css`, and the files directly related to the task.
3. Understand the existing architecture and conventions before adding new ones.
4. Search for reusable components, utilities, types, and patterns before creating duplicates.

While editing:

- Preserve unrelated user changes.
- Keep the change set focused on the requested task.
- Do not perform broad refactors unless they are necessary.
- Do not delete or rename existing files without a clear reason.
- Do not use destructive Git commands.
- Do not expose secrets, environment variables, file contents, or internal paths to the browser.
- Do not suppress TypeScript or ESLint errors with unsafe workarounds.
- Do not use `any` unless there is no reasonable typed alternative and the reason is documented.
- Do not leave commented-out implementations, placeholder logic, or fake data in production code unless explicitly requested.
- Do not use fake upload percentages. Show a real status or an indeterminate conversion state instead.

After editing:

1. Review the changed files for correctness and consistency.
2. Run relevant tests when available.
3. Run `yarn lint`.
4. Run `yarn build` last.
5. Report the files changed, the implemented behavior, and the validation commands that ran.

---

## Recommended project structure

Follow the existing repository first. When the related folders do not yet exist, prefer this structure:

```text
app/
├── api/
│   └── convert/
│       └── route.ts
├── globals.css
├── layout.tsx
└── page.tsx

components/
├── converter/
│   ├── code-preview.tsx
│   ├── conversion-options.tsx
│   ├── conversion-result.tsx
│   ├── converter-workspace.tsx
│   ├── file-dropzone.tsx
│   ├── file-list-item.tsx
│   └── file-list.tsx
├── icons/
└── ui/

lib/
├── converter/
│   ├── component-name.ts
│   ├── convert-svg.ts
│   ├── sanitize-svg.ts
│   └── validate-file.ts
└── utils.ts

types/
└── converter.ts

public/
└── svg/
```

Folder responsibilities:

- `app/`: routes, layouts, metadata, and server entry points.
- `app/api/convert/route.ts`: secure server-side SVG conversion endpoint.
- `components/converter/`: feature-specific converter UI.
- `components/ui/`: small reusable presentational primitives.
- `components/icons/`: checked-in SVG React components, examples, or repo-local conversion output.
- `lib/converter/`: framework-independent conversion and validation logic.
- `types/`: shared domain types.
- `public/svg/`: optional repository-local source SVG fixtures or files awaiting direct conversion.

Do not create index barrel files automatically for every folder. Add them only when they improve imports without creating circular dependencies.

---

## Next.js architecture rules

Use a server-first architecture.

- Keep `app/page.tsx` as a Server Component when possible.
- Move drag-and-drop state, browser file APIs, clipboard actions, download actions, and previews into focused Client Components.
- Add `"use client"` only to the smallest component that needs it.
- Keep SVG transformation and sanitization on the server.
- Use Route Handlers for conversion requests.
- Avoid putting Node-only conversion libraries into the client bundle.
- Do not use Server Actions for raw multipart conversion unless they provide a clear benefit over a Route Handler.
- Avoid unnecessary context providers.
- Use local reducer/state for the upload queue unless global state is genuinely needed.

Do not use `dangerouslySetInnerHTML` to preview an untrusted SVG.

For a source preview, prefer a validated Blob URL or a safe `<img>` rendering path. Revoke every created object URL when the file is removed or the component unmounts.

---

## Upload interface requirements

The main converter UI should visually follow the supplied upload reference while remaining original, responsive, and accessible.

Required visual direction:

- A centered, restrained workspace with a neutral page background.
- A bordered outer card with comfortable spacing.
- A large dashed drop area.
- A simple upload icon.
- A clear title such as `Choose an SVG or drag and drop it here`.
- Supporting text that says only SVG and applicable PNG files are supported.
- A visible `Browse files` button.
- Uploaded files shown as individual rounded list cards.
- File icon or preview, filename, size, status, and remove action.
- Clear states for ready, converting, completed, failed, and PNG preview-only.
- A progress treatment only when it reflects a real operation; otherwise use an indeterminate conversion indicator.

Do not mention JPEG, PDF, MP4, or unsupported formats anywhere in the UI.

Recommended status labels:

- `Ready`
- `Validating…`
- `Converting…`
- `Completed`
- `Failed`
- `Preview only`

Recommended behavior:

- Support drag and drop and keyboard-accessible file browsing.
- Support multiple files when the current task includes batch conversion.
- Allow removal of each queued file.
- Prevent accidental duplicate queue entries or distinguish them predictably.
- Allow retry after a failed conversion.
- Disable conversion actions while the specific file is processing.
- Preserve completed results while another file converts.
- Provide clear empty, loading, success, and error states.

Do not show a delete icon inside a hover-only control. All essential actions must remain keyboard accessible.

---

## Supported file rules

### SVG

Accepted extension:

```text
.svg
```

Expected MIME types may include:

```text
image/svg+xml
text/xml
application/xml
```

MIME type alone is not sufficient. Validate the extension and inspect the content safely.

The uploaded text must contain a valid root `<svg>` element after optional XML declarations and comments.

### PNG

Accepted extension:

```text
.png
```

Expected MIME type:

```text
image/png
```

PNG behavior:

- Preview the image.
- Display its dimensions when available.
- Mark it as `Preview only`.
- Do not send it through the SVG conversion endpoint.
- Do not generate a fake React SVG component from it.
- Do not embed its base64 data into generated output unless explicitly requested.

### Limits

Use centralized constants for file limits. Unless the existing project specifies different limits, use sensible defaults such as:

- Maximum 5 MB per SVG.
- Maximum 10 MB per PNG preview.
- Maximum 20 queued files per batch.

The UI and server must enforce compatible limits. The server remains the source of truth for SVG validation.

Return actionable errors, for example:

- `Only SVG and PNG files are supported.`
- `PNG files are available for preview only.`
- `The SVG file is larger than 5 MB.`
- `The uploaded file does not contain a valid SVG root element.`
- `This SVG contains unsupported or unsafe content.`
- `The component name is invalid.`

---

## Upload queue data model

Prefer a discriminated, strongly typed model similar to:

```ts
export type ConverterFileStatus =
  | "ready"
  | "validating"
  | "converting"
  | "completed"
  | "failed"
  | "preview-only";

export type ConverterFileKind = "svg" | "png";

export interface ConverterFileItem {
  id: string;
  file: File;
  kind: ConverterFileKind;
  status: ConverterFileStatus;
  componentName?: string;
  code?: string;
  previewUrl?: string;
  error?: string;
}
```

Use stable generated IDs rather than array indexes as React keys.

Object URLs must not be persisted, serialized, or sent to the server.

---

## SVG conversion behavior

Use a deterministic conversion pipeline.

Recommended flow:

1. Validate the request and filename.
2. Read the SVG source as text with a strict size limit.
3. Sanitize unsafe XML and SVG content.
4. Derive or validate the React component name.
5. Transform SVG markup into JSX using SVGR.
6. Apply the project-specific component template.
7. Format the generated TypeScript using Prettier.
8. Validate that a non-empty component was produced.
9. Return structured JSON.

Do not silently alter geometry or remove required definitions.

Preserve when present:

- `viewBox`
- Paths and path data
- Groups
- Transforms
- Gradients
- Masks
- Clip paths
- Filters when safe
- Opacity
- Stroke width
- Stroke line caps and joins
- Fill rules and clip rules
- Accessible title or description elements when intentionally supplied

Remove when unnecessary or unsafe:

- XML declarations
- Generator comments
- Editor metadata
- Scripts
- Inline event handlers such as `onclick` and `onload`
- Unsafe external resource references
- JavaScript URLs
- Untrusted HTML inside `foreignObject`
- Remote images or links that are not explicitly supported

Treat `foreignObject` as unsupported by default for uploaded content.

Preserve internal fragment references such as `url(#gradient-id)` after ensuring the referenced ID exists inside the same SVG.

---

## SVG color handling

Do not blindly replace every color.

For monochrome icon SVGs:

- Replace the primary fixed `fill` and/or `stroke` color with `currentColor`.
- Preserve `fill="none"`.
- Preserve opacity values.
- Ensure the result can be styled through CSS `color` or Tailwind text-color classes.

For multicolor artwork, logos, illustrations, or SVGs with gradients:

- Preserve intentional colors by default.
- Preserve gradients and color stops.
- Do not flatten the artwork into a single `currentColor` unless the user explicitly chooses a monochrome option.

When color intent is ambiguous, prioritize visual fidelity over forced theming.

---

## Generated component contract

Generated components must be valid `.tsx` files and follow this shape unless an existing source convention clearly requires a compatible variation:

```tsx
import type { SVGProps } from "react";

const CompetenceCraft = ({
  size,
  className,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    {...(size ? { width: size, height: size } : {})}
    viewBox="0 0 48 48"
    className={className}
    fill="none"
    {...props}
  >
    <path fill="currentColor" d="..." />
  </svg>
);

export default CompetenceCraft;
```

Required rules:

- Use a type-only import for `SVGProps`.
- Do not import the React default export.
- Do not use `React.FC`.
- Accept `SVGProps<SVGSVGElement>`.
- Add `size?: number`.
- Destructure `size`, `className`, and `...props`.
- Apply width and height only when `size` is provided.
- Preserve the original `viewBox`.
- Pass `className` to the root `<svg>`.
- Spread remaining props onto the root `<svg>`.
- Use a default export.
- Use semicolons and double quotes.
- Format output with Prettier.

If the source has no `viewBox` but includes valid numeric width and height:

1. Derive `viewBox="0 0 width height"` when safe.
2. Preserve the original aspect ratio.
3. Return a clear error when a reliable viewBox cannot be determined.

Do not leave fixed root `width` and `height` values when the generated component uses the optional `size` prop, unless preserving them is necessary for correctness and the reason is explicit.

---

## JSX attribute conversion rules

Convert SVG/XML attributes into valid React JSX attributes.

Common mappings include:

```text
class            -> className
fill-rule        -> fillRule
clip-rule        -> clipRule
stroke-width     -> strokeWidth
stroke-linecap   -> strokeLinecap
stroke-linejoin  -> strokeLinejoin
stroke-miterlimit -> strokeMiterlimit
stop-color       -> stopColor
stop-opacity     -> stopOpacity
flood-color      -> floodColor
flood-opacity    -> floodOpacity
color-interpolation-filters -> colorInterpolationFilters
xlink:href       -> xlinkHref or href when safely supported
xml:space        -> xmlSpace
tabindex         -> tabIndex
```

Do not manually maintain a partial mapping when SVGR already handles the attribute correctly. Add post-processing only for project-specific output requirements.

Remove unsupported event attributes instead of converting them into executable React handlers.

---

## Component and file naming conventions

### Generated SVG components

Use PascalCase for both the generated filename and exported component:

```text
competence-craft.svg -> CompetenceCraft.tsx -> CompetenceCraft
arrow-left.svg       -> ArrowLeft.tsx       -> ArrowLeft
```

Naming algorithm:

1. Remove the file extension.
2. Normalize accented characters when possible.
3. Split on spaces, underscores, hyphens, dots, and other non-alphanumeric separators.
4. Convert segments to PascalCase.
5. Remove unsupported characters.
6. Prefix `Icon` when the result starts with a number.
7. Use `SvgIcon` when no valid name remains.
8. Add `Icon` when the result conflicts with a reserved word or built-in JSX name.
9. Resolve duplicates deterministically using numeric suffixes such as `IconName2` and `IconName3`.

Allow the user to edit the component name before conversion when that feature exists.

Validate editable component names with a rule equivalent to:

```ts
/^[A-Z][A-Za-z0-9]*$/;
```

### Application source files

Use kebab-case for general application files:

```text
converter-workspace.tsx
file-dropzone.tsx
convert-svg.ts
validate-file.ts
```

Use PascalCase for React component identifiers and types:

```ts
ConverterWorkspace;
FileDropzone;
ConversionResult;
ConverterFileItem;
```

Use camelCase for variables and functions:

```ts
convertSvg;
validateFile;
componentName;
```

Use uppercase snake case for true constants:

```ts
MAX_SVG_FILE_SIZE;
MAX_QUEUE_FILES;
SUPPORTED_FILE_TYPES;
```

---

## Repository-local SVG conversion tasks

When the user asks the agent to convert SVG files already inside the repository:

1. Read source files from `public/svg` unless the user specifies another folder.
2. Convert each `.svg` into a typed React component.
3. Write generated files to `components/icons` unless the user specifies another folder.
4. Use PascalCase filenames and exports.
5. Preserve the visual result.
6. Apply `currentColor` only according to the color-handling rules above.
7. Do not overwrite an existing component silently.
8. Compare names before writing and resolve collisions predictably.
9. Format every generated file.
10. Run `yarn lint` and `yarn build` after conversion.

Do not convert PNG fixtures into React SVG components.

---

## Conversion API contract

Prefer a Route Handler at:

```text
POST /api/convert
```

The endpoint should accept one SVG per request for predictable error handling, even when the UI submits several requests concurrently with a safe concurrency limit.

A successful response should follow a consistent structure such as:

```ts
interface ConvertSvgSuccessResponse {
  success: true;
  data: {
    originalName: string;
    componentName: string;
    filename: string;
    code: string;
  };
}
```

An error response should follow a structure such as:

```ts
interface ConvertSvgErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}
```

Use appropriate status codes:

- `200` for successful conversion.
- `400` for malformed requests or invalid component names.
- `413` for files that exceed the limit.
- `415` for unsupported media types.
- `422` for SVG content that cannot be safely converted.
- `500` only for unexpected server failures.

Do not send stack traces or internal exception details to the client.

---

## Security requirements

Uploaded SVG is untrusted input.

Required protections:

- Enforce file-size limits before expensive parsing.
- Validate the root element.
- Reject scripts and event-handler attributes.
- Reject JavaScript URLs.
- Reject unsupported external references.
- Reject or remove `foreignObject` by default.
- Avoid entity expansion and unsafe XML parser behavior.
- Avoid network requests during parsing or optimization.
- Keep the conversion process deterministic.
- Do not execute source content.
- Do not render raw source using `dangerouslySetInnerHTML`.
- Do not persist uploads unless explicitly requested.
- Do not log full SVG source in production.
- Return safe, user-facing errors.

If SVGO plugins are configured, review them carefully. Do not enable aggressive cleanup that changes the artwork unexpectedly.

---

## UI and design standards

Build a modern, professional, minimal interface.

### Layout

- Use a readable maximum width.
- Maintain comfortable spacing.
- Keep the upload card visually focused.
- Make the result area easy to scan.
- Use a responsive one-column layout on smaller screens.
- Use a split preview/code layout only when enough width is available.

### Visual hierarchy

- Clear page heading and supporting description.
- Distinct dropzone.
- File status visible without relying only on color.
- Primary conversion action clearly distinguished.
- Secondary actions such as copy, download, retry, and remove kept visually quieter.

### Styling

- Use Tailwind CSS v4 utilities and project tokens.
- Prefer subtle borders, restrained shadows, and neutral surfaces.
- Use consistent border radii.
- Avoid excessive gradients, glass effects, and decorative animation.
- Keep motion short and purposeful.
- Respect `prefers-reduced-motion`.

### Responsive behavior

- Avoid fixed widths that overflow on mobile.
- Allow filenames to truncate gracefully.
- Keep buttons at least touch-friendly in size.
- Stack code and preview panels on narrow screens.
- Ensure long generated code scrolls inside its own container.

---

## Accessibility requirements

The converter must be operable by keyboard and understandable by assistive technology.

Required practices:

- Use a real `<input type="file">`.
- Associate visible instructions with the input.
- Make the dropzone keyboard accessible.
- Provide visible focus styles.
- Use buttons for actions, not clickable `<div>` elements.
- Add accessible labels to icon-only buttons.
- Announce conversion status changes with an appropriate live region.
- Do not rely on color alone for success or error states.
- Maintain sufficient contrast.
- Preserve semantic heading order.
- Use `aria-busy` where appropriate.
- Mark decorative icons as hidden from assistive technology.
- Respect reduced-motion preferences.

For generated decorative icon components, do not force a title. Consumers must be able to provide accessibility props such as `aria-label`, `role`, or `aria-hidden` through `SVGProps`.

---

## Clipboard and download behavior

### Copy

- Use the Clipboard API from a Client Component.
- Show a clear success state such as `Copied`.
- Restore the original label after a short delay.
- Handle permission or browser failures gracefully.

### Download

- Generate a `.tsx` Blob from the completed code.
- Use the generated PascalCase filename.
- Trigger download only after a user action.
- Revoke the download object URL after use.
- Use UTF-8 text.

Do not create server-side files merely to support a one-file browser download.

---

## Error handling rules

Every async operation must expose a clear error state.

Do not swallow errors.

For server code:

- Validate inputs before transformation.
- Catch known conversion and validation errors.
- Map them to stable error codes.
- Log only safe diagnostic context.
- Return generic messages for unknown failures.

For client code:

- Keep errors associated with the relevant file item.
- Allow retry when safe.
- Preserve other completed results.
- Avoid clearing the entire queue because one file failed.
- Avoid displaying raw server stack traces.

Use error boundaries only when they add value. They do not replace local request error handling.

---

## Performance requirements

- Keep Node-only SVG transformation packages out of client bundles.
- Avoid reading the same file repeatedly.
- Limit batch-conversion concurrency.
- Clean up Blob URLs.
- Avoid re-rendering the entire queue for one status update when practical.
- Memoize only when profiling or component structure justifies it.
- Do not optimize prematurely with unnecessary abstractions.
- Keep the initial client bundle focused on the converter interface.

For large generated code:

- Render it inside a scrollable code area.
- Avoid expensive syntax highlighting libraries in the initial version.
- Use plain `<pre><code>` unless highlighting is explicitly requested.

---

## TypeScript standards

- Keep strict mode enabled.
- Prefer interfaces for object contracts and type aliases for unions.
- Use discriminated unions for success/error responses and file states.
- Type Route Handler responses.
- Avoid type assertions unless the runtime validation guarantees the shape.
- Keep browser-only types inside client-safe modules.
- Keep Node-only dependencies inside server modules.
- Use `unknown` rather than `any` for caught or external values, then narrow safely.

Example:

```ts
try {
  // Conversion logic
} catch (error: unknown) {
  const message =
    error instanceof Error ? error.message : "Unexpected conversion error";
}
```

---

## Tailwind CSS v4 rules

- Use the existing Tailwind CSS v4 setup.
- Do not create `tailwind.config.js` merely to follow older Tailwind patterns.
- Define project-wide tokens in the existing CSS theme structure when needed.
- Use utility classes for component styling.
- Extract reusable UI primitives when class lists become repeated and meaningful.
- Use the existing `cn` helper when available; otherwise create one with `clsx` and `tailwind-merge` in `lib/utils.ts`.

Recommended helper:

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

---

## Motion rules

Use Motion only for meaningful transitions such as:

- Dropzone active feedback.
- File card entry and removal.
- Conversion status changes.
- Result panel appearance.

Do not animate:

- Large blocks of generated code continuously.
- Every hover interaction.
- Layout in a way that causes instability.

Keep transitions short and respect reduced-motion preferences.

The converter must remain fully functional if motion is removed or disabled.

---

## Testing and verification

When a test setup exists, add focused tests for changed behavior.

High-value test areas:

- Filename to PascalCase component-name conversion.
- Invalid and edge-case component names.
- Supported and unsupported file validation.
- File-size limits.
- SVG root validation.
- Unsafe SVG content rejection.
- Monochrome `currentColor` conversion.
- Multicolor preservation.
- Route Handler success and error responses.
- Generated output containing `SVGProps<SVGSVGElement>` and optional `size` behavior.

Do not add a large testing framework solely for a trivial change unless the user requests it.

Manual verification should include:

1. Dragging in a valid SVG.
2. Selecting a valid SVG through the file dialog.
3. Uploading a PNG and confirming preview-only behavior.
4. Rejecting an unsupported file.
5. Rejecting an oversized file.
6. Removing a queued file.
7. Converting an SVG successfully.
8. Copying the generated component.
9. Downloading the `.tsx` file.
10. Checking keyboard navigation and visible focus states.
11. Checking mobile layout.
12. Running `yarn lint`.
13. Running `yarn build` last.

---

## Definition of done

A feature or fix is complete only when all applicable items below are true:

- The requested behavior is implemented.
- The UI matches the intended upload workflow.
- Only SVG and applicable PNG files are accepted.
- PNG is clearly preview-only.
- Invalid files receive clear errors.
- SVG conversion preserves visual fidelity.
- Generated code follows the required component contract.
- TypeScript contains no avoidable unsafe types.
- The UI is responsive and keyboard accessible.
- Blob URLs and temporary resources are cleaned up.
- No unsupported dependency or package manager was introduced.
- Relevant tests pass when present.
- `yarn lint` passes.
- `yarn build` passes as the final validation command.

---

## Final response format for agents

After completing a coding task, provide a concise report containing:

1. What was implemented.
2. Important files changed.
3. Any meaningful architectural or security decision.
4. Validation performed.

Always explicitly state the result of:

```text
yarn lint
yarn build
```

Do not say the work is complete if `yarn build` did not pass.
