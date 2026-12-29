/** The little of Home Assistant a card needs, so the unmaintained custom-card-helpers isn't a dependency. */

interface HassEntity {
    entity_id: string;
    state: string;
    attributes: Record<string, unknown>;
}

export interface HomeAssistant {
    states: Record<string, HassEntity | undefined>;
    callWS?<T>(message: Record<string, unknown>): Promise<T>;
    callService?(domain: string, service: string, data: Record<string, unknown>, target: { entity_id: string }): Promise<unknown>;
    /** A state in the viewer's language and with its unit. */
    formatEntityState?(state: HassEntity): string;
    formatEntityName?(state: HassEntity, parts: { type: "entity" | "device" }[]): string;
    language?: string;
    user?: { is_admin: boolean };
    /**
     * `time_format` is the user's choice of a 12- or 24-hour clock, or the language's own, or the system's. `first_weekday` is
     * a day's name in English, or `language`.
     */
    locale?: { language?: string; time_format?: "language" | "system" | "12" | "24"; first_weekday?: string };
    config?: { time_zone?: string };
}
