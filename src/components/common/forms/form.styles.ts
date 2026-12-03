/**
 * Shared styles for consistent form layouts and text wrapping.
 */

/** Prevent form fields and their containers from causing horizontal overflow. */
export const FORM_FIELD_WRAPPER = "w-full min-w-0 max-w-full";

/** Standard full-width textarea with long-text wrapping. */
export const FORM_TEXTAREA =
  "w-full min-w-0 max-w-full resize-y whitespace-pre-wrap break-words [overflow-wrap:anywhere]";

/** Wrap long text when displaying descriptions or details. */
export const FORM_TEXT_DISPLAY =
  "min-w-0 max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere]";

/** Keep single-line inputs within their parent container. */
export const FORM_INPUT = "w-full min-w-0 max-w-full";

/** Prevent grid or flex children from expanding beyond their container. */
export const FORM_CONTENT = "min-w-0 max-w-full";
