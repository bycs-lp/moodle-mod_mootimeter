// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Tests of the React hooks of mod_mootimeter.
 *
 * @module     mod_mootimeter/tests/hooks
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {act, render, screen} from '@testing-library/react';
import {useCountdown, useResource} from '../src/lib/hooks';

const mockGet = jest.fn();
jest.mock('../src/lib/api', () => ({
    ...jest.requireActual('../src/lib/api'),
    get: (...args: unknown[]) => mockGet(...args),
}));
jest.mock('../src/lib/moodle', () => ({
    displayError: jest.fn(),
}));

/**
 * Shows the resource of a path.
 *
 * @param {{path: string, version: number}} props
 * @returns {React.JSX.Element}
 */
function Resource({path, version}: {path: string; version: number}): React.JSX.Element {
    const data = useResource<{name: string}>('mod_mootimeter', path, [version]);
    return <span>{data ? data.name : 'loading'}</span>;
}

describe('useResource', () => {
    it('shares the request of components showing the same version of a resource', async() => {
        mockGet.mockResolvedValue({name: 'shared'});

        await act(async() => {
            render(<><Resource path="/pages/1" version={1} /><Resource path="/pages/1" version={1} /></>);
        });

        expect(mockGet).toHaveBeenCalledTimes(1);
        expect(screen.getAllByText('shared')).toHaveLength(2);
    });

    it('ignores the response of an outdated request', async() => {
        let resolveold: (value: {name: string}) => void = () => undefined;
        mockGet
            .mockReturnValueOnce(new Promise((resolve) => {
                resolveold = resolve;
            }))
            .mockResolvedValueOnce({name: 'new'});

        const {rerender} = render(<Resource path="/pages/2" version={1} />);
        await act(async() => {
            rerender(<Resource path="/pages/3" version={1} />);
        });
        await act(async() => {
            resolveold({name: 'old'});
        });

        expect(screen.getByText('new')).toBeInTheDocument();
        expect(screen.queryByText('old')).not.toBeInTheDocument();
    });
});

/**
 * Shows the remaining seconds of a countdown.
 *
 * @param {{closesAt: string, open: boolean, onExpired: Function}} props
 * @returns {React.JSX.Element}
 */
function Countdown({closesAt, open, onExpired}: {closesAt: string; open: boolean; onExpired: () => void}): React.JSX.Element {
    return <span>{useCountdown(closesAt, 0, open, onExpired)}</span>;
}

describe('useCountdown', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('repeats the reload until the server closed the submission', () => {
        const closesAt = new Date(Date.now() + 1000).toISOString();
        const onExpired = jest.fn();
        const {rerender} = render(<Countdown closesAt={closesAt} open={true} onExpired={onExpired} />);

        act(() => jest.advanceTimersByTime(1100));
        expect(onExpired).toHaveBeenCalledTimes(1);
        act(() => jest.advanceTimersByTime(1250));
        expect(onExpired).toHaveBeenCalledTimes(2);

        rerender(<Countdown closesAt={closesAt} open={false} onExpired={onExpired} />);
        act(() => jest.advanceTimersByTime(10000));
        expect(onExpired).toHaveBeenCalledTimes(2);
    });

    it('gives up after some attempts', () => {
        const onExpired = jest.fn();
        render(<Countdown closesAt={new Date(Date.now()).toISOString()} open={true} onExpired={onExpired} />);
        act(() => jest.advanceTimersByTime(60000));
        expect(onExpired).toHaveBeenCalledTimes(5);
    });
});
