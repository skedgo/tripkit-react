/** Of two real-time vehicles, the one with the later `lastUpdate`, keeping `current` on a tie. */
export function newerVehicle<V extends { lastUpdate: number }>(current: V | undefined, candidate: V | undefined): V | undefined {
    return candidate && (!current || candidate.lastUpdate > current.lastUpdate) ? candidate : current;
}
