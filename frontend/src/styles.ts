import { css } from "lit";

import { lookDialog, lookHeader, lookLine, lookMessage, lookPills, lookPlot, lookScroll, lookSegments } from "./look";
import { sideScrollStyles } from "./side-scroll";
import { ADVICE, GAP, PILLS, SLIDER } from "./types";

/** The card itself, its buttons and its tiles, the same on both cards. */
export const baseStyles = css`
    :host {
        display: block;
        --run-ground: color-mix(in srgb, var(--secondary-text-color) 6%, transparent);
        --run-hover: color-mix(in srgb, var(--secondary-text-color) 12%, transparent);
        --run-outline: color-mix(in srgb, var(--secondary-text-color) 35%, transparent);
        --run-info: var(--info-color, #039be5);
        --run-warning: var(--warning-color, #ffa600);
    }
    ha-card {
        display: flex;
        flex-direction: column;
        gap: ${GAP}px;
        box-sizing: border-box;
        padding: 16px;
        transition: none;
    }
    ha-card.narrow {
        padding: 12px;
        --look-pad: 12px;
    }
    ha-card > * {
        flex: none;
    }

    button {
        font: inherit;
        color: inherit;
        background: none;
        border: 0;
        padding: 0;
        cursor: pointer;
    }
    button:focus-visible,
    input:focus-visible,
    [role="slider"]:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 1px;
    }
    ha-icon {
        display: flex;
    }

    .icon-button {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        color: var(--secondary-text-color);
        --mdc-icon-size: 20px;
    }
    /* The icon ends where the parts under it do. */
    .look-header .icon-button {
        margin-inline-end: -6px;
    }
    .look-header .icon-button:not(:last-child) {
        margin-inline-end: 0;
    }
    .look-header .icon-button.close {
        width: 40px;
        height: 40px;
        margin-inline-end: -10px;
    }

    .tile {
        box-sizing: border-box;
        min-width: 0;
        padding: 8px 10px;
        border-radius: 12px;
        background: var(--run-ground);
        text-align: start;
        overflow: hidden;
    }
    .tile small,
    .tile b {
        display: block;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .tile small {
        font-size: 12px;
        line-height: 16px;
        color: var(--secondary-text-color);
    }
    .tile b {
        font-size: 24px;
        line-height: 30px;
        font-weight: 400;
    }
    .tile i {
        font-style: normal;
        font-size: 13px;
        color: var(--secondary-text-color);
    }
    .narrow .tile {
        padding-inline: 8px;
    }
    .narrow .tile b {
        font-size: 20px;
    }
    .narrow .tile i {
        font-size: 12px;
    }

    @media (hover: hover) {
        .icon-button:hover {
            color: var(--primary-text-color);
            background: var(--run-hover);
        }
    }
`;

