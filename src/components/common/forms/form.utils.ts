/** Validation error checking and automatic scrolling to the first invalid field, 
 * Checks whether a form has any validation errors.
 */
export function hasValidationErrors<T extends object>(errors: T): boolean {
  return Object.values(errors).some((error) => Boolean(error));
}

/**
 * Scrolls to and focuses the first invalid field in a form.
 *
 * Supports inputs, textareas, selects and accessible custom controls
 * that have aria-invalid="true".
 *
 * Returns a cleanup function for useEffect.
 */
export function scrollToFirstInvalidField(form: HTMLFormElement | null): () => void {
  if (!form) {
    return () => {};
  }

  const frameId = requestAnimationFrame(() => {
    const firstInvalidField = form.querySelector<HTMLElement>('[aria-invalid="true"]');

    if (!firstInvalidField) return;

    firstInvalidField.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    firstInvalidField.focus({
      preventScroll: true,
    });
  });

  return () => cancelAnimationFrame(frameId);
}
