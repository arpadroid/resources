import type ListFilter from './listFilter.js';
import ListResource, { ListResourceItemType } from './listResource.js';

export type ListFilterOptionType = {
    value: unknown;
    label?: string;
    isActive?: boolean;
};

export type ListFilterOptionsType = ListFilterOptionType[];

export interface ListFilterConfigType {
    filter?: (item: ListResourceItemType, value: unknown) => boolean;
    alias?: string;
    resource?: ListResource;
    allowClear?: boolean;
    defaultValue?: unknown;
    queryName?: string;
    isURLFilter?: boolean;
    isOnlyURLFilter?: boolean;
    isRequestFilter?: boolean;
    urlParamName?: string;
    hasLocalStorage?: boolean;
    canClear?: boolean;
    callback?: (value: unknown, key?: string, filter?: ListFilter) => void;
    preProcessQueryParam?: (value: unknown) => void;
    preProcessValue?: (value: unknown, filter: ListFilter) => void;
}
