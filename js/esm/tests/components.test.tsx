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
 * Tests of the shared components of mod_mootimeter.
 *
 * @module     mod_mootimeter/tests/components
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';
import {NumberSetting, SubmitButton} from '../src/lib/components';

const mockDisplayError = jest.fn();
jest.mock('../src/lib/moodle', () => ({
    displayError: (...args: unknown[]) => mockDisplayError(...args),
}));
jest.mock('@moodlehq/design-system', () => ({Pagination: () => null}), {virtual: true});

describe('NumberSetting', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    /**
     * Click the button that increases the number.
     *
     * @param {HTMLElement} container
     */
    const clickUp = (container: HTMLElement) =>
        fireEvent.click(container.querySelector('.mootimeter-number-input-btn-up') as HTMLElement);

    it('saves once after several clicks and respects the maximum', async() => {
        const onSave = jest.fn().mockResolvedValue(null);
        const {container} = render(<NumberSetting value={0} label="Seconds" step={5} max={12} onSave={onSave} />);

        clickUp(container);
        clickUp(container);
        clickUp(container);
        expect(onSave).not.toHaveBeenCalled();
        await act(async() => {
            jest.advanceTimersByTime(1000);
        });

        expect(onSave.mock.calls).toEqual([[12]]);
    });

    it('saves a pending change when the settings are left', () => {
        const onSave = jest.fn().mockResolvedValue(null);
        const {container, unmount} = render(<NumberSetting value={1} label="Votes" onSave={onSave} />);

        clickUp(container);
        unmount();

        expect(onSave.mock.calls).toEqual([[2]]);
    });

    it('keeps a number typed right after a click', async() => {
        const onSave = jest.fn().mockResolvedValue(null);
        const {container} = render(<NumberSetting value={5} label="Votes" onSave={onSave} />);
        const input = screen.getByRole<HTMLInputElement>('spinbutton');

        clickUp(container);
        fireEvent.change(input, {target: {value: '25'}});
        await act(async() => {
            jest.advanceTimersByTime(1000);
        });
        expect(onSave).not.toHaveBeenCalled();
        await act(async() => {
            fireEvent.blur(input);
        });

        expect(onSave.mock.calls).toEqual([[25]]);
    });

    it('saves changing a number back before the page has been reloaded', async() => {
        const onSave = jest.fn().mockResolvedValue(null);
        render(<NumberSetting value={5} label="Votes" onSave={onSave} />);
        const input = screen.getByRole<HTMLInputElement>('spinbutton');

        for (const value of ['6', '5']) {
            await act(async() => {
                fireEvent.change(input, {target: {value}});
                fireEvent.blur(input);
            });
        }

        expect(onSave.mock.calls).toEqual([[6], [5]]);
    });

    it('shows the stored value again after an error', async() => {
        const onSave = jest.fn().mockRejectedValue(new Error('rejected'));
        render(<NumberSetting value={5} label="Seconds" onSave={onSave} />);
        const input = screen.getByRole<HTMLInputElement>('spinbutton');

        await act(async() => {
            fireEvent.change(input, {target: {value: '3'}});
            fireEvent.blur(input);
        });

        expect(mockDisplayError).toHaveBeenCalled();
        expect(input.value).toBe('5');
    });
});

describe('SubmitButton', () => {
    it('keeps the focus but does not submit while busy', () => {
        const onSubmit = jest.fn((e) => e.preventDefault());
        const form = (busy: boolean) => <form onSubmit={onSubmit}><SubmitButton label="Send" busy={busy} /></form>;
        const {rerender} = render(form(false));
        const button = screen.getByRole('button');
        button.focus();

        rerender(form(true));
        fireEvent.click(button);
        expect(document.activeElement).toBe(button);
        expect(onSubmit).not.toHaveBeenCalled();

        rerender(form(false));
        fireEvent.click(button);
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });
});
