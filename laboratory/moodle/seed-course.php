<?php
define('CLI_SCRIPT', true);
require '/var/www/html/config.php';

if (!in_array($CFG->wwwroot, ['http://127.0.0.1:18045', 'http://127.0.0.1:18051'], true)) {
    throw new RuntimeException('Seed only the local Moodle Agent lab.');
}
if (during_initial_install()) {
    throw new RuntimeException('Finish Moodle installation before seeding the lab.');
}

require_once($CFG->dirroot . '/course/lib.php');
require_once($CFG->dirroot . '/user/lib.php');
\core\session\manager::set_user(get_admin());

$course = $DB->get_record('course', ['shortname' => 'MA-LAB-01']);
if (!$course) {
    $category = core_course_category::get_default();
    $course = create_course((object) [
        'category' => $category->id,
        'fullname' => 'Moodle Agent Synthetic Course',
        'shortname' => 'MA-LAB-01',
        'visible' => 1,
    ]);
}

course_get_format($course)->update_course_format_options(['coursedisplay' => COURSE_DISPLAY_MULTIPAGE]);
course_create_sections_if_missing($course, [1, 2]);
foreach ([1 => 'Synthetic Workshop', 2 => 'Synthetic Practice'] as $number => $title) {
    $section = $DB->get_record('course_sections', ['course' => $course->id, 'section' => $number], '*', MUST_EXIST);
    if ($section->name !== $title) {
        course_update_section($course, $section, ['name' => $title]);
    }
}

if (!$DB->record_exists('course', ['shortname' => 'MA-LAB-DENIED'])) {
    $category = core_course_category::get_default();
    create_course((object) [
        'category' => $category->id,
        'fullname' => 'Moodle Agent Hidden Synthetic Course',
        'shortname' => 'MA-LAB-DENIED',
        'visible' => 0,
    ]);
}

$manual = enrol_get_plugin('manual');
if (!$manual) {
    throw new RuntimeException('Manual enrolment is required in the lab.');
}
$instances = $DB->get_records('enrol', ['courseid' => $course->id, 'enrol' => 'manual'], 'id', '*', 0, 1);
$instance = reset($instances);
if (!$instance) {
    throw new RuntimeException('Course has no manual enrolment instance.');
}
$role = $DB->get_record('role', ['shortname' => 'editingteacher'], '*', MUST_EXIST);
foreach (['ma-lab-teacher' => 'Teacher', 'ma-lab-alternate' => 'Alternate'] as $username => $lastname) {
    $user = $DB->get_record('user', ['username' => $username, 'mnethostid' => $CFG->mnet_localhost_id]);
    $userId = $user ? $user->id : user_create_user((object) [
        'username' => $username,
        'password' => 'SyntheticTeacher!2026',
        'firstname' => 'Synthetic',
        'lastname' => $lastname,
        'email' => $username . '@example.invalid',
        'auth' => 'manual',
        'confirmed' => 1,
        'mnethostid' => $CFG->mnet_localhost_id,
    ]);
    $manual->enrol_user($instance, $userId, $role->id);
}
echo "Synthetic teachers and course ready.\n";
