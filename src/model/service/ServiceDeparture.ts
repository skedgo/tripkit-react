import { JsonObject, JsonProperty } from "json2typescript";
import Color from "../trip/Color";
import ModeInfo from "../trip/ModeInfo";
import StopLocation from "../StopLocation";
import type RTServiceDepartureUpdate from "./RTServiceDepartureUpdate";
import ServiceDetail from "./ServiceDetail";
import RealTimeVehicle from "./RealTimeVehicle";
import RealTimeAlert, { AlertSeverity } from "./RealTimeAlert";
import { alertSeverity } from "../trip/Segment";
import { newerVehicle } from "../../service/NewerVehicle";
import { boardingStop, serviceDetailStopsRealtime, serviceStopsRealtime, StopRealtimeTimes } from "../../service/ServiceStopsRealtime";
import type ServiceStopLocation from "../ServiceStopLocation";

type DepartureRealtime = {
    boardingDeparture?: number;
    vehicle?: RealTimeVehicle;
};

@JsonObject
class ServiceDeparture {

    @JsonProperty("operator")
    public operator: string = "";
    @JsonProperty("serviceTripID")
    public serviceTripID: string = "";
    @JsonProperty("serviceName", String, true)
    public serviceName: string | undefined = undefined;
    @JsonProperty("serviceNumber", String, true)
    public serviceNumber: string | undefined = undefined;
    @JsonProperty("serviceDirection", String, true)
    public serviceDirection: string | undefined = undefined;
    @JsonProperty("serviceColor", Color, true)
    public serviceColor: Color | undefined = undefined;
    @JsonProperty("serviceTextColor", Color, true)
    public serviceTextColor: Color | undefined = undefined;
    @JsonProperty("bicycleAccessible", Boolean, true)
    public bicycleAccessible: boolean | undefined = undefined;
    @JsonProperty("wheelchairAccessible", Boolean, true)
    public wheelchairAccessible: boolean | undefined = undefined;
    @JsonProperty("startTime")
    public startTime: number = -1;
    @JsonProperty("endTime", Number, true)
    public endTime: number | undefined = undefined;
    @JsonProperty("modeInfo", ModeInfo)
    public modeInfo: ModeInfo = new ModeInfo();
    @JsonProperty("realTimeStatus", String, true)   // "IS_REAL_TIME" "CAPABLE" "INCAPABLE" "CANCELLED"
    public realTimeStatus: string | undefined = undefined;
    @JsonProperty("realTimeDeparture", Number, true)
    private _realTimeDeparture: number | undefined = undefined;
    @JsonProperty("realTimeArrival", Number, true)
    public _realTimeArrival: number | undefined = undefined;
    @JsonProperty("realtimeVehicle", RealTimeVehicle, true)
    private _realtimeVehicle: RealTimeVehicle | undefined = undefined;
    @JsonProperty("realtimeAlternativeVehicle", [RealTimeVehicle], true)
    public realtimeAlternativeVehicle: RealTimeVehicle[] | undefined = undefined;
    @JsonProperty("alertHashCodes", [Number], true)
    public alertHashCodes: number[] = [];
    @JsonProperty("endStopCode", String, true) // It comes when disembarkation stop was specified.
    public endStopCode?: string = undefined;
    @JsonProperty("startPlatform", String, true)
    public startPlatform?: string = undefined;

    public startStop?: StopLocation;
    public startStopCode: string = "";
    public startTimezone: string = "";  // startStop also has it, but sometimes startStop couldn't be set.
    public endStop?: StopLocation; // It's set when endStopCode comes (see endStopCode comment above)
    private _serviceDetail: ServiceDetail | undefined;
    private realtime: DepartureRealtime = {};

    public alerts: RealTimeAlert[] = [];

    public applyDepartureRealtime(update: RTServiceDepartureUpdate): void {
        this.realtime = {
            boardingDeparture: update.startTime,
            vehicle: newerVehicle(this.realtime.vehicle, update.realtimeVehicle)
        };
    }

    get serviceDetail(): ServiceDetail | undefined {
        return this._serviceDetail;
    }

    set serviceDetail(serviceDetail: ServiceDetail | undefined) {
        this._serviceDetail = serviceDetail;
        // Otherwise every stop of a late service reads as on time until the first whole-service update (RM26721)
        this.applyStopsRealtime(serviceDetailStopsRealtime);
    }

    public applyServiceRealtime(update: RTServiceDepartureUpdate): void {
        const predictions = update.stops;
        if (predictions?.length) {
            this.applyStopsRealtime(stops => serviceStopsRealtime(stops, predictions));
        }
        this.realtime = {
            ...this.realtime,
            vehicle: newerVehicle(this.realtime.vehicle, update.realtimeVehicle)
        };
    }

    private applyStopsRealtime(stopsRealtime: (stops: ServiceStopLocation[]) => (StopRealtimeTimes | undefined)[]): void {
        const shapes = this.serviceDetail?.shapes;
        if (!shapes) {
            return;
        }
        const stops = shapes.flatMap(shape => shape.stops ?? []);
        stopsRealtime(stops).forEach((times, index) => {
            stops[index].realtime = times;
        });
        const boardingDeparture = boardingStop(shapes)?.realtime?.departure;
        if (boardingDeparture !== undefined) {
            this.realtime = { ...this.realtime, boardingDeparture };
        }
    }

    get realTimeDeparture(): number | undefined {
        return this.realtime.boardingDeparture || this._realTimeDeparture;
    }

    get actualStartTime(): number {
        return this.realTimeDeparture ? this.realTimeDeparture : this.startTime;
    }

    get realTimeArrival(): number | undefined {
        // return this.service && this.service.startTime ? this.service.startTime : this._realTimeArrival;
        return this._realTimeArrival;
    }

    get actualEndTime(): number | undefined {
        return this.realTimeArrival ? this.realTimeArrival : this.endTime;
    }

    get realtimeVehicle(): RealTimeVehicle | undefined {
        const initialVehicle = this.serviceDetail?.realtimeVehicle ?? this._realtimeVehicle;
        return newerVehicle(this.realtime.vehicle, initialVehicle);
    }

    get hasAlerts(): boolean {
        return this.alerts.length > 0;
    }

    get alertSeverity(): AlertSeverity {
        return alertSeverity(this.alerts);
    }

    public isWheelchairAccessible(): boolean | undefined {
        if (this.startStop && this.startStop.wheelchairAccessible === false ||
            this.endStop && this.endStop.wheelchairAccessible === false) {
            return false;
        }
        return this.wheelchairAccessible;
    }

    get lineText(): string | undefined {
        const origin = this.startPlatform ?? this.startStop?.shortName?.trim();
        const directionOrName = this.serviceDirection ? this.serviceDirection : this.serviceName;
        return origin ? origin + " · " + directionOrName : directionOrName;
    }

}

export default ServiceDeparture;