export const cardStyles = [
    lookHeader,
    lookScroll,
    lookPills,
    lookSegments,
    lookPlot,
    lookMessage,
    lookDialog,
    lookLine,
    sideScrollStyles,
    baseStyles,
    css`
        /* The line */
        ha-card.line {
            padding: 0;
            gap: 0;
        }
        ha-card.line > .look-message {
            padding: 0 12px;
        }
        .look-line {
            cursor: pointer;
            border-radius: calc(var(--ha-card-border-radius, 12px) - 1px);
        }
        .look-line:focus-visible {
            outline: 2px solid var(--primary-color);
            outline-offset: -2px;
        }
        .look-line .cost {
            color: var(--run-cost);
        }
        .look-line.waits {
            --look-state: var(--run-info);
        }
        .look-line.best {
            --look-state: var(--success-color, #43a047);
        }
        .look-line.issue {
            --look-state: var(--run-warning);
        }
        .look-dialog.whole {
            padding: 0;
            max-height: calc(100dvh - 16px);
            overflow: hidden auto;
            /* Without this the browser draws its own bar in place of the one below. */
            scrollbar-color: auto;
        }
        .look-dialog.whole::-webkit-scrollbar {
            width: 4px;
        }
        .look-dialog.whole::-webkit-scrollbar-thumb {
            border-radius: 999px;
            background: color-mix(in srgb, var(--secondary-text-color) 45%, transparent);
        }
        .look-dialog.whole::-webkit-scrollbar-thumb:hover {
            background: var(--secondary-text-color);
        }
        @supports not selector(::-webkit-scrollbar) {
            .look-dialog.whole {
                scrollbar-width: thin;
                scrollbar-color: color-mix(in srgb, var(--secondary-text-color) 45%, transparent) transparent;
            }
        }
        .look-dialog.whole > * {
            flex: none;
            width: 100%;
        }
        /* The whole card in the line's dialog draws no frame of its own, as the dialog is its card. The background is set
           itself, not as its variable, which a dialog inside the card reads for its own. */
        :host([in-dialog]) ha-card {
            --ha-card-border-width: 0;
            --ha-card-box-shadow: none;
            background: none;
        }
        /* The header. In the menu's layout a button covers its texts. */
        .head {
            position: relative;
        }
        .look-sub {
            height: 16px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .running {
            --look-state: var(--run-info);
        }
        .cover {
            position: absolute;
            inset: 0 40px 0 0;
            border-radius: 8px;
        }
        .opens {
            display: inline-flex;
            vertical-align: middle;
            color: var(--secondary-text-color);
            --mdc-icon-size: 20px;
        }
        .look-sub .opens {
            --mdc-icon-size: 16px;
        }
        /* Over the button that covers the header in the menu's layout. */
        .icon-button.warning {
            position: relative;
            color: var(--run-warning);
        }

        /* A row of pills keeps its place without any, except during a run. */
        .look-pills {
            flex-wrap: nowrap;
            height: 26px;
        }
        /* The program of the run under way, which can't be chosen. */
        .look-pill.runs {
            border-color: var(--run-info);
            color: var(--run-info);
            background: color-mix(in srgb, var(--run-info) 12%, transparent);
            cursor: default;
        }

        /* The banner and the tiles */
        .advice {
            height: ${ADVICE}px;
            display: flex;
            flex-direction: column;
            gap: ${GAP}px;
        }
        /* Without pills over it. */
        .advice.tall {
            height: ${PILLS + GAP + ADVICE}px;
        }
        .banner {
            flex: 1 1 0;
            min-height: 0;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 0 12px;
            border-radius: 12px;
            --tone: var(--run-info);
            background: color-mix(in srgb, var(--tone) 14%, transparent);
            --mdc-icon-size: 24px;
        }
        .banner > ha-icon {
            flex: none;
            color: var(--tone);
        }
        .banner.issue {
            --tone: var(--run-warning);
        }
        .banner-text {
            flex: 1 1 auto;
            min-width: 0;
        }
        .banner .power {
            flex: none;
            font-size: 16px;
            line-height: 24px;
            font-weight: 500;
            white-space: nowrap;
        }
        .banner b {
            display: block;
            font-size: 20px;
            line-height: 24px;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .banner small {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
            font-size: 12px;
            line-height: 16px;
            color: var(--secondary-text-color);
        }
        .banner small > span:not(.together) {
            display: block;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .together {
            white-space: nowrap;
        }
        .tiles {
            flex: none;
            display: grid;
            grid-auto-flow: column;
            grid-auto-columns: minmax(0, 1fr);
            gap: 8px;
            height: 62px;
        }
        button.tile {
            padding: 7px 9px;
            border: 1px solid var(--run-outline);
            background: none;
        }
        .tiles button.tile b {
            margin-top: 2px;
            font-size: 16px;
            line-height: 24px;
            font-weight: 500;
        }
        .tiles button.tile b.long {
            font-size: 13px;
            line-height: 14px;
            white-space: normal;
        }
        .narrow .tiles button.tile:nth-last-child(n + 3) b,
        .narrow .tiles button.tile:nth-last-child(n + 3) ~ button.tile b {
            font-size: 14px;
        }

        /* The chart */
        .chart {
            flex: 1 1 0;
            min-height: 0;
            display: flex;
            flex-direction: column;
        }
        .look-plot {
            flex: 1 1 0;
            min-height: 0;
        }
        .look-plot[role="slider"] {
            cursor: grab;
            touch-action: pan-y;
        }
        .look-plot svg {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
        }
        .price {
            opacity: 0.38;
        }
        .price.under {
            opacity: 0.2;
        }
        .grid,
        .zero {
            stroke: var(--secondary-text-color);
            stroke-opacity: 0.16;
        }
        .zero {
            stroke-opacity: 0.5;
        }
        .limit {
            stroke-dasharray: 4 4;
            stroke-opacity: 0.8;
        }
        .lit {
            fill: var(--primary-color);
            opacity: 0.2;
        }
        .load.ahead {
            opacity: 0.45;
        }
        .outline {
            fill: none;
            stroke: var(--primary-text-color);
            stroke-width: 1;
            stroke-linejoin: round;
        }
        .handle {
            stroke: var(--primary-color);
            stroke-width: 2;
        }
        .left-out {
            fill: var(--card-background-color, #fff);
            opacity: 0.72;
        }
        .look-plate.times {
            top: 4px;
            transform: translateX(-50%);
            padding: 0 5px;
            font-size: 11px;
            line-height: 18px;
            color: var(--primary-text-color);
        }
        .axis {
            flex: none;
            position: relative;
            height: 18px;
            font-size: 10.5px;
            line-height: 14px;
            color: var(--secondary-text-color);
        }
        .axis span {
            position: absolute;
            top: 4px;
            transform: translateX(-50%);
            white-space: nowrap;
        }

        /* The range, or a run's progress in its place */
        .range {
            position: relative;
            height: ${SLIDER}px;
            margin: 0 10px;
            touch-action: pan-y;
        }
        .chart,
        .range {
            user-select: none;
            -webkit-user-select: none;
        }
        .range.progress {
            margin: 0;
        }
        .track {
            position: absolute;
            inset: 5px 0 auto;
            height: 12px;
            border-radius: 6px;
            overflow: hidden;
            background-color: var(--run-hover);
        }
        .progress .track {
            top: 9px;
            height: 4px;
            border-radius: 2px;
            background-color: color-mix(in srgb, var(--secondary-text-color) 14%, transparent);
        }
        .progress .track div {
            height: 100%;
            background: var(--run-info);
            transition: width 0.6s ease-out;
        }
        .window {
            position: absolute;
            top: 3px;
            height: 16px;
            box-sizing: border-box;
            border: solid var(--primary-color);
            border-width: 2px 0;
            cursor: grab;
        }
        .thumb {
            position: absolute;
            top: 0;
            box-sizing: border-box;
            width: 22px;
            height: 22px;
            margin-left: -11px;
            border-radius: 50%;
            border: 3px solid var(--card-background-color, #fff);
            background: var(--primary-color);
            box-shadow: 0 0 0 1px var(--primary-color);
            cursor: ew-resize;
        }
        .range > span {
            position: absolute;
            top: 23px;
            transform: translateX(-50%);
            font-size: 11px;
            line-height: 15px;
            white-space: nowrap;
        }
        .range > .first,
        .range > .last {
            transform: none;
        }
        .range > .first {
            left: -10px;
        }
        .range > .last {
            right: -10px;
        }
        .progress > span {
            transform: none;
            color: var(--secondary-text-color);
        }

        /* A device's row, a run's and a program's */
        .others {
            box-sizing: border-box;
            margin-inline-start: -6px;
            padding-inline-start: 6px;
        }
        .others::-webkit-scrollbar-track,
        .look-dialog .look-scroll::-webkit-scrollbar-track {
            margin-block: 8px;
        }
        .item {
            border-top: 1px solid var(--divider-color);
        }
        .look-dialog .item:first-child {
            border-top: 0;
        }
        .row {
            position: relative;
            isolation: isolate;
            box-sizing: border-box;
            width: 100%;
            height: 48px;
            display: flex;
            align-items: center;
            gap: 10px;
            text-align: start;
            font-size: 14px;
            line-height: 20px;
            color: var(--primary-text-color);
        }
        .row::after {
            content: "";
            position: absolute;
            inset: 2px -4px;
            z-index: -1;
            border-radius: 8px;
        }
        .row:focus-visible {
            outline: none;
        }
        .row:focus-visible::after {
            outline: 2px solid var(--primary-color);
            outline-offset: -2px;
        }
        .row-text {
            flex: 1 1 0;
        }
        .row-text,
        .row-end {
            min-width: 0;
        }
        .row-text > *,
        .row-end > * {
            display: block;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-weight: 400;
        }
        .row small {
            font-size: 12px;
            line-height: 16px;
            color: var(--secondary-text-color);
        }
        .row-end {
            flex: none;
            max-width: 50%;
            text-align: end;
        }
        .row-end b {
            font-weight: 500;
        }
        .row .warns,
        .look-line .warns {
            color: var(--run-warning);
        }
        .row.current .row-text b {
            color: var(--primary-color);
        }
        .ignored > .row > * {
            opacity: 0.5;
        }
        .small-curve {
            flex: none;
            width: 64px;
            height: 26px;
        }
        .small-curve path {
            fill: var(--secondary-text-color);
            opacity: 0.8;
        }
        .narrow .small-curve {
            display: none;
        }

        /* The dialogs */
        .look-dialog {
            padding: 16px;
            gap: 8px;
            overflow: hidden;
        }
        .narrow .look-dialog {
            padding: 12px;
        }
        .look-dialog .look-header {
            height: 40px;
        }
        .look-dialog .look-scroll {
            flex: 1 1 auto;
            min-height: 0;
            margin-inline-start: -6px;
            padding-inline-start: 6px;
        }
        .look-dialog > .look-message {
            padding: 16px 0;
        }
        .look-dialog.menu {
            padding: 4px 12px;
            --look-pad: 12px;
        }
        /* In 12 px of padding the scrollbar is 1 px out of its middle, so it stays off a row's lit area. */
        :is(.narrow, .look-dialog.menu) .look-scroll {
            --look-before-bar: 5px;
        }
        .tabs {
            flex: none;
            display: flex;
            gap: 4px;
            border-bottom: 1px solid var(--divider-color);
        }
        .tabs button {
            margin-bottom: -1px;
            padding: 6px 10px;
            border-bottom: 2px solid transparent;
            font-size: 13px;
            line-height: 20px;
            color: var(--secondary-text-color);
        }
        .tabs button.on {
            border-color: var(--primary-color);
            color: var(--primary-color);
            font-weight: 500;
        }
        .edit {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 2px 0 12px;
        }
        .edit .look-pills {
            flex-wrap: wrap;
            height: auto;
        }
        .edit form {
            display: flex;
            gap: 8px;
        }
        .edit input {
            flex: 1 1 0;
            min-width: 0;
            box-sizing: border-box;
            height: 32px;
            padding: 0 10px;
            border: 1px solid var(--divider-color);
            border-radius: 8px;
            background: var(--run-ground);
            font: inherit;
            font-size: 13px;
            color: var(--primary-text-color);
        }
        .save {
            flex: none;
            height: 32px;
            padding: 0 14px;
            border-radius: 999px;
            background: var(--primary-color);
            color: var(--text-primary-color, #fff);
            font-size: 13px;
            font-weight: 500;
        }
        .actions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }
        .action {
            display: flex;
            align-items: center;
            gap: 6px;
            height: 32px;
            padding: 0 12px 0 10px;
            border-radius: 8px;
            background: color-mix(in srgb, var(--primary-text-color) 12%, transparent);
            font-size: 13px;
            font-weight: 500;
        }
        .action ha-icon {
            --mdc-icon-size: 18px;
            line-height: 0;
        }
        .action.removes {
            background: color-mix(in srgb, var(--error-color, #db4437) 15%, transparent);
        }
        .hint {
            font-size: 12px;
            line-height: 16px;
            color: var(--secondary-text-color);
        }
        .wrong {
            font-size: 12px;
            line-height: 16px;
            color: var(--error-color, #db4437);
        }

        @media (hover: hover) {
            .icon-button.warning:hover,
            .cover:hover ~ * .opens,
            .tabs button:not(.on):hover {
                color: var(--primary-text-color);
            }
            button.tile:hover,
            button.row:hover::after {
                background: var(--run-hover);
            }
            .look-pill.runs:hover {
                border-color: var(--run-info);
            }
            .action:hover {
                background: color-mix(in srgb, var(--primary-text-color) 20%, transparent);
            }
            .action.removes:hover {
                background: color-mix(in srgb, var(--error-color, #db4437) 26%, transparent);
            }
            .save:hover {
                filter: brightness(1.1);
            }
        }
        @media (prefers-reduced-motion: reduce) {
            .progress .track div {
                transition: none;
            }
        }
    `,
];
