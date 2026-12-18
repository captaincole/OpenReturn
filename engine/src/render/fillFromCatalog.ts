/*
 * `rendered` records what was written: flatten() destroys the AcroForm, so
 * tests cannot read the widgets back. A locked golden passes flatten: false.
 */

import {
  PDFCheckBox,
  PDFDocument,
  PDFRadioGroup,
  PDFTextField,
  type PDFForm,
} from "@cantoo/pdf-lib";
import { type Catalog, type FieldInventory } from "../catalog.js";
import { getFormatter } from "../defineForm.js";
import { formatDollars } from "../money.js";
import { containsPlaceholder, PlaceholderError, placeholderPaths } from "../placeholders.js";
import { type AnyFormField, type EvaluatedForm } from "../types.js";

export interface RenderedWidget {
  widgetName: string;
  text?: string;
  checked?: boolean;
}

export interface FillFromCatalogResult {
  pdfBytes: Buffer;
  rendered: Map<string, RenderedWidget[]>;
  warnings: string[];
}

interface WriterCtx {
  pdfForm: PDFForm;
  rendered: Map<string, RenderedWidget[]>;
  warnings: string[];
}

export async function fillFromCatalog(opts: {
  blankPdfBytes: Buffer | Uint8Array;
  form: EvaluatedForm<AnyFormField>;
  catalog: Catalog;
  flatten?: boolean;
}): Promise<FillFromCatalogResult> {
  const { blankPdfBytes, form, catalog, flatten = true } = opts;
  const pdf = await PDFDocument.load(blankPdfBytes);
  const ctx: WriterCtx = {
    pdfForm: pdf.getForm(),
    rendered: new Map<string, RenderedWidget[]>(),
    warnings: [],
  };

  for (const field of form.fields) {
    const inv = catalog.getField(field.fieldId);
    if (!inv) continue;
    if (!field.result.ok) continue;
    const value = field.result.value;
    if (value === null || value === undefined) continue;

    fillByType(ctx, inv.pdfWidgetName, inv, value, form.jurisdiction);
  }

  if (flatten) ctx.pdfForm.flatten();
  const pdfBytes = Buffer.from(await pdf.save());
  return { pdfBytes, rendered: ctx.rendered, warnings: ctx.warnings };
}

/*
 * Never writes an ID token: the federal comb widgets keep only digits, so
 * "[SSN-1]" would print as "1". Checked on the value and on the written text.
 */
function refusePlaceholder(fieldId: string, value: unknown): void {
  const paths = placeholderPaths(value, fieldId);
  if (paths.length > 0) throw new PlaceholderError("fillFromCatalog", paths);
}

