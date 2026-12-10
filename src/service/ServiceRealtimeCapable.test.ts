import { serviceRealtimeCapable } from "./ServiceRealtimeCapable";

describe("serviceRealtimeCapable", () => {

    it("is capable when the departure has real-time", () => {
        expect(serviceRealtimeCapable("IS_REAL_TIME", undefined)).toBe(true);
        expect(serviceRealtimeCapable("CAPABLE", undefined)).toBe(true);
    });

    it("is capable when service.json says so, also when the departure didn't", () => {
        expect(serviceRealtimeCapable("CAPABLE", "IS_REAL_TIME")).toBe(true);
        expect(serviceRealtimeCapable("INCAPABLE", "CAPABLE")).toBe(true);
        expect(serviceRealtimeCapable(undefined, "IS_REAL_TIME")).toBe(true);
    });

    it("is not capable without real-time", () => {
        expect(serviceRealtimeCapable("INCAPABLE", "INCAPABLE")).toBe(false);
        expect(serviceRealtimeCapable(undefined, undefined)).toBe(false);
    });

    it("is not capable for a cancelled departure", () => {
        expect(serviceRealtimeCapable("CANCELLED", undefined)).toBe(false);
        expect(serviceRealtimeCapable("CANCELLED", "CAPABLE")).toBe(false);
    });

});
