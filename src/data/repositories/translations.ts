import { LocaleCode } from "../../domain/entities/UserProps";
import { Maybe } from "../../types/utils";

export type D2Translation = Readonly<{ property: string; locale: string; value: string }>;

export type TranslatableProperty = "NAME" | "DESCRIPTION";

export function getTranslatedProperty<Fallback extends Maybe<string>>(options: {
    translations: ReadonlyArray<D2Translation>;
    property: TranslatableProperty;
    localeCode: LocaleCode;
    fallback: Fallback;
}): string | Fallback {
    const { translations, property, localeCode, fallback } = options;
    if (!localeCode) return fallback;

    const translated = translations
        .find(translation => translation.property === property && translation.locale === localeCode)
        ?.value.trim();

    return translated || fallback;
}
