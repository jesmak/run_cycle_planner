/** The smallest of 1, 2, 2.5 and 5 times a power of ten that is at least the value. */
export function niceUp(value: number): number {
    if (!(value > 0)) {
        return 0;
    }
    const power = 10 ** Math.floor(Math.log10(value));
    const lead = value / power;
    // A hair's allowance, as a division can leave 2.0000000001 of what is 2.
    return (lead <= 1.000001 ? 1 : lead <= 2.000001 ? 2 : lead <= 2.500001 ? 2.5 : lead <= 5.000001 ? 5 : 10) * power;
}

/** The decimals a scale's numbers need for its step to show, as 0.0005 and 0.001 are both 0.001 at three. */
export function decimals(step: number): number {
    if (!(step > 0)) {
        return 0;
    }
    const power = Math.floor(Math.log10(step));
    // A step of 2.5 has one decimal more than its power of ten.
    const half = Math.abs(step / 10 ** power - 2.5) < 0.001 ? 1 : 0;
    return Math.min(Math.max(-power + half, 0), 6);
}
