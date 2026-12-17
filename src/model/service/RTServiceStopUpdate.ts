import {JsonObject, JsonProperty} from "json2typescript";

/**
 * A stop of a whole-service `latest.json` response, i.e., one requested without `startStopCode`.
 */
@JsonObject
class RTServiceStopUpdate {

    @JsonProperty("stopCode")
    public stopCode: string = "";
    /**
     * Opaque: only compare it for equality with ServiceStopLocation.stopSequence. Missing when the prediction couldn't
     * be matched to the timetable, and from servers that predate it.
     */
    @JsonProperty("stopSequence", String, true)
    public stopSequence: string | undefined = undefined;
    @JsonProperty("arrival", Number, true)
    public arrival: number | undefined = undefined;
    @JsonProperty("departure", Number, true)
    public departure: number | undefined = undefined;
    @JsonProperty("lastUpdate", Number, true)
    public lastUpdate: number | undefined = undefined;

}

export default RTServiceStopUpdate;
