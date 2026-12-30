/**
 * Guard against losing typed form content to a mis-click outside a dialog
 * (or an Escape press). When the form is dirty, the close is prevented and
 * `onBlocked` runs (typically a toast explaining how to discard on
 * purpose). The dialog's explicit close (×) button is not intercepted, so
 * discarding remains possible — it just has to be deliberate.
 *
 * Usage:
 *   const guard = useDirtyDialogGuard(() => isDirty.value, () => toast...);
 *   <DialogContent @interact-outside="guard" @escape-key-down="guard">
 */
export function useDirtyDialogGuard(isDirty: () => boolean, onBlocked: () => void) {
  return (event: Event) => {
    if (!isDirty()) {
      return;
    }
    event.preventDefault();
    onBlocked();
  };
}
