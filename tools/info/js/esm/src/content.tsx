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
 * Content view of the info page tool.
 *
 * @module     mootimetertool_info/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React from 'react';
import {FormattedHtml, Loading} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {COMPONENT, type InfoData} from './types';

/**
 * Shows the question of the page as title and the formatted content.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Content({page, settingsVersion}: ToolViewProps): React.JSX.Element {
    const s = useStrings(COMPONENT, ['nocontent']);
    const data = useResource<InfoData>(COMPONENT, `/pages/${page.id}`, [settingsVersion]);

    if (!data) {
        return <Loading />;
    }

    return (
        <div className="mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto mootimetertool-info">
            {page.questionHtml && <FormattedHtml tag="h4" html={page.questionHtml} className="mootimetertool-info-title" />}
            {data.hasContent
                ? <FormattedHtml tag="div" html={data.contentHtml} className="mootimetertool-info-content no-overflow" />
                : <p className="text-body-secondary">{s.nocontent}</p>}
        </div>
    );
}
