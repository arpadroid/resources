import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { clearServices } from '@arpadroid/context';
import ListFilter from './listFilter.js';

beforeEach(() => {
    clearServices();
    localStorage.clear();
    window.history.replaceState({}, '', '/items');
});

afterEach(() => {
    clearServices();
    localStorage.clear();
});

describe('ListFilter', () => {
    it('reads URL values ahead of stored and default values', () => {
        window.history.replaceState({}, '', '/items?status=active');
        localStorage.setItem('status', JSON.stringify('archived'));
        const resource = { updateFilters: jest.fn() };
        const filter = new ListFilter(
            'status',
            {
                defaultValue: 'all',
                hasLocalStorage: true,
                isURLFilter: true,
                isRequestFilter: true
            },
            /** @type {any} */ (resource)
        );

        expect(filter.getValue()).toBe('active');
        filter.initializeValue();
        expect(filter.isActive()).toBe(true);
    });

    it('uses stored values when there is no URL value or history navigation', () => {
        localStorage.setItem('status', JSON.stringify('archived'));
        const filter = new ListFilter(
            'status',
            { defaultValue: 'all', hasLocalStorage: true },
            /** @type {any} */ ({ updateFilters: jest.fn() })
        );

        expect(filter.getValue()).toBe('archived');
    });

    it('preprocesses values, persists them, and reports changes', () => {
        const callback = jest.fn();
        const listener = jest.fn();
        const filter = new ListFilter(
            'search',
            {
                defaultValue: '',
                isRequestFilter: true,
                hasLocalStorage: true,
                preProcessValue: value => String(value).trim(),
                callback
            },
            /** @type {any} */ ({ updateFilters: jest.fn() })
        );
        filter.on('change', listener);

        filter.setValue('  Ada  ');

        expect(filter.getValue()).toBe('Ada');
        expect(localStorage.getItem('search')).toBe('"Ada"');
        expect(callback).toHaveBeenCalledWith('Ada');
        expect(listener).toHaveBeenCalledWith('Ada', filter, undefined);
        expect(filter.isActive()).toBe(true);
    });

    it('preserves an in-memory URL filter value until navigation updates the URL', () => {
        window.history.replaceState({}, '', '/items?page=1');
        const filter = new ListFilter(
            'page',
            { defaultValue: 1, isURLFilter: true, isRequestFilter: true },
            /** @type {any} */ ({ updateFilters: jest.fn() })
        );

        filter.setValue(2);

        expect(filter.getValue()).toBe(2);

        window.history.replaceState({}, '', '/items?page=3');

        expect(filter.getValue()).toBe('3');
        expect(filter.getValue()).toBe('3');
    });

    it('resets to its default and updates its resource', () => {
        const resource = { updateFilters: jest.fn() };
        const filter = new ListFilter(
            'status',
            { defaultValue: 'all', isRequestFilter: true },
            /** @type {any} */ (resource)
        );
        filter.setValue('active');

        filter.resetValue(false);
        filter.update('archived');

        expect(filter.getValue()).toBe('all');
        expect(filter.isActive()).toBe(false);
        expect(resource.updateFilters).toHaveBeenCalledWith({ status: 'archived' });
    });

    it('falls back safely when stored filter JSON is invalid', () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        localStorage.setItem('status', '{invalid');
        const filter = new ListFilter(
            'status',
            { defaultValue: 'all', hasLocalStorage: true },
            /** @type {any} */ ({ updateFilters: jest.fn() })
        );

        expect(filter.getSavedValue()).toBeUndefined();
        expect(error).toHaveBeenCalledTimes(1);
        error.mockRestore();
    });

    it('supports URL-only values and exposes filter configuration helpers', () => {
        window.history.replaceState({}, '', '/items?kind=public');
        const filter = new ListFilter(
            'kind',
            {
                alias: 'visibility',
                queryName: 'access',
                isOnlyURLFilter: true,
                isRequestFilter: true
            },
            /** @type {any} */ ({ updateFilters: jest.fn() })
        );
        const options = [{ value: 'public', label: 'Public' }];

        filter.setOptions(options);
        filter.setURLFilter(false).setAllowClear(false);

        expect(filter.getValue()).toBe('public');
        expect(filter.getAlias()).toBe('visibility');
        expect(filter.getQueryName()).toBe('access');
        expect(filter.getId()).toBe('kind');
        expect(filter.getOptions()).toBe(options);
        expect(filter.isURLFilter()).toBe(false);
        expect(filter.allowClear()).toBe(false);
        expect(filter.hasLocalStorage()).toBe(false);
        expect(filter.preProcessItem({ id: 'one' })).toEqual({ id: 'one' });
    });
});
