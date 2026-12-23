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
 * Question view of the quiz and poll tool.
 *
 * @module     mootimetertool_quiz/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import React, {useEffect, useRef, useState} from 'react';
import {post} from '@moodle/lms/mod_mootimeter/lib/api';
import {
    AnonymityHint, Choice, FormattedHtml, Loading, Notification, QuestionHeader, SubmitButton,
} from '@moodle/lms/mod_mootimeter/lib/components';
import {useResource, useStrings, useSubmission} from '@moodle/lms/mod_mootimeter/lib/hooks';
import type {ToolViewProps} from '@moodle/lms/mod_mootimeter/lib/types';
import {componentOf, type QuizData} from './types';

/**
 * Whether two selections contain the same options.
 *
 * @param {number[]} a
 * @param {number[]} b
 * @returns {boolean}
 */
const sameSelection = (a: number[], b: number[]): boolean => a.length === b.length && a.every((id) => b.includes(id));

/**
 * Lets participants select and submit answer options.
 *
 * @param {ToolViewProps} props
 * @returns {React.JSX.Element}
 */
export default function Content({page, isModerator, settingsVersion, refresh}: ToolViewProps): React.JSX.Element {
    const s = useStrings('mootimetertool_quiz', [
        'submit_answer',
        'sendbutton_context_one_answers_possible',
        'sendbutton_context_more_answers_possible',
        'sendbutton_context_max_answers',
        'enter_answeroption',
    ]);
    const m = useStrings('mod_mootimeter', ['notification_success_store_answer']);
    const data = useResource<QuizData>(componentOf(page), `/pages/${page.id}`, [settingsVersion]);
    const [selected, setSelected] = useState<number[]>([]);
    const [stored, setStored] = useState(false);
    const submission = useSubmission(page.submissionOpen, page.closesAt);
    // The stored selection the current one is based on, null until it is loaded.
    const base = useRef<number[] | null>(null);

    // Follow the stored selection, e.g. after the teacher deleted the answers, but keep what the user is selecting.
    useEffect(() => {
        if (!data) {
            return;
        }
        const before = base.current;
        const latest = data.selectedOptionIds;
        base.current = latest;
        setSelected((current) => (before === null || sameSelection(current, before) ? latest : current));
        if (before !== null && !sameSelection(before, latest) && !latest.length) {
            setStored(false);
        }
    }, [data]);

    if (!data) {
        return <Loading />;
    }

    const single = data.maxAnswers === 1;
    const optionids = data.options.map((option) => option.id);

    const toggle = (optionid: number, checked: boolean) => {
        setStored(false);
        submission.setProblem('');
        if (single) {
            setSelected(checked ? [optionid] : []);
        } else {
            setSelected((old) => (checked ? [...old, optionid] : old.filter((id) => id !== optionid)));
        }
    };

    const submit = async() => {
        const sent = await submission.run(() => post(componentOf(page), `/pages/${page.id}/responses`, {
            optionIds: selected.filter((id) => optionids.includes(id)),
        }));
        setStored(sent);
        if (sent) {
            refresh();
        }
    };
    let context = single ? s.sendbutton_context_one_answers_possible : s.sendbutton_context_more_answers_possible;
    if (data.maxAnswers > 1) {
        context = s.sendbutton_context_max_answers.replace('{$a}', String(data.maxAnswers));
    }

    return (
        <div className="mootimeter-colcontent-preview mootimeter-width-s">
            <QuestionHeader page={page}>
                {stored && <Notification type="success" icon="fa-check" text={m.notification_success_store_answer} />}
                {submission.problem && <Notification type="warning" icon="fa-exclamation" text={submission.problem} />}
            </QuestionHeader>

            <div className="mootimeter-colcontent-preview-options filter_mathjaxloader_equation">
                {data.options.map((option) => (
                    <Choice
                        key={option.id}
                        type={single ? 'radio' : 'checkbox'}
                        name={`mtmt_quiz_${page.id}`}
                        checked={selected.includes(option.id)}
                        disabled={!page.submissionOpen}
                        wrapperclass={
                            (data.correctionShown ? 'mootimeter-highlighter' : '')
                            + (data.correctionShown && option.isCorrect ? ' mootimeter-success' : '')
                        }
                        label={option.textHtml || !isModerator
                            ? <FormattedHtml html={option.textHtml} />
                            : s.enter_answeroption}
                        onChange={(checked) => toggle(option.id, checked)}
                    />
                ))}
            </div>

            {page.submissionOpen && (
                <div className="mootimeter-colcontent-preview-send">
                    <SubmitButton label={s.submit_answer} busy={submission.busy} onClick={submit} />
                    <small>{context}</small>
                    <AnonymityHint page={page} isModerator={isModerator} />
                </div>
            )}
        </div>
    );
}
