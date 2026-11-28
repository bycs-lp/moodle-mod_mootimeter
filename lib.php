<?php
// This file is part of Moodle - https://moodle.org/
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
// along with Moodle.  If not, see <https://www.gnu.org/licenses/>.

/**
 * Library of interface functions and constants.
 *
 * @package     mod_mootimeter
 * @copyright   2023, ISB Bayern
 * @author      Peter Mayer <peter.mayer@isb.bayern.de>
 * @license     https://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Return if the plugin supports $feature.
 *
 * @param string $feature Constant representing the feature.
 * @return mixed True if module supports feature, false if not, null if doesn't know or string for the module purpose.
 */
function mootimeter_supports($feature) {
    switch ($feature) {
        case FEATURE_MOD_INTRO:
            return true;
        case FEATURE_MOD_PURPOSE:
            return MOD_PURPOSE_COLLABORATION;
        case FEATURE_BACKUP_MOODLE2:
            return true;
        case FEATURE_GROUPS:
            return true;
        case FEATURE_GROUPINGS:
            return true;
        case FEATURE_COMPLETION_TRACKS_VIEWS:
            return true;
        case FEATURE_COMPLETION_HAS_RULES:
            return true;
        default:
            return null;
    }
}

/**
 * Saves a new instance of the mod_mootimeter into the database.
 *
 * Given an object containing all the necessary data, (defined by the form
 * in mod_form.php) this function will create a new instance and return the id
 * number of the instance.
 *
 * @param object $moduleinstance An object from the form.
 * @param mod_mootimeter_mod_form $mform The form.
 * @return int The id of the newly inserted record.
 */
function mootimeter_add_instance($moduleinstance, $mform = null) {
    global $DB;

    $moduleinstance->timecreated = \core\di::get(\core\clock::class)->time();

    return $DB->insert_record('mootimeter', $moduleinstance);
}

/**
 * Updates an instance of the mod_mootimeter in the database.
 *
 * Given an object containing all the necessary data (defined in mod_form.php),
 * this function will update an existing instance with new data.
 *
 * @param object $moduleinstance An object from the form in mod_form.php.
 * @param mod_mootimeter_mod_form $mform The form.
 * @return bool True if successful, false otherwise.
 */
function mootimeter_update_instance($moduleinstance, $mform = null) {
    global $DB;

    $moduleinstance->timemodified = \core\di::get(\core\clock::class)->time();
    $moduleinstance->id = $moduleinstance->instance;

    return $DB->update_record('mootimeter', $moduleinstance);
}

/**
 * Deletes a mootimeter instance with all related pages and tool settings.
 *
 * @param int $id Id of the mootimeter instance.
 * @return bool true if successful.
 */
function mootimeter_delete_instance($id) {
    global $DB;

    $helper = new \mod_mootimeter\helper();
    foreach ($helper->get_pages($id) as $page) {
        $helper->delete_page($page);
    }

    return $DB->delete_records('mootimeter', ['id' => $id]);
}

/**
 * Returns the lists of all browsable file areas within the given module context.
 *
 * The file area 'intro' for the activity introduction field is added automatically
 * by {@see file_browser::get_file_info_context_module()}.
 *
 * @package     mod_mootimeter
 * @category    files
 *
 * @param stdClass $course
 * @param stdClass $cm
 * @param stdClass $context
 * @return string[].
 */
function mootimeter_get_file_areas($course, $cm, $context) {
    $areas = [];
    foreach (\mod_mootimeter\helper::get_installed_tools() as $tool) {
        foreach (\mod_mootimeter\helper::get_toolhelper($tool)->get_file_areas() as $filearea) {
            $areas[$filearea] = get_string('pluginname', 'mootimetertool_' . $tool);
        }
    }
    return $areas;
}

/**
 * File browsing support for mod_mootimeter file areas.
 *
 * @package     mod_mootimeter
 * @category    files
 *
 * @param file_browser $browser
 * @param array $areas
 * @param stdClass $course
 * @param stdClass $cm
 * @param stdClass $context
 * @param string $filearea
 * @param int $itemid
 * @param string $filepath
 * @param string $filename
 * @return file_info Instance or null if not found.
 */
function mootimeter_get_file_info($browser, $areas, $course, $cm, $context, $filearea, $itemid, $filepath, $filename) {
    return null;
}

/**
 * Serves the files from the mod_mootimeter file areas.
 *
 * @package     mod_mootimeter
 * @category    files
 *
 * @param stdClass $course The course object.
 * @param stdClass $cm The course module object.
 * @param stdClass $context The mod_mootimeter's context.
 * @param string $filearea The name of the file area.
 * @param array $args Extra arguments (itemid, path).
 * @param bool $forcedownload Whether or not force download.
 * @param array $options Additional options affecting the file serving.
 */
