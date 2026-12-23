import type { Router } from '@arpadroid/services';
import { ResourceConfigType } from '../resource/resource.types.js';
import { ListFilterOptionsType } from './listFilter.types.js';

export type ListResourceConfigType = Partial<ResourceConfigType> & {
    currentPage?: number;
    hasSelection?: boolean;
    hasSelectionSave?: boolean;
    hasToggleSave?: boolean;
    isCollapsed?: boolean;
    isCollapsible?: boolean;
    isStatic?: boolean;
    itemsPerPage?: number;
    listComponent?: ListComponentType;
    pageParam?: string;
    perPageParam?: string;
    perPage?: number;
    perPageOptions?: ListFilterOptionsType[];
    mapItemId?: (_item: ListResourceItemType) => string;
    itemIdMap?: string;
    preProcessItem?: (_item: ListResourceItemType) => ListResourceItemType;
    preProcessNode?: (_node: ListResourceItemNodeType | undefined) => ListResourceItemNodeType | undefined;
    router?: Router;
    searchFields?: string[];
    searchParam?: string;
    sortByParam?: string;
    sortDirParam?: string;
    totalItems?: number;
    totalPages?: number;
};

export type ListResourceItemType = {
    id?: string | symbol;
    isSelected?: boolean;
    node?: ListResourceItemNodeType;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
} & Record<string, any>;

export type ListResourceItemNodeType = HTMLElement & {
    resourceItem?: ListResourceItemType;
    reRender?: () => void;
    setConfig: (config: Record<string, unknown>) => void;
    _config: Record<string, unknown>;
    setContent: (content: string) => void;
};

export type ListComponentType = HTMLElement & {
    controls?: HTMLElement & {
        reRender?: () => void;
    };
};
