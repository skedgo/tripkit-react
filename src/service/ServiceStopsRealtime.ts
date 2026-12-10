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
}

/** A stop of a whole-service `latest.json` response, with predicted times in seconds since 1970. */
export interface StopPrediction {
    stopCode: string;
    stopSequence?: string;
    arrival?: number;
    departure?: number;
}

/** Real-time times of a stop, predicted or estimated from the delay at an earlier stop. */
export interface StopRealtimeTimes {
    arrival?: number;
    departure?: number;
}

/**
 * Applies the stop predictions of a whole-service `latest.json` response to the stops of its `service.json`, in order.
 *
 * Returns, per stop, its real-time times, or undefined to keep the timetable. A stop after a predicted one but without
 * a prediction of its own is shifted by the delay at the last predicted stop. Mirrors `TKRealTimeFetcher` in TripKit iOS.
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

    return stopsRealtime(stops, stops.map(stop => bySequence.size > 0 && stop.stopSequence !== undefined ?
        bySequence.get(stop.stopSequence) : byStopCode.get(stop.code)));
}

/**
 * The real-time times that `service.json` has for its stops, completed as for a whole-service `latest.json` response.
 */
export function serviceDetailStopsRealtime(stops: TimetableStop[]): (StopRealtimeTimes | undefined)[] {
    return stopsRealtime(stops, stops.map(stop => ({ arrival: stop.realTimeArrival, departure: stop.realTimeDeparture })));
}

function stopsRealtime(stops: TimetableStop[], predictions: (StopRealtimeTimes | undefined)[]): (StopRealtimeTimes | undefined)[] {
    let delay = 0;
    return stops.map((stop, index) => {
        const prediction = predictions[index];
        const newArrival = prediction?.arrival;
        const newDeparture = prediction?.departure;
        if (newArrival !== undefined && stop.arrival !== null) {
            delay = newArrival - stop.arrival;
        }
        if (newDeparture !== undefined && stop.departure !== null) {
            delay = newDeparture - stop.departure;
        }
        const shift = Math.abs(delay) > 1 ? delay : 0;
        const arrival = newArrival ?? (stop.arrival !== null && shift !== 0 ? stop.arrival + shift : undefined);
        const departure = newDeparture ?? (stop.departure !== null && shift !== 0 ? stop.departure + shift : undefined);
        return arrival === undefined && departure === undefined ? undefined : { arrival, departure };
    });
}

/**
 * The visit the traveller boards at: the first stop of the first travelled shape of a `service.json` requested with
 * `startStopCode` and `embarkationDate`. Undefined from servers that don't mark travelled shapes.
 */
export function boardingStop<S>(shapes: { travelled: boolean, stops?: S[] }[]): S | undefined {
    return shapes.find(shape => shape.travelled)?.stops?.[0];
}
