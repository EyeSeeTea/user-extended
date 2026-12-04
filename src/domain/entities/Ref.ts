export type Id = string;

export interface Ref {
    id: Id;
}

export interface NamedRef extends Ref {
    name: string;
}

export interface TranslatableRef extends NamedRef {
    translatedName?: string;
}

export function getTranslatedName(ref: TranslatableRef): string {
    return ref.translatedName ?? ref.name;
}

export function getId(ref: Ref) {
    return ref.id;
}
