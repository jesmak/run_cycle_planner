import { css } from "lit";

import { lookHeader, lookMessage, lookPills, lookPlot, lookSegments, lookTip } from "./look";
import { sideScrollStyles } from "./side-scroll";
import { baseStyles } from "./styles";
import { CALENDAR_TILE } from "./types";

export const calendarStyles = [
    lookHeader,
    lookPills,
    lookSegments,
    lookPlot,
    lookTip,
    lookMessage,
    sideScrollStyles,
    baseStyles,
    css`
        ha-card {
            position: relative;
            --dot: 12px;
        }
        .look-side-scroll {
            flex-wrap: nowrap;
            height: 28px;
            align-items: center;
        }

        .step {
            flex: none;
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 13px;
            white-space: nowrap;
            color: var(--secondary-text-color);
        }
        /* Centred on its capitals rather than its line box, so it is level with the chevrons. */
        .step span {
            min-width: 56px;
            text-align: center;
            text-box: trim-both cap alphabetic;
        }
        .step .icon-button:disabled {
            opacity: 0.3;
            cursor: default;
            background: none;
            color: var(--secondary-text-color);
        }

        /* The calendar has all the height the other parts leave. */
        .chart {
            flex: 1 1 0;
            min-height: 0;
            display: grid;
            grid-template-rows: minmax(0, 1fr);
            grid-auto-rows: 18px;
            font-size: 10.5px;
            line-height: 15px;
            color: var(--secondary-text-color);
            --plot-pad: 8px;
        }
        .calendar {
            padding: var(--plot-pad);
        }
        /* The axis under the plot has the plot's own columns. */
        .axis {
            padding-inline: calc(var(--plot-pad) + 1px);
            line-height: 18px;
            white-space: nowrap;
        }
        .week > *,
        .year > * {
            grid-column: 1 / -1;
            display: grid;
            grid-template-columns: subgrid;
        }
        .mark {
            display: block;
            min-width: 0;
        }
        .mark.run {
            border-radius: 999px;
            background: var(--run-info);
        }
        .mark.on {
            outline: 2px solid var(--primary-color);
            outline-offset: 1px;
        }
        .today {
            color: var(--primary-text-color);
        }

        .week {
            grid-template-columns: max-content minmax(0, 1fr);
            column-gap: 8px;
        }
        .week > .calendar {
            grid-template-rows: repeat(7, minmax(0, 1fr));
        }
        .week > .calendar > span {
            display: flex;
            align-items: center;
            white-space: nowrap;
        }
        .week > .calendar > .today {
            font-weight: 600;
        }
        .hours {
            position: relative;
            border-top: 1px solid var(--run-hover);
            background: repeating-linear-gradient(90deg, var(--run-hover) 0 1px, transparent 1px 25%);
        }
        .hours .run {
            position: absolute;
            top: calc(50% - var(--dot) / 2);
            height: var(--dot);
        }
        .ticks {
            grid-column: 2;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
        }

        .month > .calendar {
            display: grid;
            grid-template-columns: repeat(7, minmax(0, 1fr));
            grid-template-rows: 15px;
            grid-auto-rows: minmax(0, 1fr);
            gap: 3px;
        }
        .weekday {
            text-align: center;
        }
        .day {
            display: flex;
            flex-direction: column;
            padding: 1px 4px;
            border-radius: 6px;
            background: var(--run-ground);
        }
        .day.today {
            box-shadow: inset 0 0 0 1px var(--secondary-text-color);
        }
        .day > span {
            line-height: 13px;
        }
        .dots {
            flex: 1;
            display: flex;
            flex-wrap: wrap;
            align-content: center;
            gap: 3px;
            --dot: 9px;
        }
        .dots.many {
            gap: 2px;
            --dot: 7px;
        }
        .dots.most {
            gap: 2px;
            --dot: 5px;
        }
        .dots .run {
            width: var(--dot);
            height: var(--dot);
        }
        .mark.count {
            padding: 0 6px;
            line-height: 15px;
            border-radius: 999px;
            color: var(--primary-text-color);
            background: color-mix(in srgb, var(--run-info) 45%, transparent);
        }

        .year {
            --gap: 2px;
            /* The last column stands for the plot's padding, which would otherwise be taken from the 31st. */
            grid-template-columns: max-content repeat(31, minmax(0, 1fr)) calc(var(--plot-pad) + 1px - var(--gap));
            column-gap: var(--gap);
        }
        .year > * {
            padding-inline-end: 0;
        }
        .year > .calendar {
            grid-template-rows: repeat(12, minmax(0, 1fr));
            row-gap: var(--gap);
        }
        .year > .calendar > span {
            display: flex;
            align-items: center;
            padding-inline-end: 4px;
        }
        .year > .axis > span {
            grid-row: 1;
            width: 0;
        }
        .square {
            border-radius: 3px;
            background: var(--run-hover);
        }
        .square.mark {
            background: color-mix(in srgb, var(--run-info) var(--strength), transparent);
        }
        .square.coming {
            opacity: 0.4;
        }

        /* All on one line where they fit, and otherwise on two. */
        .fits {
            container-type: inline-size;
        }
        .tiles {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .tiles .tile {
            flex: 1 1 0;
            height: ${CALENDAR_TILE}px;
        }
        /* A unit in its smaller text would make the line higher than in a tile without one. */
        .tiles .tile b {
            height: 30px;
        }
        .tiles .tile .detail {
            font-size: 11px;
            line-height: 14px;
        }
        @container (max-width: 430px) {
            .of-4 .tile {
                flex-basis: 40%;
            }
        }
        .of-5 .tile {
            flex-basis: 30%;
        }

        .look-tip {
            max-width: calc(100% - 12px);
        }
        .look-tip b {
            font-weight: 600;
        }
        .look-tip table {
            width: 100%;
            border-collapse: collapse;
        }
        .look-tip td {
            padding: 0;
            vertical-align: top;
        }
        .look-tip td:first-child {
            padding-inline-end: 12px;
            color: var(--secondary-text-color);
        }
        .look-tip td:last-child {
            text-align: end;
        }
        .look-tip td {
            white-space: normal;
        }
        .look-tip .list td {
            white-space: nowrap;
            color: var(--primary-text-color);
        }
        .look-tip .list td:nth-child(2) {
            padding-inline-end: 12px;
            white-space: normal;
        }
        .look-tip .more {
            color: var(--secondary-text-color);
        }

        .narrow {
            --dot: 9px;
        }
        .narrow .chart {
            --plot-pad: 6px;
        }
        .narrow .dots {
            gap: 2px;
            --dot: 7px;
        }
        .narrow .dots.many,
        .narrow .dots.most {
            --dot: 5px;
        }
        .narrow .day {
            padding: 0 3px;
        }
        .narrow .year {
            --gap: 1px;
        }
        .narrow .square {
            border-radius: 2px;
        }

        @media (hover: hover) {
            .mark.run:not(.on):hover {
                box-shadow: 0 0 0 3px var(--run-hover);
            }
            /* These are filled already, so a tint would barely show. */
            .mark.count:not(.on):hover,
            .mark.square:not(.on):hover {
                box-shadow: inset 0 0 0 1px var(--secondary-text-color);
            }
            .step .icon-button:disabled:hover {
                background: none;
                color: var(--secondary-text-color);
            }
        }
    `,
];
