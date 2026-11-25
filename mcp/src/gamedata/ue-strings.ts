/**
 * Readers for the packed text formats the game's data export uses inside JSON strings,
 * such as `((ItemClass="…/Desc_IronIngot.Desc_IronIngot_C'",Amount=3))`.
 */

export interface ItemAmount {
  item: string;
  amount: number;
}

export type ItemForm = 'solid' | 'liquid' | 'gas' | 'invalid';

/** The class name at the end of an object or class path, without quotes. */
export function classNameOf(path: string): string {
  const trimmed = path.replace(/^["']+|["']+$/g, '');
  const lastDot = trimmed.lastIndexOf('.');
  return trimmed.slice(lastDot + 1).replace(/['"]+$/, '');
}

// The export leaves out fields at their default value, so an entry without `Amount=` has
// the default amount, 0.
const itemAmountPattern = /\(ItemClass="([^"]*)"(?:,Amount=(\d+(?:\.\d+)?))?\)/g;

/** Reads `((ItemClass="…",Amount=n),…)` into item amounts. Empty text means none. */
export function parseItemAmounts(text: string): ItemAmount[] {
  if (text.trim() === '') {
    return [];
  }
  const amounts = [...text.matchAll(itemAmountPattern)].map((m) => ({
    item: classNameOf(m[1] ?? ''),
    amount: m[2] === undefined ? 0 : Number(m[2]),
  }));
  if (amounts.length === 0) {
    throw new Error(`Cannot read item amounts from: ${text.slice(0, 120)}`);
  }
  return amounts;
}

/** Reads `("path","path",…)` into class names. Empty text means none. */
export function parseClassList(text: string): string[] {
  return [...text.matchAll(/"([^"]+)"/g)].map((m) => classNameOf(m[1] ?? ''));
}

const forms: Record<string, ItemForm> = {
  RF_SOLID: 'solid',
  RF_LIQUID: 'liquid',
  RF_GAS: 'gas',
  RF_INVALID: 'invalid',
};

export function parseForm(text: string): ItemForm {
  const form = forms[text];
  if (form === undefined) {
    throw new Error(`Unknown item form: ${text}`);
  }
  return form;
}

/** Reads a decimal number, throwing with the field's name when the text is not one. */
export function parseNumber(text: unknown, field: string): number {
  const value = Number(text);
  if (typeof text !== 'string' || text.trim() === '' || Number.isNaN(value)) {
    throw new Error(`Field ${field} is not a number: ${String(text)}`);
  }
  return value;
}
