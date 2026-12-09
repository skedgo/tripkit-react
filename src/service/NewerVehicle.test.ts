import { newerVehicle } from "./NewerVehicle";
import serviceJson from "../../test/fixtures/service-darwin-loop-stopSequence.json";
import latestJson from "../../test/fixtures/latest-darwin-loop-stopSequence.json";

// Captured together from beta, so both report the same position update.
const departureVehicle = serviceJson.realtimeVehicle;
const serviceVehicle = latestJson.services[0].realtimeVehicle!;

describe("newerVehicle", () => {

    it("takes the candidate when it's newer", () => {
        const newer = { ...serviceVehicle, lastUpdate: departureVehicle.lastUpdate + 30 };
        expect(newerVehicle(departureVehicle, newer)).toBe(newer);
    });

    it("keeps the current vehicle when the candidate is older", () => {
        const older = { ...serviceVehicle, lastUpdate: departureVehicle.lastUpdate - 30 };
        expect(newerVehicle(departureVehicle, older)).toBe(departureVehicle);
    });

    it("keeps the current vehicle on a tie", () => {
        expect(serviceVehicle.lastUpdate).toBe(departureVehicle.lastUpdate);
        expect(newerVehicle(departureVehicle, serviceVehicle)).toBe(departureVehicle);
    });

    it("takes whichever vehicle there is", () => {
        expect(newerVehicle(undefined, serviceVehicle)).toBe(serviceVehicle);
        expect(newerVehicle(departureVehicle, undefined)).toBe(departureVehicle);
        expect(newerVehicle(undefined, undefined)).toBeUndefined();
    });

});
