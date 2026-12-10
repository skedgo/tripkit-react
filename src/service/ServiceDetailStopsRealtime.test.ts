import { serviceDetailStopsRealtime, TimetableStop } from "./ServiceStopsRealtime";
// Captured from beta on 10 December: Sydney light rail L2, about four minutes late, with real-time on each stop (RM26721).
import sydneyJson from "../../test/fixtures/service-sydney-lightrail-realTimeStops.json";
// From a server without real-time stop times.
import darwinJson from "../../test/fixtures/service-darwin-loop-stopSequence.json";

function stopsOf(json: { shapes: { stops: any[] }[] }): TimetableStop[] {
    return json.shapes.flatMap(shape => shape.stops)
        .map(stop => ({
            code: stop.code,
            stopSequence: stop.stopSequence,
            arrival: stop.arrival ?? null,
            departure: stop.departure ?? null,
            realTimeArrival: stop.realTimeArrival,
            realTimeDeparture: stop.realTimeDeparture
        }));
}

describe("serviceDetailStopsRealtime", () => {

    const sydney = stopsOf(sydneyJson);

    it("takes each stop's real-time times from service.json", () => {
        const result = serviceDetailStopsRealtime(sydney);
        expect(result).toHaveLength(14);

        // Central Chalmers Street: timetabled at 13:25:10 / 13:25:55, expected at 13:29:20 / 13:30:05
        expect(sydney[6].code).toBe("2000448");
        expect(result[6]).toEqual({ arrival: 1796870960, departure: 1796871005 });

        // The first stop only has a departure, the last only an arrival
        expect(result[0]).toEqual({ arrival: undefined, departure: 1796869740 });
        expect(result[13]).toEqual({ arrival: 1796872042, departure: undefined });
    });

    it("shifts a stop without real-time by the delay at the last stop with it, as for latest.json", () => {
        const withoutLast = sydney.map((stop, index) => index === 13 ? { ...stop, realTimeArrival: undefined } : stop);
        const result = serviceDetailStopsRealtime(withoutLast);

        // Bridge Street departs 436 s late
        expect(result[12]).toEqual({ arrival: 1796871881, departure: 1796871886 });
        expect(result[13]).toEqual({ arrival: 1796871660 + 436, departure: undefined });
    });

    it("keeps the timetable for service.json without real-time stop times", () => {
        const darwin = stopsOf(darwinJson);
        expect(darwin).toHaveLength(19);
        expect(serviceDetailStopsRealtime(darwin).every(times => times === undefined)).toBe(true);
    });

});
