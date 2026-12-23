import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { clearServices, setService } from '@arpadroid/context';
import ListResource from './listResource.js';
import { getResource, removeResource } from '../resource/resource.js';

beforeEach(() => {
    clearServices();
    setService(
        'router',
        /** @type {any} */ ({
            go: jest.fn(async (/** @type {string} */ path) => {
                window.history.pushState({}, '', path);
                return path;
            }),
            getRoute: () => window.location.href,
            isPopState: () => false,
            on: jest.fn(),
            off: jest.fn()
        })
    );
    window.history.replaceState({}, '', '/items');
    localStorage.clear();
});

afterEach(() => {
    removeResource('test-list');
    clearServices();
    localStorage.clear();
});

/**
 * @param {ListResource} resource
 * @param {import('./listResource.types.js').ListResourceItemType[]} items
 */
async function setStaticItems(resource, items) {
    const operation = resource.setItems(items);
    await jest.runAllTimersAsync();
    await operation;
}

describe('ListResource', () => {
    it('registers and processes static list items', async () => {
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            itemsPerPage: 20,
            preProcessItem: item => ({ ...item, processed: true })
        });

        const setItems = resource.setItems([{ id: 'one', title: 'One' }]);
        await jest.runAllTimersAsync();
        await setItems;
        await resource.fetch();

        expect(resource.getItems()).toEqual([
            expect.objectContaining({ id: 'one', title: 'One', processed: true })
        ]);
        expect(getResource('test-list')).toBe(resource);
    });

    it('keeps item lookups consistent through add, update, and remove operations', async () => {
        const resource = new ListResource({ id: 'test-list', isStatic: true });
        await setStaticItems(resource, [{ id: 'one', title: 'One' }]);

        resource.addItem({ id: 'two', title: 'Two' }, false);
        resource.updateItem({ id: 'two', title: 'Updated' }, false);
        resource.removeItem({ id: 'one' }, false);

        expect(resource.getItem('two')).toEqual(expect.objectContaining({ title: 'Updated' }));
        expect(resource.getItem('one')).toBeUndefined();
        expect(resource.getItems().map(item => item.id)).toEqual(['two']);
    });

    it('searches, sorts, and paginates static items', async () => {
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            itemsPerPage: 2,
            searchFields: ['title']
        });
        await setStaticItems(resource, [
            { id: 'one', title: 'Alpha' },
            { id: 'two', title: 'Beta' },
            { id: 'three', title: 'Gamma' },
            { id: 'four', title: 'Delta' }
        ]);
        resource.addSearchFilter('search').setValue('a');
        resource.addSortFilter('sortBy').setValue('title');
        const sortDirection = resource.addSortDirFilter('sortDir');
        expect(sortDirection).toBeDefined();
        sortDirection?.setValue('asc');
        resource.setCurrentPage(2);
        const staticItems = resource._getItems();

        expect(staticItems?.map(item => item.title)).toEqual(['Delta', 'Gamma']);
        expect(resource.getTotalItems()).toBe(4);
        expect(resource.getItemRange()).toEqual([3, 4]);
    });

    it('preserves active selection state and saved selections', async () => {
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            hasSelection: true,
            hasSelectionSave: true
        });
        await setStaticItems(resource, [{ id: 'one', title: 'One' }]);
        const item = resource.getItem('one');

        resource.selectItem(item);

        expect(resource.hasSelections()).toBe(true);
        expect(resource.isSelected(item)).toBe(true);
        expect(resource.getSelectedIds()).toEqual(['one']);
        expect(JSON.parse(localStorage.getItem('test-list-selected') ?? '[]')).toEqual([
            expect.objectContaining({ id: 'one' })
        ]);

        resource.deselectItem(item);
        expect(resource.hasSelections()).toBe(false);
        expect(resource.isSelected(item)).toBe(false);
    });

    it('reports no results when a static search has no matches', async () => {
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            itemsPerPage: 20,
            searchFields: ['title']
        });
        await setStaticItems(resource, [{ id: 'one', title: 'Alpha' }]);
        resource.addSearchFilter('search').setValue('missing');

        expect(resource._getItems()?.map(item => item.title)).toEqual(['Alpha']);
        expect(resource.hasResults()).toBe(false);
    });

    it('builds filter queries and navigates filtered URLs', () => {
        window.history.replaceState({}, '', '/items?status=all');
        const resource = new ListResource({ id: 'test-list', isStatic: true, itemsPerPage: 10 });
        const router = resource.router;
        const status = resource.addFilter('status', {
            alias: 'state',
            queryName: 'filterStatus',
            defaultValue: 'all',
            isURLFilter: true,
            isRequestFilter: true,
            urlParamName: 'status'
        });
        status.setValue('active');

        resource.updateFilters({ state: 'archived' });

        expect(resource.getFilterQueryParams()).toEqual({
            filterStatus: 'archived',
            page: '1',
            perPage: 10
        });
        expect(router?.go).toHaveBeenCalledWith('/items?status=archived&page=1');
        expect(resource.getClearFiltersURL()).toBe('/items');

        resource.removeFilter('state');
        expect(resource.getFilter('state')).toBeUndefined();
        expect(localStorage.getItem('status')).toBeNull();
    });

    it('navigates forward and backward across list pages', async () => {
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            itemsPerPage: 2
        });
        await setStaticItems(resource, [
            { id: 'one' },
            { id: 'two' },
            { id: 'three' }
        ]);

        resource.nextPage();
        expect(resource.getCurrentPage()).toBe(2);
        resource.nextPage();
        expect(resource.getCurrentPage()).toBe(1);
        resource.previousPage();
        expect(resource.getCurrentPage()).toBe(2);
        expect(resource.router?.go).toHaveBeenCalledTimes(3);
    });

    it('toggles, clears, and reports all selectable items', async () => {
        const resource = new ListResource({ id: 'test-list', isStatic: true, hasSelection: true });
        await setStaticItems(resource, [{ id: 'one' }, { id: 'two' }]);

        expect(resource.hasSelectableItems()).toBe(true);
        expect(resource.getSelectableItems()).toHaveLength(2);
        expect(resource.hasPartialSelection()).toBe(true);
        expect(resource.toggleSelections()).toBe(true);
        expect(resource.getSelectedIds()).toEqual(['one', 'two']);
        expect(resource.hasPartialSelection()).toBe(false);
        expect(resource.toggleSelections()).toBe(false);
        expect(resource.getSelectedCount()).toBe(0);

        resource.addSelections([{ id: 'one' }], false);
        resource.clearSelectionData();
        expect(resource.hasSelections()).toBe(false);
        expect(resource.getItem('one')).toBeDefined();
    });

    it('updates attached components and resets collapsed state', async () => {
        const component = document.createElement('section');
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            hasToggleSave: true,
            itemsPerPage: 20
        });
        await setStaticItems(resource, [{ id: 'one' }]);

        resource.setComponent(component).toggleList(true).toggleList();

        expect(resource.getComponent()).toBe(component);
        expect(resource.getItem('one')?.list).toBe(component);
        expect(resource.isCollapsed()).toBe(false);
    });

    it('adds, registers, navigates, and removes item collections', async () => {
        const preProcessNode = /** @type {any} */ (jest.fn(node => node));
        const resource = new ListResource({
            id: 'test-list',
            isStatic: true,
            itemsPerPage: 20,
            preProcessNode
        });
        const node = document.createElement('div');
        resource.addItems([{ id: 'one' }, { id: 'two' }], false);
        const registered = resource.registerItem({ id: 'registered' }, /** @type {any} */ (node));
        await jest.runAllTimersAsync();

        expect(resource.getRawItem('one')).toEqual(expect.objectContaining({ id: 'one' }));
        expect(resource.getNextItem(resource.getItem('one'))?.id).toBe('two');
        expect(resource.getPreviousItem(resource.getItem('one'))?.id).toBe('registered');
        expect(resource.registerItem({ id: 'registered' }, /** @type {any} */ (node))).toBe(registered);
        expect(preProcessNode).toHaveBeenCalledWith(node);

        resource.removeItems(false);
        expect(resource.hasItem('one')).toBe(false);
        expect(resource.hasNoItems()).toBe(true);
    });

    it('accepts results payloads and clears collection state on destroy', async () => {
        const resource = new ListResource({ id: 'test-list', url: '/api/items' });

        await resource._initializePayload({ results: [{ id: 'one' }], resultCount: 8 });

        expect(resource.getItems()).toHaveLength(1);
        expect(resource.getTotalItems()).toBe(8);
        await resource.onLoad();
        resource.destroy();
        expect(resource.getItems()).toEqual([]);
        expect(getResource('test-list')).toBeUndefined();
    });
});
