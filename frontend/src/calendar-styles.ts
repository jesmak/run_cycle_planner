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
            font-size: 12px;
            line-height: 16px;
            white-space: nowrap;
            color: var(--secondary-text-color);
        }
        .step .icon-button:disabled {
            opacity: 0.3;
            cursor: default;
            background: none;
            color: var(--secondary-text-color);
        }

        /* The calendar has all the height the other parts leave. */
        .calendar {
            flex: 1 1 0;
            min-height: 0;
            padding: 8px;
            font-size: 10.5px;
            line-height: 15px;
            color: var(--secondary-text-color);
        }
        .calendar > * {
            height: 100%;
        }
        .mark {
            display: block;
            min-width: 0;
        }
        .mark.run {
            border-radius: 999px;
            background: var(--run-info);
        }
        .mark.on,
        .mark:focus-visible {
            outline: 2px solid var(--primary-text-color);
            outline-offset: 0;
        }
        .today {
            color: var(--primary-text-color);
        }

        .week {
            display: grid;
            grid-template-columns: max-content minmax(0, 1fr);
            grid-template-rows: repeat(7, minmax(0, 1fr)) 15px;
            column-gap: 8px;
        }
        .week > span {
            display: flex;
            align-items: center;
            white-space: nowrap;
        }
        .week > .today {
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
        .axis {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
        }

        .month {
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
        .dots .run {
            width: var(--dot);
            height: var(--dot);
        }
        .mark.count {
            padding: 0 6px;
            border-radius: 999px;
            color: var(--primary-text-color);
            background: color-mix(in srgb, var(--run-info) 45%, transparent);
        }

        .year {
            display: grid;
            grid-template-columns: max-content repeat(31, minmax(0, 1fr));
            grid-template-rows: repeat(12, minmax(0, 1fr)) 15px;
            gap: 2px;
        }
        .year > span {
            display: flex;
            align-items: center;
            padding-inline-end: 4px;
        }
        .year > .number {
            grid-row: 13;
            padding: 0;
            overflow: visible;
            white-space: nowrap;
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
            padding: 6px 10px;
        }
        .tiles .tile b {
            /* A unit in its smaller text would make the line higher than in a tile without one. */
            height: 26px;
            font-size: 20px;
            line-height: 26px;
        }
        .tiles .tile i {
            font-size: 12px;
        }
        .tiles .tile .detail {
            font-size: 11px;
            line-height: 14px;
        }
        .tiles.of-5 .tile {
            padding-inline: 8px;
        }
        @container (max-width: 385px) {
            .of-4 .tile {
                flex-basis: 40%;
            }
        }
        @container (max-width: 465px) {
            .of-5 .tile {
                flex-basis: 30%;
            }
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
        .narrow .calendar {
            padding: 6px;
        }
        .narrow .dots {
            gap: 2px;
            --dot: 7px;
        }
        .narrow .dots.many {
            --dot: 5px;
        }
        .narrow .day {
            padding: 1px 3px;
        }
        .narrow .year {
            gap: 1px;
        }
        .narrow .square {
            border-radius: 2px;
        }

        @media (hover: hover) {
            .mark:hover {
                outline: 2px solid var(--primary-text-color);
                outline-offset: 0;
            }
            .step .icon-button:disabled:hover {
                background: none;
                color: var(--secondary-text-color);
            }
        }
    `,
];
