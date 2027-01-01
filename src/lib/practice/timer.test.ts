import { describe, expect, it } from "vitest";
import { elapsedSeconds, formatClock, milestoneMessage } from "./timer";

describe("practice timer helpers", () => {
  it("formats elapsed seconds as MM:SS and H:MM:SS", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(-10)).toBe("00:00");
    expect(formatClock(5)).toBe("00:05");
    expect(formatClock(125)).toBe("02:05");
    expect(formatClock(3725)).toBe("1:02:05");
  });

  it("emits polite Spanish milestone announcements only every 5 minutes", () => {
    expect(milestoneMessage(0)).toBe("");
    expect(milestoneMessage(60)).toBe("");
    expect(milestoneMessage(299)).toBe("");
    expect(milestoneMessage(300)).toBe("Llevas 5 minutos.");
    expect(milestoneMessage(600)).toBe("Llevas 10 minutos.");
    expect(milestoneMessage(601)).toBe("");
  });

  it("computes drift-free elapsed seconds across paused, resumed, and backgrounded intervals", () => {
    // Paused at 42.4s accumulated
    expect(elapsedSeconds(42_400, null, 1_000_000)).toBe(42);
    // Resumed at t=1_000_000, read 18.6s later -> 61s total
    expect(elapsedSeconds(42_400, 1_000_000, 1_018_600)).toBe(61);
    // Background tab sleeps for 10 minutes without interval ticks -> still accurate
    expect(elapsedSeconds(0, 1_000_000, 1_600_000)).toBe(600);
    // Clock skew protection when now < runningSince
    expect(elapsedSeconds(15_000, 2_000_000, 1_999_000)).toBe(15);
  });
});
