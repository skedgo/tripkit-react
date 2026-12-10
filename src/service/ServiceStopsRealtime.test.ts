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

    it("shifts stops without a prediction by the delay at the stop before", () => {
        const without047 = predictions.filter(prediction => prediction.stopSequence !== "18");
        const result = serviceStopsRealtime(timetable, without047);

        // 046 leaves 11 s early, so does the second 047
        expect(result[16]).toEqual({ arrival: 1796796751, departure: 1796796769 });
        expect(result[17]).toEqual({ arrival: 1796796781 - 11, departure: 1796796781 - 11 });
        expect(result[18]).toEqual({ arrival: 1796796857, departure: 1796796887 });
    });

    it("ignores a delay of a second or less", () => {
        const onTime = [{ stopCode: "144", stopSequence: "16", arrival: 1796796721, departure: 1796796721 }];
        const result = serviceStopsRealtime(timetable, onTime);

        expect(result[15]).toEqual({ arrival: 1796796721, departure: 1796796721 });
        expect(result[16]).toBeUndefined();
    });

    it("keeps the current times of stops before the first prediction, as iOS does", () => {
        // Such as real-time from service.json for stops the response no longer covers
        const current = timetable.map(stop => ({ ...stop, realtime: { arrival: stop.arrival ?? undefined, departure: (stop.departure ?? 0) + 120 } }));
        const result = serviceStopsRealtime(current, predictions);

        expect(result[0]).toBe(current[0].realtime);
        expect(result[14]).toBe(current[14].realtime);
        expect(result[15]).toEqual({ arrival: 1796796647, departure: 1796796650 });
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
