import { describe, expect, test, vi } from "vitest";
import { useDirtyDialogGuard } from "./use-dirty-dialog-guard";

describe("useDirtyDialogGuard", () => {
  test("allows close when clean", () => {
    const onBlocked = vi.fn();
    const guard = useDirtyDialogGuard(() => false, onBlocked);
    const event = new Event("interact-outside", { cancelable: true });
    guard(event);
    expect(event.defaultPrevented).toBe(false);
    expect(onBlocked).not.toHaveBeenCalled();
  });

  test("prevents close and notifies when dirty", () => {
    const onBlocked = vi.fn();
    const guard = useDirtyDialogGuard(() => true, onBlocked);
    const event = new Event("escape-key-down", { cancelable: true });
    guard(event);
    expect(event.defaultPrevented).toBe(true);
    expect(onBlocked).toHaveBeenCalledOnce();
  });
});
