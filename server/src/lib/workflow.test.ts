import { describe, expect, it } from "vitest";
import {
  BOOKING_STATUSES,
  canTransition,
  getNextStatus,
  isFinalStatus,
  shouldTriggerNotification,
  validateTransition,
} from "./workflow";

describe("workflow state machine", () => {
  it("defines the exact 5 ordered statuses", () => {
    expect(BOOKING_STATUSES).toEqual([
      "Pending",
      "Confirmed",
      "Puja Started",
      "Puja Completed",
      "Video Available",
    ]);
  });

  it("allows every single-step forward transition", () => {
    expect(validateTransition("Pending", "Confirmed")).toEqual({
      ok: true,
      from: "Pending",
      to: "Confirmed",
    });
    expect(validateTransition("Confirmed", "Puja Started")).toEqual({
      ok: true,
      from: "Confirmed",
      to: "Puja Started",
    });
    expect(validateTransition("Puja Started", "Puja Completed")).toEqual({
      ok: true,
      from: "Puja Started",
      to: "Puja Completed",
    });
    expect(validateTransition("Puja Completed", "Video Available")).toEqual({
      ok: true,
      from: "Puja Completed",
      to: "Video Available",
    });

    expect(canTransition("Pending", "Confirmed")).toBe(true);
    expect(canTransition("Puja Completed", "Video Available")).toBe(true);
  });

  it("rejects skipped forward steps with clear reason and allowedNextStatus", () => {
    const pendingToStarted = validateTransition("Pending", "Puja Started");
    expect(pendingToStarted.ok).toBe(false);
    if (!pendingToStarted.ok) {
      expect(pendingToStarted.reason).toBe("SKIPPED_STEP");
      expect(pendingToStarted.allowedNextStatus).toBe("Confirmed");
      expect(pendingToStarted.message).toContain("Skipping steps");
      expect(pendingToStarted.message).toContain("Confirmed");
    }

    const confirmedToVideo = validateTransition("Confirmed", "Video Available");
    expect(confirmedToVideo.ok).toBe(false);
    if (!confirmedToVideo.ok) {
      expect(confirmedToVideo.reason).toBe("SKIPPED_STEP");
      expect(confirmedToVideo.allowedNextStatus).toBe("Puja Started");
    }

    expect(canTransition("Pending", "Video Available")).toBe(false);
  });

  it("rejects backward transitions", () => {
    const confirmedToPending = validateTransition("Confirmed", "Pending");
    expect(confirmedToPending.ok).toBe(false);
    if (!confirmedToPending.ok) {
      expect(confirmedToPending.reason).toBe("BACKWARD_MOVE");
      expect(confirmedToPending.allowedNextStatus).toBe("Puja Started");
      expect(confirmedToPending.message).toContain("Backward transition");
    }

    const completedToStarted = validateTransition(
      "Puja Completed",
      "Puja Started"
    );
    expect(completedToStarted.ok).toBe(false);
    if (!completedToStarted.ok) {
      expect(completedToStarted.reason).toBe("BACKWARD_MOVE");
      expect(completedToStarted.allowedNextStatus).toBe("Video Available");
    }

    expect(canTransition("Puja Started", "Confirmed")).toBe(false);
  });

  it("rejects same-status transitions", () => {
    const res = validateTransition("Confirmed", "Confirmed");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe("SAME_STATUS");
      expect(res.allowedNextStatus).toBe("Puja Started");
    }
  });

  it("handles the final state (Video Available) with no allowed transitions", () => {
    expect(isFinalStatus("Video Available")).toBe(true);
    expect(isFinalStatus("Puja Completed")).toBe(false);
    expect(getNextStatus("Video Available")).toBeNull();
    expect(getNextStatus("Pending")).toBe("Confirmed");

    const fromFinalBack = validateTransition("Video Available", "Pending");
    expect(fromFinalBack.ok).toBe(false);
    if (!fromFinalBack.ok) {
      expect(fromFinalBack.reason).toBe("FINAL_STATE");
      expect(fromFinalBack.allowedNextStatus).toBeNull();
      expect(fromFinalBack.message).toContain("final status");
    }

    const fromFinalSame = validateTransition(
      "Video Available",
      "Video Available"
    );
    expect(fromFinalSame.ok).toBe(false);
    if (!fromFinalSame.ok) {
      expect(fromFinalSame.reason).toBe("SAME_STATUS");
      expect(fromFinalSame.allowedNextStatus).toBeNull();
    }
  });

  it("triggers notifications for every status except Pending", () => {
    expect(shouldTriggerNotification("Pending")).toBe(false);
    expect(shouldTriggerNotification("Confirmed")).toBe(true);
    expect(shouldTriggerNotification("Puja Started")).toBe(true);
    expect(shouldTriggerNotification("Puja Completed")).toBe(true);
    expect(shouldTriggerNotification("Video Available")).toBe(true);
  });
});