function mootimeter_pluginfile($course, $cm, $context, $filearea, $args, $forcedownload, $options = []) {
    if ($context->contextlevel != CONTEXT_MODULE) {
        send_file_not_found();
    }

    require_login($course, true, $cm);

    // The file areas belong to the tools, the item id is the page.
    $page = (new \mod_mootimeter\helper())->get_page((int) array_shift($args));
    if (!$page || (int) $page->instance !== (int) $cm->instance) {
        send_file_not_found();
    }
    if (!in_array($filearea, \mod_mootimeter\helper::get_toolhelper($page->tool)->get_file_areas(), true)) {
        send_file_not_found();
    }
    if (!has_capability('mod/mootimeter:moderator', $context) && (int) $page->visible !== \mod_mootimeter\helper::PAGE_VISIBLE) {
        send_file_not_found();
    }
    require_capability('mod/mootimeter:view', $context);

    $filename = array_pop($args);
    $filepath = $args ? '/' . implode('/', $args) . '/' : '/';
    $file = get_file_storage()->get_file($context->id, 'mod_mootimeter', $filearea, $page->id, $filepath, $filename);
    if (!$file || $file->is_directory()) {
        send_file_not_found();
    }
    send_stored_file($file, null, 0, $forcedownload, $options);
}

/**
 * Extends the global navigation tree by adding mod_mootimeter nodes if there is a relevant content.
 *
 * This can be called by an AJAX request so do not rely on $PAGE as it might not be set up properly.
 *
 * @param navigation_node $mootimeternode An object representing the navigation tree node.
 * @param stdClass $course
 * @param stdClass $module
 * @param cm_info $cm
 */
function mootimeter_extend_navigation($mootimeternode, $course, $module, $cm) {
}

/**
 * Extends the settings navigation with the mod_mootimeter settings.
 *
 * This function is called when the context for the page is a mod_mootimeter module.
 * This is not called by AJAX so it is safe to rely on the $PAGE.
 *
 * @param settings_navigation $settingsnav {@see settings_navigation}
 * @param navigation_node $mootimeternode {@see navigation_node}
 */
function mootimeter_extend_settings_navigation($settingsnav, $mootimeternode = null) {
}

/**
 * Trigger the course_module viewed event.
 *
 * @param object $moduleinstance
 * @param object $ctx
 * @param object $course
 */
function mootimeter_trigger_event_course_module_viewed(object $moduleinstance, object $ctx, object $course): void {
    $event = \mod_mootimeter\event\course_module_viewed::create(
        [
            'objectid' => $moduleinstance->id,
            'context' => $ctx,
        ]
    );
    $event->add_record_snapshot('course', $course);
    $event->add_record_snapshot('mootimeter', $moduleinstance);
    $event->trigger();
}

/**
 * Add the custom completion rules to the course module info.
 *
 * @param stdClass $coursemodule The course module record.
 * @return cached_cm_info|false
 */
function mootimeter_get_coursemodule_info($coursemodule) {
    global $DB;

    $fields = 'id, name, intro, introformat, completionanswerpages, completionanswerall, completioncorrectpages';
    if (!$mootimeter = $DB->get_record('mootimeter', ['id' => $coursemodule->instance], $fields)) {
        return false;
    }

    $result = new cached_cm_info();
    $result->name = $mootimeter->name;
    if ($coursemodule->showdescription) {
        $result->content = format_module_intro('mootimeter', $mootimeter, $coursemodule->id, false);
    }
    if ($coursemodule->completion == COMPLETION_TRACKING_AUTOMATIC) {
        foreach (\mod_mootimeter\completion\custom_completion::get_defined_custom_rules() as $rule) {
            $result->customdata['customcompletionrules'][$rule] = (int) $mootimeter->$rule;
        }
    }
    return $result;
}

/**
 * Callback function for the form definition of the reset course functionality.
 *
 * @param MoodleQuickform $mform The mform object to use
 */
function mootimeter_reset_course_form_definition(MoodleQuickform $mform): void {
    $mform->addElement('header', 'mootimeterheader', get_string('pluginnameplural', 'mod_mootimeter'));
    foreach (\mod_mootimeter\plugininfo\mootimetertool::get_enabled_plugins() as $tool) {
        \mod_mootimeter\helper::get_toolhelper($tool)->reset_course_form_definition($mform);
    }
}

/**
 * Callback function to define the course reset form defaults.
 *
 * @param stdClass $course The course object
 */
function mootimeter_reset_course_form_defaults(stdClass $course): array {
    $defaults = [];
    foreach (\mod_mootimeter\plugininfo\mootimetertool::get_enabled_plugins() as $tool) {
        $defaults = array_merge($defaults, \mod_mootimeter\helper::get_toolhelper($tool)->reset_course_form_defaults($course));
    }
    return $defaults;
}


/**
 * Callback function for resetting the user data in a course.
 *
 * @param stdClass $data the data submitted by the related mform
 * @return array array of associative arrays representing the status of the performed actions
 */
function mootimeter_reset_userdata(stdClass $data): array {
    $status = [];

    // A reset course starts with open submissions.
    (new \mod_mootimeter\helper())->open_submissions_in_course((int) $data->courseid);

    foreach (\mod_mootimeter\helper::get_installed_tools() as $tool) {
        if (!empty($data->{'reset_mootimetertool_' . $tool . '_answers'})) {
            $status = array_merge($status, \mod_mootimeter\helper::get_toolhelper($tool)->reset_userdata($data));
        }
    }
    return $status;
}