function setText(ctx: WriterCtx, fieldId: string, widgetName: string, value: string): void {
  if (!value) return;
  if (containsPlaceholder(value)) throw new PlaceholderError("fillFromCatalog", [fieldId]);
  let field;
  try {
    field = ctx.pdfForm.getField(widgetName);
  } catch (err) {
    ctx.warnings.push(
      `fieldId=${fieldId} widget=${widgetName} getField failed: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
    return;
  }
  if (!(field instanceof PDFTextField)) {
    ctx.warnings.push(
      `fieldId=${fieldId} widget=${widgetName} is ${field.constructor.name}, expected PDFTextField.`,
    );
    return;
  }
  const written = trySetTextWithFallback(field, value);
  if (written === null) {
    ctx.warnings.push(
      `fieldId=${fieldId} widget=${widgetName} setText failed even after stripping separators (${value.length} characters).`,
    );
    return;
  }
  shrinkToFit(ctx, field, written);
  appendRendered(ctx.rendered, fieldId, { widgetName, text: written });
}

/* Points left free inside a widget's edges: pdf-lib draws the text inside its border and padding. */
const WIDGET_INSET = 4;

/* The font size in a default appearance string such as "/Helv 8.00 Tf 0 g"; undefined when none. */
function appearanceFontSize(field: PDFTextField): number | undefined {
  const tokens = (field.acroField.getDefaultAppearance() ?? "").split(" ");
  const size = Number(tokens[tokens.indexOf("Tf") - 1]);
  return Number.isFinite(size) && size > 0 ? size : undefined;
}

/* pdf-lib spaces the lines of a multiline text at the font's height plus 20%. */
const LINE_SPACING = 1.2;

/*
 * A multiline widget too low for a second line at the form's font size
 * prints only the first line of a wrapped text (the Adjustments column of
 * Schedule A (Form 8978) is 12 points high), so it is shrunk like a one-line
 * widget.
 */
function holdsOneLine(ctx: WriterCtx, height: number, size: number): boolean {
  const lineHeight = ctx.pdfForm.getDefaultFont().heightAtSize(size) * LINE_SPACING;
  return height - WIDGET_INSET < 2 * lineHeight;
}

/* Points kept free past a shrunk multiline text, so pdf-lib does not wrap its last word. */
const WRAP_MARGIN = 1;

/*
 * A one-line text that is wider than its widget at the form's font size is
 * cut off when the page is printed (Form 1040 line 16 box 3 holds "1291TAX"
 * and an amount in 36 points). Such a text gets the font size that fits.
 */
function shrinkToFit(ctx: WriterCtx, field: PDFTextField, text: string): void {
  if (field.isCombed()) return;
  const size = appearanceFontSize(field);
  const widget = field.acroField.getWidgets()[0];
  if (size === undefined || widget === undefined) return;
  const box = widget.getRectangle();
  const multiline = field.isMultiline();
  // A text with its own line breaks is laid out by pdf-lib as written.
  if (multiline && (text.includes("\n") || !holdsOneLine(ctx, box.height, size))) return;
  const room = box.width - WIDGET_INSET - (multiline ? WRAP_MARGIN : 0);
  const width = ctx.pdfForm.getDefaultFont().widthOfTextAtSize(text, size);
  if (width > room && room > 0) field.setFontSize((size * room) / width);
}

function check(ctx: WriterCtx, fieldId: string, widgetName: string): void {
  try {
    const field = ctx.pdfForm.getField(widgetName);
    if (field instanceof PDFCheckBox) {
      field.check();
      appendRendered(ctx.rendered, fieldId, { widgetName, checked: true });
    } else {
      ctx.warnings.push(
        `fieldId=${fieldId} widget=${widgetName} is ${field.constructor.name}, expected PDFCheckBox.`,
      );
    }
  } catch (err) {
    ctx.warnings.push(
      `fieldId=${fieldId} widget=${widgetName} check failed: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

function selectRadio(
  ctx: WriterCtx,
  fieldId: string,
  widgetName: string,
  radioOption: string,
): void {
  try {
    const field = ctx.pdfForm.getField(widgetName);
    if (field instanceof PDFRadioGroup) {
      field.select(radioOption);
      appendRendered(ctx.rendered, fieldId, { widgetName, text: radioOption });
    } else {
      ctx.warnings.push(
        `fieldId=${fieldId} widget=${widgetName} is ${field.constructor.name}, expected PDFRadioGroup.`,
      );
    }
  } catch (err) {
    ctx.warnings.push(
      `fieldId=${fieldId} widget=${widgetName} radio select(${radioOption}) failed: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
}

/*
 * pdf-lib rejects text over maxLength. Retry with separators stripped,
 * then raise maxLength to fit: flattening hides the limit, and declared
 * limits are often too small (email widgets of 12–15 chars).
 */
function trySetTextWithFallback(field: PDFTextField, value: string): string | null {
  try {
    field.setText(value);
    return value;
  } catch (err) {
    if (!isLengthOverflow(err)) return null;
  }
  const stripped = value.replace(/[\s\-_.()]/g, "");
  if (stripped !== value) {
    try {
      field.setText(stripped);
      return stripped;
    } catch (err) {
      if (!isLengthOverflow(err)) return null;
    }
  }
  try {
    field.setMaxLength(value.length);
    field.setText(value);
    return value;
  } catch {
    return null;
  }
}

function isLengthOverflow(err: unknown): boolean {
  return err instanceof Error && /maxLength/i.test(err.message);
}

function appendRendered(
  map: Map<string, RenderedWidget[]>,
  fieldId: string,
  widget: RenderedWidget,
): void {
  const arr = map.get(fieldId);
  if (arr) arr.push(widget);
  else map.set(fieldId, [widget]);
}

/*
 * Federal SSN/phone widgets are combs (one box per digit), so they take
 * digits only; state widgets expect separators. Branch on valueTypeRich,
 * not the label: AI labels sometimes catch "SSN" from nearby text.
 */
function coerceTextValue(inv: FieldInventory, value: string, jurisdiction: string): string {
  const isFormatted = inv.valueTypeRich === "ssn" || inv.valueTypeRich === "phone";
  if (isFormatted && jurisdiction === "federal") {
    return value.replace(/[^0-9]/g, "");
  }
  return value;
}

function fillSelect(
  ctx: WriterCtx,
  widgetName: string | undefined,
  inv: FieldInventory,
  value: unknown,
): boolean {
  if (!inv.options) return false;
  const selectedValues = Array.isArray(value) ? value : [value];
  let touched = false;
  for (const selected of selectedValues) {
    const opt = inv.options.find((option) => option.value === selected);
    if (!opt) continue;
    if (opt.radioOption && widgetName) {
      selectRadio(ctx, inv.fieldId, widgetName, opt.radioOption);
      touched = true;
    } else if (opt.pdfWidgetName) {
      check(ctx, inv.fieldId, opt.pdfWidgetName);
      touched = true;
    }
  }
  return touched;
}

/* Writes a string as it is; false when the value is not a string with text. */
function fillPlainText(
  ctx: WriterCtx,
  widgetName: string,
  inv: FieldInventory,
  value: unknown,
): boolean {
  if (typeof value !== "string" || value.length === 0) return false;
  setText(ctx, inv.fieldId, widgetName, value);
  return true;
}

function fillByType(
  ctx: WriterCtx,
  widgetName: string | undefined,
  inv: FieldInventory,
  value: unknown,
  jurisdiction: string,
): boolean {
  refusePlaceholder(inv.fieldId, value);
  // A per-field formatter override bypasses formatDollars and coerceTextValue.
  const override = getFormatter(inv.fieldId);

  if (inv.valueType === "multi_select" || inv.valueType === "single_select") {
    return fillSelect(ctx, widgetName, inv, value);
  }
  if (!widgetName) return false;

  switch (inv.valueType) {
    case "numeric": {
      if (typeof value === "number" && Number.isFinite(value)) {
        const text = override ? override(value as never) : formatDollars(value);
        setText(ctx, inv.fieldId, widgetName, text);
        return true;
      }
      // Words the instructions put in an amount column ("See Attached", Schedule O (Form 8865) column (h)).
      return fillPlainText(ctx, widgetName, inv, value);
    }
    case "text": {
      if (typeof value === "string" && value.length > 0) {
        const text = override
          ? override(value as never)
          : coerceTextValue(inv, value, jurisdiction);
        setText(ctx, inv.fieldId, widgetName, text);
        return true;
      }
      return false;
    }
    case "boolean": {
      if (value === true) {
        check(ctx, inv.fieldId, widgetName);
        return true;
      }
      return false;
    }
    case "date":
      return fillPlainText(ctx, widgetName, inv, value);
  }
  return false;
}
