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
 * Settings of the info page tool.
 *
 * @module     mootimetertool_info/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import {displayError, showModalForm} from '@moodle/lms/mod_mootimeter/lib/moodle';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT} from './types';

/**
 * Button opening the editor of the content in a modal form.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Settings({page, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['editcontent']);

    const edit = (e: React.MouseEvent<HTMLButtonElement>) => {
        showModalForm(
            'mootimetertool_info\\form\\edit_content',
            {pageid: page.id},
            s.editcontent,
            refresh,
            e.currentTarget,
        ).catch(displayError);
    };

    return (
        <button type="button" className="mootimeter-btn mootimeter-btn-full" onClick={edit}>
            <i className="icon fa fa-pencil fa-light" aria-hidden="true"></i> {s.editcontent}
        </button>
    );
}
