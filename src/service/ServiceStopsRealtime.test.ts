import { boardingStop, serviceStopsRealtime, StopPrediction, TimetableStop } from "./ServiceStopsRealtime";
// Captured from beta for Darwin route 24, which starts at stop 046 and passes it again near the end (RM26713).
import serviceJson from "../../test/fixtures/service-darwin-loop-stopSequence.json";
import latestJson from "../../test/fixtures/latest-darwin-loop-stopSequence.json";

const timetable: TimetableStop[] = serviceJson.shapes.flatMap(shape => shape.stops)
    .map(stop => ({ code: stop.code, stopSequence: stop.stopSequence, arrival: stop.arrival ?? null, departure: stop.departure ?? null }));
const predictions: StopPrediction[] = latestJson.services[0].stops!;

function withoutKeys<T extends { stopSequence?: string }>(items: T[]): T[] {
    return items.map(item => ({ ...item, stopSequence: undefined }));
}

describe("serviceStopsRealtime", () => {

    it("matches repeated stops by stop sequence", () => {
        expect(timetable.map(stop => stop.code)).toEqual(["046", "047", "023", "024", "025", "643", "644", "841", "844",
            "655", "980", "979", "843", "421", "143", "144", "046", "047", "900"]);
        const result = serviceStopsRealtime(timetable, predictions);

        // The start of the run keeps its timetable, as the bus is long past it
        expect(result[0]).toBeUndefined();
        expect(result[1]).toBeUndefined();
        expect(result[6]).toBeUndefined();
        expect(result[14]).toBeUndefined();

        // The loop back gets the predictions
        expect(result[15]).toEqual({ arrival: 1796796647, departure: 1796796650 });
        expect(result[16]).toEqual({ arrival: 1796796751, departure: 1796796769 });
        expect(result[17]).toEqual({ arrival: 1796796801, departure: 1796796817 });
        expect(result[18]).toEqual({ arrival: 1796796857, departure: 1796796887 });
    });

    it("keeps the current times of stops without a prediction, as the backend projects delays, not the app", () => {
        // Such as real-time from service.json or an earlier response
        const current = timetable.map(stop => ({ ...stop, realtime: { arrival: stop.arrival ?? undefined, departure: (stop.departure ?? 0) + 120 } }));
        const without047 = predictions.filter(prediction => prediction.stopSequence !== "18");
        const result = serviceStopsRealtime(current, without047);

        // Before the first prediction
        expect(result[0]).toBe(current[0].realtime);
        expect(result[14]).toBe(current[14].realtime);
        expect(result[15]).toEqual({ arrival: 1796796647, departure: 1796796650 });
        // Between predictions
        expect(result[16]).toEqual({ arrival: 1796796751, departure: 1796796769 });
        expect(result[17]).toBe(current[17].realtime);
        expect(result[18]).toEqual({ arrival: 1796796857, departure: 1796796887 });
    });

    it("keeps the timetable of stops without a prediction or real-time, also after a late one", () => {
        const without047 = predictions.filter(prediction => prediction.stopSequence !== "18");
        const result = serviceStopsRealtime(timetable, without047);

        expect(result[16]).toEqual({ arrival: 1796796751, departure: 1796796769 });
        expect(result[17]).toBeUndefined();
    });

    it("keeps the current time that a prediction doesn't have", () => {
        const current = timetable.map(stop => ({ ...stop, realtime: { arrival: 1, departure: 2 } }));
        const arrivalOnly = [{ stopCode: "144", stopSequence: "16", arrival: 1796796647 }];
        const result = serviceStopsRealtime(current, arrivalOnly);

        expect(result[15]).toEqual({ arrival: 1796796647, departure: 2 });
    });

    it("falls back to the stop code when the response has no keys", () => {
        const result = serviceStopsRealtime(withoutKeys(timetable), withoutKeys(predictions));

        expect(result[15]).toEqual({ arrival: 1796796647, departure: 1796796650 });
        expect(result[16]).toEqual({ arrival: 1796796751, departure: 1796796769 });
        expect(result[17]).toEqual({ arrival: 1796796801, departure: 1796796817 });
        expect(result[18]).toEqual({ arrival: 1796796857, departure: 1796796887 });
        // Without keys the two visits to 046 can't be told apart, which is what stopSequence fixes
        expect(result[0]?.departure).toBe(1796796769);
    });

    it("falls back to the stop code for a timetable stop without a key", () => {
        const result = serviceStopsRealtime(withoutKeys(timetable), predictions);

        expect(result[16]).toEqual({ arrival: 1796796751, departure: 1796796769 });
        expect(result[18]).toEqual({ arrival: 1796796857, departure: 1796796887 });
    });

});

describe("boardingStop", () => {

    // service.json requested with startStopCode 046 and the departure there as embarkationDate
    const shapes = serviceJson.shapes;

    it("is the first visit, not the loop back to the same stop", () => {
        const stop = boardingStop(shapes);
        expect(stop?.code).toBe("046");
        expect(stop?.stopSequence).toBe("1");
    });

    it("skips untravelled shapes before the travelled one", () => {
        const [shape] = shapes;
        const untravelled = { ...shape, travelled: false, stops: shape.stops.slice(0, 3) };
        const travelled = { ...shape, stops: shape.stops.slice(2) };
        expect(boardingStop([untravelled, travelled])?.stopSequence).toBe("3");
    });

    it("is undefined without a travelled shape", () => {
        expect(boardingStop(shapes.map(shape => ({ ...shape, travelled: false })))).toBeUndefined();
    });

});
