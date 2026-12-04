import { describe, expect, it } from "vitest";
import { getTranslatedName } from "../Ref";

const ROLE_NAME = "Antenatal care program";
const TRANSLATED_ROLE_NAME = "Programa de atención prenatal";

describe("getTranslatedName", () => {
    it("returns the translated name when the reference carries one", () => {
        expect(getTranslatedName({ id: "role-1", name: ROLE_NAME, translatedName: TRANSLATED_ROLE_NAME })).toBe(
            TRANSLATED_ROLE_NAME
        );
    });

    it("falls back to the name when there is no translation", () => {
        expect(getTranslatedName({ id: "role-1", name: ROLE_NAME })).toBe(ROLE_NAME);
    });
});
