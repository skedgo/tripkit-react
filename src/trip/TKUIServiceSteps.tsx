import * as React from "react";
import {TKUIWithClasses, TKUIWithStyle} from "../jss/StyleHelper";
import classNames from "classnames";
import {connect, mapperFromFunction} from "../config/TKConfigHelper";
import {TKComponentDefaultConfig, TKUIConfig} from "../config/TKUIConfig";
import {tKUIServiceStepsDefaultStyle} from "./TKUIServiceSteps.css";
import ServiceShape from "../model/trip/ServiceShape";
import ServiceStopLocation from "../model/ServiceStopLocation";
import DateTimeUtil from "../util/DateTimeUtil";

export interface IClientProps extends TKUIWithStyle<IStyle, IProps> {
    steps: ServiceShape[];
    serviceColor: string;
    timezone: string;
}

interface IProps extends IClientProps, TKUIWithClasses<IStyle, IProps> {}

type IStyle = ReturnType<typeof tKUIServiceStepsDefaultStyle>


export type TKUIServiceStepsProps = IProps;
export type TKUIServiceStepsStyle = IStyle;

const config: TKComponentDefaultConfig<IProps, IStyle> = {
    render: props => <TKUIServiceSteps {...props}/>,
    styles: tKUIServiceStepsDefaultStyle,
    classNamePrefix: "TKUIServiceSteps"
};

class TKUIServiceSteps extends React.Component<IProps, {}> {

    private static count = 0;
    private id: string;

    constructor(props: IProps) {
        super(props);
        this.id = "trip-segment-steps-" + TKUIServiceSteps.count++;
    }

    public render(): React.ReactNode {
        const {steps, classes, timezone, t} = this.props;
        const format = (time: number) => DateTimeUtil.momentFromTimeTZ(time * 1000, timezone).format(DateTimeUtil.timeFormat(false));
        const stops: ServiceStopLocation[] = [];
        // Array mapping stop index to the 'travelled' flag of it's shape.
        const travelledStops: boolean[] = [];
        steps.forEach(shape => {
            const shapeStops = shape.stops || [];
            stops.push(...shapeStops);
            shapeStops.forEach(() => travelledStops.push(shape.travelled));
        });
        const stepElements = stops.map((stop: ServiceStopLocation, stopI: number) => {
            const timetableTime = stop.departure ? stop.departure : stop.arrival;
            const realtimeTime = stop.departure ? stop.realtime?.departure : stop.realtime?.arrival;
            const leftLabel = realtimeTime ? format(realtimeTime) : timetableTime ? format(timetableTime) : "";
            // Colours as in TKUIServiceDepartureRow, which doesn't highlight early times either.
            const realtimeDiffInMinutes = realtimeTime && timetableTime ?
                Math.floor(realtimeTime / 60) - Math.floor(timetableTime / 60) : undefined;
            const ariaLabel = stop.name + ", " + t("At.X", {0: leftLabel}) + ". ";
            const travelledStop = travelledStops[stopI];
            const firstStop = stopI === 0;
            const firstTravelledStop = travelledStop && (stopI === 0 || !travelledStops[stopI - 1]);
            const lastStop = stopI === stops.length - 1;
            const lastTravelledStop = travelledStop && (stopI === stops.length - 1 || !travelledStops[stopI + 1]);
            return (
                <div className={classes.step}
                     key={stopI}
                     tabIndex={0}
                     aria-label={ariaLabel}
                >
                    <div className={classNames(classes.leftLabel,
                        realtimeDiffInMinutes === 0 && classes.onTime,
                        realtimeDiffInMinutes !== undefined && realtimeDiffInMinutes > 0 &&
                        (realtimeDiffInMinutes > 5 ? classes.veryDelayed : classes.delayed))}>
                        {leftLabel}
                    </div>
                    <div className={classes.linePanel}>
                        <div className={classNames(classes.line, travelledStop && !firstTravelledStop && classes.travelled,
                            (!travelledStop || firstTravelledStop) && !firstStop && classes.untravelled,
                            firstTravelledStop && "TKUIServiceSteps-firstTravelledStop")}/>
                        <div className={classNames(classes.circle,
                            travelledStop && classes.travelled, !travelledStop && classes.untravelled)}>
                            <div/>
                        </div>
                        <div className={classNames(classes.line, travelledStop && !lastTravelledStop && classes.travelled,
                            (!travelledStop || lastTravelledStop) && !lastStop && classes.untravelled)}/>
                    </div>
                    <div className={classes.rightLabel}>
                        {stop.name}
                    </div>
                </div>
            );
        });
        return (
            <div id={this.id}>
                {stepElements}
            </div>
        );
    }
}

export default connect((config: TKUIConfig) => config.TKUIServiceSteps, config,
    mapperFromFunction((clientProps: IClientProps) => clientProps));