/**
 * A stop of a `service.json` shape, with its timetable times in seconds since 1970, and its real-time times where the
 * server already held them when it responded.
 */
export interface TimetableStop {
    code: string;
    stopSequence?: string;
    arrival: number | null;
    departure: number | null;
    realTimeArrival?: number;
    realTimeDeparture?: number;
    /** The real-time times shown now, if any. */
    realtime?: StopRealtimeTimes;
}

/** A stop of a whole-service `latest.json` response, with predicted times in seconds since 1970. */
export interface StopPrediction {
    stopCode: string;
    stopSequence?: string;
    arrival?: number;
    departure?: number;
}

/** Real-time times of a stop. */
export interface StopRealtimeTimes {
    arrival?: number;
    departure?: number;
}

/**
 * Applies the stop predictions of a whole-service `latest.json` response to the stops of its `service.json`.
 *
 * Returns, per stop, its real-time times, or undefined to keep the timetable. A stop without a prediction keeps its
 * current times: projecting a delay onto it is up to the backend, as on iOS.
 */
export function serviceStopsRealtime(stops: TimetableStop[], predictions: StopPrediction[]): (StopRealtimeTimes | undefined)[] {
    // A stop code doesn't tell apart the visits of a service that stops somewhere more than once, such as a loop
    // (RM26713), so match on the opaque stop sequence where both sides have one.
    const bySequence = new Map<string, StopPrediction>();
    const byStopCode = new Map<string, StopPrediction>();
    for (const prediction of predictions) {
        if (prediction.stopSequence !== undefined) {
            bySequence.set(prediction.stopSequence, prediction);
        }
        byStopCode.set(prediction.stopCode, prediction);
    }

    return stops.map(stop => {
        const prediction = bySequence.size > 0 && stop.stopSequence !== undefined ?
            bySequence.get(stop.stopSequence) : byStopCode.get(stop.code);
        if (!prediction || (prediction.arrival === undefined && prediction.departure === undefined)) {
            return stop.realtime;
        }
        return {
            arrival: prediction.arrival ?? stop.realtime?.arrival,
            departure: prediction.departure ?? stop.realtime?.departure
        };
    });
}

/**
 * The real-time times that `service.json` has for its stops. Stops without them keep the timetable: projecting a delay
 * onto them is up to the backend, as on iOS.
 */
export function serviceDetailStopsRealtime(stops: TimetableStop[]): (StopRealtimeTimes | undefined)[] {
    return stops.map(stop => stop.realTimeArrival === undefined && stop.realTimeDeparture === undefined ? undefined :
        { arrival: stop.realTimeArrival, departure: stop.realTimeDeparture });
}

/**
 * The visit the traveller boards at: the first stop of the first travelled shape of a `service.json` requested with
 * `startStopCode` and `embarkationDate`. Undefined from servers that don't mark travelled shapes.
 */
export function boardingStop<S>(shapes: { travelled: boolean, stops?: S[] }[]): S | undefined {
    return shapes.find(shape => shape.travelled)?.stops?.[0];
}
