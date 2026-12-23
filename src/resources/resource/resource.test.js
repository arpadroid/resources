import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { clearServices, setService } from '@arpadroid/context';
import Resource, { getResource, removeResource } from './resource.js';

beforeEach(() => {
    clearServices();
});

afterEach(() => {
    removeResource('test-resource');
    clearServices();
});

describe('Resource', () => {
    it('fetches, normalizes, and stores a response payload', async () => {
        const fetch = /** @type {any} */ (
            jest.fn(async () => ({
                value: {
                    payload: { id: 'one', title: 'One' }
                }
            }))
        );
        setService('apiService', { fetch });
        const resource = new Resource('/api/items', {
            id: 'test-resource',
            query: { active: 'true' }
        });
        resource.validateResourcePayload = () => true;

        const payload = await resource.fetch();

        expect(fetch).toHaveBeenCalledWith('/api/items', {
            query: { active: 'true' },
            headers: undefined
        });
        expect(payload).toEqual({ id: 'one', title: 'One' });
        expect(resource.getPayload()).toEqual(payload);
        expect(resource.hasFetched).toBe(true);
        expect(resource.hasFailed).toBe(false);
        expect(getResource('test-resource')).toBe(resource);
    });

    it('rejects an invalid response and marks the resource as failed', async () => {
        setService('apiService', {
            fetch: /** @type {any} */ (
                jest.fn(async () => ({ payload: { denied: true } }))
            )
        });
        const resource = new Resource('/api/items', {
            id: 'test-resource',
            showLogs: false
        });
        resource.validateResourcePayload = () => 'invalid response';

        await expect(resource.fetch()).rejects.toBe('invalid response');
        expect(resource.hasFailed).toBe(true);
        expect(resource.hasFetched).toBe(true);
    });

    it('merges updates and preprocesses the resulting payload', async () => {
        const resource = new Resource('', { id: 'test-resource' });
        resource._preprocessPayload = payload => ({ ...payload, updated: true });

        await resource.update({ title: 'Updated', count: 2 });

        expect(resource.getPayload()).toEqual({ title: 'Updated', count: 2, updated: true });
    });

    it('reuses an in-flight request until it completes', async () => {
        /** @type {((value: any) => void) | undefined} */
        let resolveFetch;
        const fetch = /** @type {any} */ (
            jest.fn(() =>
                new Promise(resolve => {
                    resolveFetch = resolve;
                })
            )
        );
        setService('apiService', { fetch });
        const resource = new Resource('/api/items', { id: 'test-resource' });
        resource.validateResourcePayload = () => true;

        const first = resource.fetch();
        const second = resource.fetch();
        resolveFetch?.({ payload: { id: 'one' } });
        await first;

        expect(second).toBe(first);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('runs supplemental promises after the main consecutive fetch', async () => {
        const fetch = /** @type {any} */ (
            jest.fn(async () => ({ payload: { id: 'one' } }))
        );
        setService('apiService', { fetch });
        const resource = new Resource('/api/items', {
            id: 'test-resource',
            mode: 'consecutive'
        });
        resource.validateResourcePayload = () => true;
        const supplemental = jest.fn(async () => ({ supplemental: true }));
        resource.fetchPromises = /** @type {any} */ (() => [supplemental()]);

        await resource.fetch();

        expect(fetch).toHaveBeenCalledTimes(1);
        expect(supplemental).toHaveBeenCalledTimes(1);
        expect(resource.getPayload()).toEqual({ id: 'one' });
    });

    it('runs supplemental promises alongside concurrent fetches', async () => {
        setService('apiService', {
            fetch: /** @type {any} */ (jest.fn(async () => ({ payload: { id: 'one' } })))
        });
        const resource = new Resource('/api/items', { id: 'test-resource' });
        resource.validateResourcePayload = () => true;
        const supplemental = jest.fn(async () => ({ supplemental: true }));
        resource.fetchPromises = /** @type {any} */ (() => [supplemental()]);

        await resource.fetch();

        expect(supplemental).toHaveBeenCalledTimes(1);
        expect(resource.hasFailed).toBe(false);
    });

    it('resolves onLoad when the ready signal is emitted', async () => {
        const resource = new Resource('', { id: 'test-resource' });
        resource.promise = Promise.resolve({ id: 'one' });

        const loading = resource.onLoad();
        resource.signal('ready', true);

        await expect(loading).resolves.toBe(true);
    });

    it('logs and rejects errors when configured', async () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        const resource = new Resource('', { id: 'test-resource', showLogs: true });

        await expect(resource._onError('network')).rejects.toBe('network');
        expect(error).toHaveBeenCalledWith('ERROR FETCHING PAYLOAD:', resource, 'network');
        error.mockRestore();
    });

    it('completes polling and schedules another pass when requested', () => {
        const resource = new Resource('', { id: 'test-resource', pollInterval: 2500 });
        resource._mustStopPollingCb = jest.fn(() => false);
        resource._onPollCompleted = jest.fn();
        resource._payload = { page: 1 };

        resource._onPollComplete();
        expect(resource.pollTimeout).toBeDefined();
        resource.pollCount = 2;
        resource._mustStopPollingCb = () => true;
        resource._onPollComplete();

        expect(resource.pollTimeout).toBeUndefined();
        expect(resource._onPollCompleted).toHaveBeenCalledWith({ page: 1 });
    });

    it('clears stored payload and runs tracked unsubscribers on destroy', () => {
        const unsubscribe = jest.fn();
        const resource = new Resource('', { id: 'test-resource', payload: { value: 1 } });
        resource._unsubscribes.push(unsubscribe);

        resource.destroy();

        expect(resource.getPayload()).toEqual({});
        expect(unsubscribe).toHaveBeenCalledTimes(1);
    });
});
