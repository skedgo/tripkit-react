const CAPABLE_STATUSES = ["CAPABLE", "IS_REAL_TIME"];

/**
 * Whether to keep requesting whole-service real-time for a departure's service, as iOS does while a service is
 * real-time capable. `service.json` can say so when the departure didn't, and since RM26721 it says `CAPABLE` rather
 * than `IS_REAL_TIME` while it has no real-time stop times.
 */
export function serviceRealtimeCapable(departureStatus: string | undefined, serviceStatus: string | undefined): boolean {
    if (departureStatus === "CANCELLED") {
        return false;
    }
    return [departureStatus, serviceStatus].some(status => status !== undefined && CAPABLE_STATUSES.includes(status));
}
