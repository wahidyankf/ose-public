// Browser-only learning progress. The server never receives this record:
// completion and visit context stay in this origin's localStorage. Completion
// is keyed by course/lesson page identity, so it belongs to the course across
// its paths. The progress island owns one stable DOM region across htmx swaps
// (re-initialization is a no-op); no fetch or htmx request carries the record.

export const PROGRESS_KEY = "ayokoding-learn-progress-v1";

export const THEME_KEY = "theme";
export const SIDEBAR_KEY = "ayokoding-sidebar-width";
export const MOBILE_NAV_KEY = "ayokoding-mobilenav-width";

export interface ProgressRecord {
  readonly version: 1;
  readonly completed: readonly string[];
  readonly lastPath: string;
  readonly lastCourse: string;
}

export type Reader = (key: string) => string | null;
export type Writer = (key: string, value: string) => void;

// Rendering receives a stable query scope and works on the elements returned by its native DOM methods.
type QueryScope = Readonly<Pick<ParentNode, "querySelector" | "querySelectorAll">>;
interface DataHooks {
  readonly dataset: Readonly<DOMStringMap>;
}

const MAX_COMPLETED = 2000;
const MAX_ENTRY = 512;
const MAX_CONTEXT = 512;
const MIN_PAGE_SEGMENTS = 2;
const FULL_PERCENT = 100;
const DEFAULT_SIDEBAR_WIDTH_PX = 240;

function isKebabSegment(value: string): boolean {
  if (value.length === 0 || value.startsWith("-") || value.endsWith("-")) {
    return false;
  }
  let previousHyphen = false;
  for (const char of value) {
    const lower = char >= "a" && char <= "z";
    const digit = char >= "0" && char <= "9";
    if (lower || digit) {
      previousHyphen = false;
      continue;
    }
    if (char === "-" && !previousHyphen) {
      previousHyphen = true;
      continue;
    }
    return false;
  }
  return true;
}

function isStringList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_COMPLETED &&
    value.every((entry) => typeof entry === "string" && entry.length > 0 && entry.length <= MAX_ENTRY)
  );
}

function isContextValue(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_CONTEXT;
}

/**
 * EmptyRecord returns the blank version-1 state.
 *
 * @returns {ProgressRecord} A fresh empty version-one record.
 */
export function emptyRecord(): ProgressRecord {
  return { version: 1, completed: [], lastPath: "", lastCourse: "" };
}

/**
 * IsValidRecord checks the strict v1 schema without throwing.
 *
 * @param {unknown} value - The untrusted stored value.
 * @returns {boolean} Whether the value satisfies the storage schema.
 */
export function isValidRecord(value: unknown): value is ProgressRecord {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "version" in value &&
    value.version === 1 &&
    "completed" in value &&
    isStringList(value.completed) &&
    "lastPath" in value &&
    isContextValue(value.lastPath) &&
    "lastCourse" in value &&
    isContextValue(value.lastCourse)
  );
}

/**
 * LoadRecord reads the stored record; invalid or blocked storage yields empty.
 *
 * @param {Reader} read - The browser storage reader.
 * @returns {ProgressRecord} A valid stored record or the empty state.
 */
export function loadRecord(read: Reader): ProgressRecord {
  let raw: string | null;
  try {
    raw = read(PROGRESS_KEY);
  } catch {
    return emptyRecord();
  }
  if (raw === null) {
    return emptyRecord();
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return isValidRecord(parsed) ? parsed : emptyRecord();
  } catch {
    return emptyRecord();
  }
}

/**
 * MarkIncomplete removes one page from the completed set.
 *
 * @param {ProgressRecord} record - The current progress record.
 * @param {string} page - The course and lesson identity.
 * @returns {ProgressRecord} The record without that completion.
 */
export function markIncomplete(record: ProgressRecord, page: string): ProgressRecord {
  return { ...record, completed: record.completed.filter((entry) => entry !== page) };
}

/**
 * ClearRecord removes only the progress key.
 *
 * @param {(key: string) => void} remove - The browser storage removal operation.
 */
export function clearRecord(remove: (key: string) => void): void {
  remove(PROGRESS_KEY);
}

/** RESET_CONTROL_ID is the focus target preserved across reset cancel. */
export const RESET_CONTROL_ID = "reset-control";

/** PROGRESS_ISLAND_KEY marks the stable browser-owned progress island. */
export const PROGRESS_ISLAND_KEY = "progressIsland";

const BLOCKED_NOTICE = "Progress cannot be saved in this browser; it is kept for the current visit only.";

/**
 * IsValidPageID checks one completion identity: a course, then its lesson's key, which is one segment for a page of the
 * track and more for a page kept in a sub-folder of the track, such as learning/capstone/overview (AYB-079).
 *
 * @param {string} page - The course and lesson identity.
 * @returns {boolean} Whether the identity has the supported path shape.
 */
export function isValidPageID(page: string): boolean {
  if (page.length === 0 || page.length > MAX_ENTRY) {
    return false;
  }
  if (page.includes("..") || page.includes("\\") || page.includes(" ")) {
    return false;
  }
  const segments = page.split("/");
  return segments.length >= MIN_PAGE_SEGMENTS && segments.every((segment) => isKebabSegment(segment));
}

/**
 * MarkComplete idempotently records one page; it never touches the network.
 *
 * @param {ProgressRecord} record - The current progress record.
 * @param {string} page - The course and lesson identity.
 * @returns {ProgressRecord} The updated record.
 */
export function markComplete(record: ProgressRecord, page: string): ProgressRecord {
  if (!isValidPageID(page)) {
    return record;
  }
  if (record.completed.includes(page)) {
    return record;
  }
  if (record.completed.length >= MAX_COMPLETED) {
    return record;
  }
  return { ...record, completed: [...record.completed, page] };
}

/**
 * SerializeRecord renders the record deterministically for comparisons.
 *
 * @param {ProgressRecord} record - The progress to serialize.
 * @returns {string} The deterministic version-one JSON.
 */
export function serializeRecord(record: ProgressRecord): string {
  const completed = record.completed.toSorted();
  return JSON.stringify({
    version: record.version,
    completed,
    lastPath: record.lastPath,
    lastCourse: record.lastCourse,
  });
}

/**
 * SaveRecord persists only the progress key, leaving unrelated keys alone.
 *
 * @param {Writer} write - The browser storage writer.
 * @param {ProgressRecord} record - The record to persist.
 */
export function saveRecord(write: Writer, record: ProgressRecord): void {
  write(PROGRESS_KEY, serializeRecord(record));
}

/** BlockedStore keeps visit-only progress when storage refuses reads/writes. */
export interface BlockedStore {
  readonly read: Reader;
  readonly write: Writer;
  readonly remove: (key: string) => void;
  readonly notice: () => string;
}

/**
 * CreateBlockedStore builds the visit-only fallback with its notice.
 *
 * @returns {BlockedStore} An in-memory replacement for unavailable browser storage.
 */
export function createBlockedStore(): BlockedStore {
  const visit = new Map<string, string>();
  let noticed = false;
  return {
    read: (key) => visit.get(key) ?? null,
    write: (key, value) => {
      visit.set(key, value);
      if (key === PROGRESS_KEY) {
        noticed = true;
      }
    },
    remove: (key) => {
      visit.delete(key);
    },
    notice: () => (noticed ? BLOCKED_NOTICE : ""),
  };
}

/**
 * SubscribeCrossTab reloads progress when another tab writes storage.
 *
 * @param {(listener: (key: string | null) => void) => void} addStorageListener - Registers a storage-key callback.
 * @param {() => ProgressRecord} reload - Reads the latest progress.
 * @param {(record: ProgressRecord) => void} onChange - Renders the newly loaded record.
 */
export function subscribeCrossTab(
  addStorageListener: (listener: (key: string | null) => void) => void,
  reload: () => ProgressRecord,
  onChange: (record: ProgressRecord) => void,
): void {
  addStorageListener((key) => {
    if (key === PROGRESS_KEY || key === null) {
      onChange(reload());
    }
  });
}

/**
 * ClaimProgressIsland takes island ownership once; re-init is a no-op.
 *
 * @param {{ dataset: Record<string, string | undefined> }} element - The island whose claim marker is updated.
 * @returns {boolean} Whether this call took ownership.
 */
export function claimProgressIsland(element: { readonly dataset: DOMStringMap }): boolean {
  if (element.dataset[PROGRESS_ISLAND_KEY] === "claimed") {
    return false;
  }
  element.dataset[PROGRESS_ISLAND_KEY] = "claimed";
  return true;
}

/**
 * RequestCarriesProgress reports whether a request leaks the progress record.
 *
 * @param {string} target - The request target.
 * @param {string} body - The request payload, if present.
 * @returns {boolean} Whether the request includes progress data.
 */
export function requestCarriesProgress(target: string, body?: string): boolean {
  const seen = `${target}\n${body ?? ""}`;
  return seen.includes(PROGRESS_KEY) || seen.includes('"completed"');
}

/**
 * CompletedInCourse lists completions belonging to one course, in order.
 *
 * @param {ProgressRecord} record - The current progress record.
 * @param {string} courseID - The course whose completions are counted.
 * @returns {string[]} Sorted completed page identities.
 */
export function completedInCourse(record: ProgressRecord, courseID: string): string[] {
  return record.completed.filter((page) => page.startsWith(`${courseID}/`)).toSorted();
}

/**
 * CourseCompletedCount counts completions belonging to one course.
 *
 * @param {ProgressRecord} record - The current progress record.
 * @param {string} courseID - The course whose completions are counted.
 * @returns {number} The number of completed pages in that course.
 */
export function courseCompletedCount(record: ProgressRecord, courseID: string): number {
  return completedInCourse(record, courseID).length;
}

/** CourseStatus is a course's state for a reader: none of its lessons, some of them, or all of them. */
export type CourseStatus = "not-started" | "in-progress" | "done";

/**
 * ListOf reads a space-separated hook: a course's page keys, or the route paths that match them. An absent hook is empty.
 *
 * @param {string | undefined} value - The space-separated data hook.
 * @returns {string[]} The nonempty entries in order.
 */
export function listOf(value: string | undefined): string[] {
  return (value ?? "").split(" ").filter((entry) => entry !== "");
}

function completionStatus(total: number, finished: number, started: boolean): CourseStatus {
  if (total > 0 && finished === total) {
    return "done";
  }
  return started ? "in-progress" : "not-started";
}

/**
 * CourseProgressOf counts a course's listed pages the reader has completed. Only the listed keys count, so a completed
 * page outside the course's own sequence never raises the count above its total, and the course is done only when every
 * listed page is complete (AYB-076). A course with no listed page is never done (AYB-064). Pure.
 *
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @param {string} courseID - The course identity.
 * @param {readonly string[]} keys - The course’s listed lesson keys.
 * @returns {{ done: number; total: number; status: CourseStatus }} The done count, total, and course state.
 */
export function courseProgressOf(
  record: ProgressRecord,
  courseID: string,
  keys: readonly string[],
): { done: number; total: number; status: CourseStatus } {
  const completed = new Set(record.completed);
  const done = keys.filter((key) => completed.has(`${courseID}/${key}`)).length;
  const total = keys.length;
  const status = completionStatus(total, done, done > 0);
  return { done, total, status };
}

/**
 * CourseStatusOf reads one course's state from the record, over the course's listed page keys.
 *
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @param {string} courseID - The course identity.
 * @param {readonly string[]} keys - The course’s listed lesson keys.
 * @returns {CourseStatus} The current course state.
 */
export function courseStatusOf(record: ProgressRecord, courseID: string, keys: readonly string[]): CourseStatus {
  return courseProgressOf(record, courseID, keys).status;
}

/**
 * CourseStateLabel picks the status word a course landing shows, from the labels its block carries as data hooks.
 *
 * @param {CourseStatus} state - The current course state.
 * @param {Readonly<Record<string, string | undefined>>} labels - Localized state labels from the page.
 * @returns {string} The localized label, with its default if absent.
 */
export function courseStateLabel(state: CourseStatus, labels: Readonly<Record<string, string | undefined>>): string {
  if (state === "done") {
    return labels.statusDone ?? "Done";
  }
  if (state === "in-progress") {
    return labels.statusInProgress ?? "In progress";
  }
  return labels.statusNotStarted ?? "Not started";
}

/**
 * RowStatus reads a syllabus row's course state from its data hooks and the stored record.
 *
 * @param {DataHooks} row - The course row’s data hooks.
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @returns {CourseStatus} The row course’s current state.
 */
function rowStatus(row: DataHooks, record: ProgressRecord): CourseStatus {
  // The rows are selected by their course and lesson hooks, so both are present here.
  return courseStatusOf(record, String(row.dataset.course), listOf(row.dataset.lessons));
}

/**
 * PhaseStatusOf is a phase's state: done when every course is, in progress when some are, else not started.
 *
 * @param {number} done - The completed course count.
 * @param {number} total - The number of listed courses.
 * @returns {CourseStatus} The phase’s current state.
 */
function phaseStatusOf(done: number, total: number): CourseStatus {
  if (total > 0 && done === total) {
    return "done";
  }
  return done > 0 ? "in-progress" : "not-started";
}

/**
 * RenderPhaseLine sets a phase line's state: its status word, its icon, its meter fill, and the state attribute the
 * stylesheet colours by. Each part is optional, so a phase without the hooks is left as it is.
 *
 * @param {QueryScope} phase - The phase’s query scope.
 * @param {CourseStatus} status - The current phase state.
 * @param {number} done - The completed course count.
 * @param {number} total - The listed course count.
 */
function renderPhaseLine(phase: QueryScope, status: CourseStatus, done: number, total: number): void {
  const line = phase.querySelector<HTMLElement>("[data-phase-line]");
  if (line !== null) {
    line.dataset.phaseStatusState = status;
  }
  const word = phase.querySelector<HTMLElement>("[data-phase-status]");
  if (word !== null) {
    const labels: Record<CourseStatus, string | undefined> = {
      "not-started": word.dataset.statusNotStarted,
      "in-progress": word.dataset.statusInProgress,
      done: word.dataset.statusDone,
    };
    word.textContent = labels[status] ?? "";
  }
  // Icons are SVG elements, which have no `hidden` property, so the attribute is set and removed directly.
  for (const icon of phase.querySelectorAll<SVGElement>("[data-phase-icon]")) {
    if (icon.dataset.phaseIcon === status) {
      icon.removeAttribute("hidden");
    } else {
      icon.setAttribute("hidden", "");
    }
  }
  const fill = phase.querySelector<HTMLElement>("[data-phase-fill]");
  if (fill !== null) {
    fill.style.width = `${total > 0 ? (done / total) * FULL_PERCENT : 0}%`;
  }
}

/**
 * RenderCourseStatusIcon shows the icon of a course landing's state beside its status word, hides the other two, and records
 * the state on the section, which the stylesheet colours by (P8T-23, DWT-013). The word is a sibling of the icons, so setting
 * the word's text never removes them. A section without icons is left as it is.
 *
 * @param {HTMLElement} section - The rendered course section.
 * @param {CourseStatus} status - The current course state.
 */
export function renderCourseStatusIcon(section: HTMLElement, status: CourseStatus): void {
  section.dataset.courseState = status;
  for (const icon of section.querySelectorAll<SVGElement>("[data-course-icon]")) {
    if (icon.dataset.courseIcon === status) {
      icon.removeAttribute("hidden");
    } else {
      icon.setAttribute("hidden", "");
    }
  }
}

/**
 * PathStatusLabel is the row's label for a state, in the locale the row's data hooks carry.
 *
 * @param {DataHooks} row - The localized status data hooks.
 * @param {CourseStatus} status - The state to label.
 * @returns {string} The localized state label.
 */
function pathStatusLabel(row: DataHooks, status: CourseStatus): string {
  const labels: Record<CourseStatus, string | undefined> = {
    "not-started": row.dataset.statusNotStarted,
    "in-progress": row.dataset.statusInProgress,
    done: row.dataset.statusDone,
  };
  return labels[status] ?? "";
}

/**
 * ConfirmReset clears progress only when the reader confirms.
 *
 * @param {boolean} confirmed - The reader’s confirmation.
 * @param {(key: string) => void} remove - The progress storage removal operation.
 * @returns {boolean} Whether progress was cleared.
 */
export function confirmReset(confirmed: boolean, remove: (key: string) => void): boolean {
  if (!confirmed) {
    return false;
  }
  clearRecord(remove);
  return true;
}

/** ResetControl is the focusable reset button; ResetStatus is its live-region notice. */
export interface ResetControl {
  readonly focus: () => void;
}
export interface ResetStatus {
  readonly setText: (message: string) => void;
}

/** ResetLabels carries the localized reset confirmation question and the outcome the live region announces. */
export interface ResetLabels {
  readonly confirm: string;
  readonly done: string;
}

/**
 * WireResetControl binds one reset confirmation: the button asks the reader to
 * confirm with the localized question (a real dialog in the browser, injected
 * in tests), clears only the progress record on confirmation, announces the
 * localized outcome in the live region, and returns focus to the button either
 * way. Returns false when the page has no reset control.
 *
 * @param {ResetControl | null} button - The rendered reset control, if present.
 * @param {ResetStatus | null} status - The announcement destination, if present.
 * @param {{ readonly confirmDialog: (message: string) => boolean; readonly remove: (key: string) => void; readonly labels: ResetLabels; }} deps - Confirmation, storage and localized label operations.
 * @returns {boolean} Whether a reset control was present.
 */
export function wireResetControl(
  button: ResetControl | null,
  status: ResetStatus | null,
  deps: {
    readonly confirmDialog: (message: string, settle: (confirmed: boolean) => void) => void;
    readonly remove: (key: string) => void;
    readonly labels: ResetLabels;
  },
): boolean {
  if (button === null) {
    return false;
  }
  deps.confirmDialog(deps.labels.confirm, (confirmed) => {
    if (confirmReset(confirmed, deps.remove)) {
      status?.setText(deps.labels.done);
    }
    button.focus();
  });
  return true;
}

/** ResetDialog is the native reset confirmation dialog: it opens with a question and reports how it closed. */
export interface ResetDialog {
  readonly open: (question: string) => void;
  readonly onClose: (listener: () => void) => void;
  readonly choice: () => string;
}
/** ResetAsker opens the reset question and settles with whether the reader confirmed. */
export type ResetAsker = (message: string, settle: (confirmed: boolean) => void) => void;
/**
 * ResetDialogAsker connects the reset wiring to the dialog. The close listener is
 * registered once, and each question settles only when that dialog closes. A missing
 * dialog settles as declined, so nothing is cleared.
 *
 * @param {ResetDialog | null} dialog - The rendered reset dialog, if present.
 * @returns {ResetAsker} The question function the reset wiring calls.
 */
export function resetDialogAsker(dialog: ResetDialog | null): ResetAsker {
  if (dialog === null) {
    return (_message: string, settle: (confirmed: boolean) => void) => {
      settle(false);
    };
  }
  let pending: ((confirmed: boolean) => void) | null = null;
  dialog.onClose(() => {
    const settle = pending;
    pending = null;
    settle?.(dialog.choice() === "confirm");
  });
  return (message: string, settle: (confirmed: boolean) => void) => {
    pending = settle;
    dialog.open(message);
  };
}
/** RESET_TRIGGER_SELECTOR finds the reset control the shell renders. */
export const RESET_TRIGGER_SELECTOR = "[data-progress-control='reset-trigger']";

/** COMPLETE_TRIGGER_SELECTOR finds the lesson completion toggles the shell renders. */
export const COMPLETE_TRIGGER_SELECTOR = "[data-progress-control='complete-trigger']";

/** BLOCKED_NOTICE_SELECTOR finds the blocked-storage notices the shell renders hidden. */
export const BLOCKED_NOTICE_SELECTOR = "[data-progress-blocked]";

/** COURSE_COUNT_SELECTOR finds the course completed-count line the shell renders. */
export const COURSE_COUNT_SELECTOR = "[data-course-progress]";

/** LESSON_MARKER_SELECTOR finds the per-lesson completed markers the shell renders. */
export const LESSON_MARKER_SELECTOR = "[data-lesson-marker]";

// The `hasLessonMarker` helper reports whether an element is the hidden completed mark the course contents carry.
function hasLessonMarker(element: Element | null): boolean {
  return element instanceof HTMLElement && element.dataset.lessonMarker !== undefined;
}

/**
 * DecorateContentsLessons adds one hidden completed mark after each link in the course contents (the body's prose) that
 * points at a lesson the course landing names by slug. The mark has the lesson marker attributes, so the course display
 * shows it from the stored record. Each link gets at most one mark, so a second pass changes nothing.
 *
 * @param {QueryScope} root - The course content query scope.
 */
export function decorateContentsLessons(root: QueryScope): void {
  for (const section of root.querySelectorAll<HTMLElement>("[data-course-progress][data-lesson-paths]")) {
    const course = section.dataset.course ?? "";
    const label = section.dataset.completedLabel ?? "";
    const keys = listOf(section.dataset.lessons);
    const routes = listOf(section.dataset.lessonPaths);
    if (routes.length !== keys.length) {
      continue;
    }
    for (const link of root.querySelectorAll<HTMLAnchorElement>(".prose-body a[href]")) {
      const href = link.pathname.replace(/\/$/u, "");
      const index = routes.findIndex((route) => href.endsWith(`/${route}`));
      const lesson = keys[index];
      if (lesson === undefined) {
        continue;
      }
      if (hasLessonMarker(link.nextElementSibling)) {
        continue;
      }
      const mark = document.createElement("span");
      mark.dataset.lessonMarker = "";
      mark.classList.add("course-contents-mark");
      mark.dataset.course = course;
      mark.dataset.lesson = lesson;
      mark.hidden = true;
      mark.textContent = label;
      link.after(mark);
    }
  }
}

/** CompletionLabels carries the localized completion toggle action labels. */
export interface CompletionLabels {
  readonly mark: string;
  readonly unmark: string;
}

/** CompletionToggle is the lesson completion button contract. */
export interface CompletionToggle {
  readonly pageID: string;
  readonly setPressed: (pressed: boolean, label: string) => void;
  readonly onToggle: (handler: () => void) => void;
}

/** CourseMarker is one course-lesson completed badge contract. */
export interface CourseMarker {
  readonly pageID: string;
  readonly setCompleted: (completed: boolean) => void;
}

/**
 * TogglePageCompletion flips one page's completed state without touching storage.
 *
 * @param {ProgressRecord} record - The current progress record.
 * @param {string} page - The course and lesson identity.
 * @returns {{ record: ProgressRecord; completed: boolean }} The resulting record and completion state.
 */
export function togglePageCompletion(
  record: ProgressRecord,
  page: string,
): { record: ProgressRecord; completed: boolean } {
  if (record.completed.includes(page)) {
    return { record: markIncomplete(record, page), completed: false };
  }
  return { record: markComplete(record, page), completed: true };
}

/**
 * SyncCompletionToggle renders one toggle from the record, returning its pressed state.
 *
 * @param {CompletionToggle} toggle - The rendered completion control.
 * @param {ProgressRecord} record - The current progress record.
 * @param {CompletionLabels} labels - Localized action labels.
 * @returns {boolean} The completion state rendered into the control.
 */
export function syncCompletionToggle(
  toggle: CompletionToggle,
  record: ProgressRecord,
  labels: CompletionLabels,
): boolean {
  const completed = record.completed.includes(toggle.pageID);
  toggle.setPressed(completed, completed ? labels.unmark : labels.mark);
  return completed;
}

/**
 * WireCompletionToggle binds one lesson completion toggle: it renders the
 * saved state on load, flips the page on activation, persists only the
 * progress key, and announces the outcome in the live region. Returns false
 * when the page has no completion toggle. Storage access stays in the
 * injected reader/writer so blocked storage falls back without throwing.
 *
 * @param {CompletionToggle | null} toggle - The completion control, if present.
 * @param {ResetStatus | null} status - The announcement destination, if present.
 * @param {{ readonly read: Reader; readonly write: Writer; readonly labels: CompletionLabels; readonly onChange?: (record: ProgressRecord) => void; }} deps - Storage, localized labels and optional change callback.
 * @returns {boolean} Whether a completion control was present.
 */
export function wireCompletionToggle(
  toggle: CompletionToggle | null,
  status: ResetStatus | null,
  deps: {
    readonly read: Reader;
    readonly write: Writer;
    readonly labels: CompletionLabels;
    /** Called with the saved record after each change, so the course counts on the page follow it at once. */
    readonly onChange?: (record: ProgressRecord) => void;
  },
): boolean {
  if (toggle === null) {
    return false;
  }
  syncCompletionToggle(toggle, loadRecord(deps.read), deps.labels);
  toggle.onToggle(() => {
    const next = togglePageCompletion(loadRecord(deps.read), toggle.pageID);
    saveRecord(deps.write, next.record);
    toggle.setPressed(next.completed, next.completed ? deps.labels.unmark : deps.labels.mark);
    status?.setText(next.completed ? deps.labels.unmark : deps.labels.mark);
    deps.onChange?.(next.record);
  });
  return true;
}

/**
 * RefreshCourseDisplay marks every course-lesson badge from the record and
 * returns the completed count for the course count line.
 *
 * @param {readonly CourseMarker[]} markers - The rendered course completion markers.
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @returns {number} The number of completed markers.
 */
export function refreshCourseDisplay(markers: readonly CourseMarker[], record: ProgressRecord): number {
  let done = 0;
  for (const marker of markers) {
    const completed = record.completed.includes(marker.pageID);
    marker.setCompleted(completed);
    if (completed) {
      done += 1;
    }
  }
  return done;
}

/**
 * FormatProgressCount renders a "{done} of {total} pages done"-style pattern.
 *
 * @param {number} done - The completed item count.
 * @param {number} total - The listed item count.
 * @param {string} pattern - The localized label template.
 * @returns {string} The label with its count placeholders replaced.
 */
export function formatProgressCount(done: number, total: number, pattern: string): string {
  return pattern.replace("{done}", String(done)).replace("{total}", String(total));
}

/**
 * RenderLearnCardDisplay fills each Learn home card's progress line from the record (P6L-01). A card lists its counted
 * courses in a hidden list; its status word is Done when every counted course is finished, In progress when any lesson
 * is complete, and Not started otherwise. The count line and the meter follow the finished courses. A card without
 * its hooks is left as it is.
 *
 * @param {QueryScope} root - The page query scope.
 * @param {ProgressRecord} record - The reader’s stored progress.
 */
export function renderLearnCardDisplay(root: QueryScope, record: ProgressRecord): void {
  for (const list of root.querySelectorAll<HTMLElement>("[data-path-courses]")) {
    const card = list.closest<HTMLElement>(".path-card");
    if (card === null) {
      continue;
    }
    const rows = [...list.querySelectorAll<HTMLElement>("li[data-course][data-lessons]")];
    const finished = rows.filter((row: DataHooks) => rowStatus(row, record) === "done").length;
    const started = rows.some((row: DataHooks) => rowStatus(row, record) !== "not-started");
    const status = completionStatus(rows.length, finished, started);
    const word = card.querySelector<HTMLElement>("[data-path-status]");
    if (word !== null) {
      word.textContent = pathStatusLabel(word, status);
    }
    const count = card.querySelector<HTMLElement>("[data-path-count]");
    if (count !== null) {
      count.textContent = formatProgressCount(finished, rows.length, count.dataset.countPattern ?? "");
    }
    const fill = card.querySelector<HTMLElement>("[data-path-fill]");
    if (fill !== null) {
      fill.style.width = `${rows.length > 0 ? (finished / rows.length) * FULL_PERCENT : 0}%`;
    }
  }
}

/** COPY_SELECTOR finds the code copy buttons the content renders. */
export const COPY_SELECTOR = "[data-copy]";

/** CopyLabels carries the localized CodeBlock-style copy button labels. */
export interface CopyLabels {
  readonly copy: string;
  readonly copied: string;
  readonly failed: string;
}

/** CopyControl is one code copy button contract. */
export interface CopyControl {
  readonly source: string;
  readonly setState: (state: "copied" | "failed", label: string) => void;
  readonly onActivate: (handler: () => void) => void;
}

// The latest copy is kept so tests and callers can await its outcome.
let lastCopy: Promise<void> = Promise.resolve();

// The `copyAndReport` helper copies the text and sets the label to the outcome, failed when the copy is refused.
async function copyAndReport(
  control: Readonly<Pick<CopyControl, "source" | "setState">>,
  deps: Readonly<{ copyText: (text: string) => Promise<void>; labels: CopyLabels }>,
): Promise<void> {
  let copied = true;
  try {
    await deps.copyText(control.source);
  } catch {
    copied = false;
  }
  if (copied) {
    control.setState("copied", deps.labels.copied);
  } else {
    control.setState("failed", deps.labels.failed);
  }
}

// The `currentProgressCopy` helper resolves once the latest copy has settled.
export async function currentProgressCopy(): Promise<void> {
  await lastCopy;
}

/**
 * WireCopyControl binds one copy button: the code source reaches the
 * clipboard (or the injected copy) on activation, and the button announces
 * the outcome by swapping to its copied/failed label. Clipboard access is a
 * browser-only effect; no request is involved. Returns false when the page
 * has no copy control.
 *
 * @param {CopyControl | null} control - The copy button, if present.
 * @param {{ readonly copyText: (text: string) => Promise<void>; readonly labels: CopyLabels }} deps - The clipboard writer and localized labels.
 * @returns {boolean} Whether a copy control was present.
 */
export function wireCopyControl(
  control: CopyControl | null,
  deps: { readonly copyText: (text: string) => Promise<void>; readonly labels: CopyLabels },
): boolean {
  if (control === null) {
    return false;
  }
  control.onActivate(() => {
    lastCopy = copyAndReport(control, deps);
  });
  return true;
}

/** TABS_SELECTOR finds the tabbed content groups the pipeline renders. */
export const TABS_SELECTOR = "[data-tabs], div.tabs";

/** TabPanel is one tabbed content panel contract. */
export interface TabPanel {
  readonly setSelected: (selected: boolean) => void;
}

/** TabGroup is one tabbed content region contract. */
export interface TabGroup {
  readonly labels: readonly string[];
  readonly panels: readonly TabPanel[];
  readonly setActive: (index: number) => void;
  readonly onSelect: (handler: (index: number) => void) => void;
}

/**
 * TabLabel resolves one tab's label from a data-tabs value, falling back to Tab N.
 *
 * @param {string} items - The comma-separated tab labels.
 * @param {number} index - The selected tab index.
 * @returns {string} The configured or default tab name.
 */
export function tabLabel(items: string, index: number): string {
  const named = items
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  return named[index] ?? `Tab ${index + 1}`;
}

/**
 * TabLabels resolves every tab label for a group of count panels.
 *
 * @param {string} items - The comma-separated tab labels.
 * @param {number} count - The number of panels.
 * @returns {string[]} A label for every panel.
 */
export function tabLabels(items: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => tabLabel(items, index));
}

/**
 * NextTabIndex moves tab selection with wraparound for arrow-key travel.
 *
 * @param {number} current - The current tab index.
 * @param {number} count - The number of tabs.
 * @param {1 | -1} direction - The next or previous direction.
 * @returns {number} The wrapped next index.
 */
export function nextTabIndex(current: number, count: number, direction: 1 | -1): number {
  if (count <= 0) {
    return 0;
  }
  return (current + direction + count) % count;
}

/**
 * WireTabGroup binds one tab group: selection shows exactly its panel and
 * reports the active tab. Usable stacked content keeps working when scripts
 * are off; the tablist semantics layer on top. Returns false when the page
 * has no tab group.
 *
 * @param {TabGroup | null} group - The tab group, if present.
 * @param {number} initial - The initial active tab index.
 * @returns {boolean} Whether a tab group with panels was present.
 */
export function wireTabGroup(group: TabGroup | null, initial = 0): boolean {
  if (group === null || group.panels.length === 0) {
    return false;
  }
  let active = Math.min(Math.max(initial, 0), group.panels.length - 1);
  const show = (index: number): void => {
    active = index;
    group.setActive(index);
    for (const [position, panel] of group.panels.entries()) {
      panel.setSelected(position === index);
    }
  };
  show(active);
  group.onSelect(show);
  return true;
}

/** THEME_TOGGLE_SELECTOR finds the shell theme toggle. */
export const THEME_TOGGLE_SELECTOR = "[data-theme-toggle]";

/** SIDEBAR_RESIZE_SELECTOR finds the docs sidebar resize handle. */
export const SIDEBAR_RESIZE_SELECTOR = "[data-sidebar-resize]";

/** ThemePreference is the shell theme the reader chose: light, dark, or the operating system's setting. */
export type ThemePreference = "light" | "dark" | "system";

/** ThemeName is the theme the page shows once the preference is resolved. */
export type ThemeName = "light" | "dark";

/**
 * ParseTheme resolves the persisted preference, defaulting to light.
 *
 * @param {string | null} raw - The stored browser theme preference.
 * @returns {ThemePreference} The supported preference or its default.
 */
export function parseTheme(raw: string | null): ThemePreference {
  return raw === "dark" || raw === "system" ? raw : "light";
}

/**
 * ResolveTheme turns a preference into the shown theme; system follows the operating system.
 *
 * @param {ThemePreference} preference - The reader’s theme preference.
 * @param {boolean} systemPrefersDark - The operating system’s current preference.
 * @returns {ThemeName} The theme to render.
 */
export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ThemeName {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

/** ThemeControl is the shell theme toggle contract: it shows a preference and reports the reader's choice. */
export interface ThemeControl {
  readonly setPreference: (preference: ThemePreference) => void;
  readonly onSelect: (handler: (preference: ThemePreference) => void) => void;
}

/**
 * WireThemeToggle binds the shell theme toggle: it restores the persisted
 * preference on load, applies the reader's choice from any option, and
 * persists that choice under the theme key. Blocked storage keeps the
 * visit-only theme without persistence so the page stays usable. Returns false
 * when the page has no toggle.
 *
 * @param {ThemeControl | null} control - The theme control, if present.
 * @param {{ readonly read: Reader; readonly write: Writer }} deps - Storage reader and writer.
 * @returns {boolean} Whether a theme control was present.
 */
export function wireThemeToggle(
  control: ThemeControl | null,
  deps: { readonly read: Reader; readonly write: Writer },
): boolean {
  if (control === null) {
    return false;
  }
  control.setPreference(parseTheme(deps.read(THEME_KEY)));
  control.onSelect((preference) => {
    control.setPreference(preference);
    try {
      deps.write(THEME_KEY, preference);
    } catch {
      // Blocked storage keeps the visit-only theme without persistence.
    }
  });
  return true;
}

/** SIDEBAR_MIN_PCT and SIDEBAR_MAX_PCT bound the persisted sidebar width. */
export const SIDEBAR_MIN_PCT = 15;
export const SIDEBAR_MAX_PCT = 35;

/**
 * ParseSidebarWidth resolves the persisted pixel width, if usable.
 *
 * @param {string | null} raw - The stored width, if present.
 * @returns {number | null} A valid pixel width or null.
 */
export function parseSidebarWidth(raw: string | null): number | null {
  if (raw === null || !/^\d+$/u.test(raw)) {
    return null;
  }
  const width = Number(raw);
  if (!Number.isSafeInteger(width) || width <= 0) {
    return null;
  }
  return width;
}

/**
 * ClampSidebarWidth keeps a resize within the supported viewport band.
 *
 * @param {number} widthPx - The requested sidebar width.
 * @param {number} viewportPx - The current viewport width.
 * @returns {number} The width clamped to the supported band.
 */
export function clampSidebarWidth(widthPx: number, viewportPx: number): number {
  const min = Math.round((viewportPx * SIDEBAR_MIN_PCT) / FULL_PERCENT);
  const max = Math.round((viewportPx * SIDEBAR_MAX_PCT) / FULL_PERCENT);
  return Math.min(Math.max(Math.round(widthPx), min), max);
}

/** SidebarControl is the docs sidebar resize handle contract. */
export interface SidebarControl {
  readonly getWidth: () => number;
  readonly setWidth: (px: number) => void;
  readonly onResize: (handler: (next: number) => void) => void;
}

/**
 * WireSidebarResize restores the persisted sidebar width on load, then
 * clamps and persists every resize. Blocked storage keeps the visit-only
 * width without persistence. Returns false when the page has no handle.
 *
 * @param {SidebarControl | null} control - The sidebar resize control, if present.
 * @param {() => number} viewport - Reads the current viewport width.
 * @param {{ readonly read: Reader; readonly write: Writer }} deps - Storage reader and writer.
 * @returns {boolean} Whether a sidebar resize control was present.
 */
export function wireSidebarResize(
  control: SidebarControl | null,
  viewport: () => number,
  deps: { readonly read: Reader; readonly write: Writer },
): boolean {
  if (control === null) {
    return false;
  }
  const saved = parseSidebarWidth(deps.read(SIDEBAR_KEY));
  if (saved !== null) {
    control.setWidth(saved);
  }
  control.onResize((next) => {
    const clamped = clampSidebarWidth(next, viewport());
    control.setWidth(clamped);
    try {
      deps.write(SIDEBAR_KEY, String(clamped));
    } catch {
      // Blocked storage keeps the visit-only width without persistence.
    }
  });
  return true;
}

/**
 * DetectBlockedStorage reports whether a storage probe throws.
 *
 * @param {() => void} probe - A browser storage operation.
 * @returns {boolean} Whether the probe threw.
 */
export function detectBlockedStorage(probe: () => void): boolean {
  try {
    probe();
    return false;
  } catch {
    return true;
  }
}

/** A course the Continue card can resume: its title, its landing link, and its page keys and page links in sequence order. */
export interface ResumeCourse {
  readonly id: string;
  readonly title: string;
  readonly href: string;
  readonly keys: readonly string[];
  readonly hrefs: readonly string[];
}

/** A path the Continue card can resume: its title and link, every course it holds, and its core courses. */
export interface ResumePath {
  readonly id: string;
  readonly title: string;
  readonly href: string;
  readonly members: readonly ResumeCourse[];
  readonly core: readonly ResumeCourse[];
}

/** One page of a course landing's page list: its key, its link, and its title. */
export interface CoursePage {
  readonly key: string;
  readonly href: string;
  readonly title: string;
}

/**
 * What the Learn home's Continue card shows for the stored record, in the old card's three modes (tech-docs/003): the start
 * card, a path's next step, a path whose core is finished, or a remembered course.
 */
export type ResumeView =
  | { kind: "start" }
  | { kind: "path-next"; name: string; href: string; mode: "start" | "continue"; course: string }
  | { kind: "path-finished"; name: string; href: string }
  | { kind: "course"; name: string; href: string };

/** The course landing's start control: continue at the next unfinished page, or review a finished course from its first page. */
export type StartAction = { kind: "continue"; href: string; title: string } | { kind: "review"; href: string };

/**
 * RecordVisit returns the record after a visit to `courseID`. A course opened with a path records that path; a course opened
 * without one keeps the remembered path only while it is the same course. Pure — no IO, never throws.
 *
 * @param {ProgressRecord} record - The current progress record.
 * @param {string} courseID - The visited course identity.
 * @param {string} pathID - The chosen path identity, if present.
 * @returns {ProgressRecord} The record with updated visit context.
 */
export function recordVisit(record: ProgressRecord, courseID: string, pathID: string): ProgressRecord {
  const lastPath = pathID === "" && record.lastCourse === courseID ? record.lastPath : pathID;
  return { ...record, lastCourse: courseID, lastPath };
}

/**
 * WithPath keeps the reader's path in a link, so the path context survives the next page (AYB-096). Pure.
 *
 * @param {string} href - The destination link.
 * @param {string} pathID - The current path identity.
 * @returns {string} The destination with its path query when present.
 */
export function withPath(href: string, pathID: string): string {
  return pathID === "" ? href : `${href}?path=${pathID}`;
}

/**
 * CourseNextHref is the link of a course's next unfinished page. A course the reader has not started, and a finished course,
 * link to its landing. Pure — no IO, never throws.
 *
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @param {ResumeCourse} course - The course catalog entry.
 * @returns {string} The next unfinished link or the course landing.
 */
export function courseNextHref(record: ProgressRecord, course: ResumeCourse): string {
  const progress = courseProgressOf(record, course.id, course.keys);
  if (progress.done === 0 || progress.status === "done") {
    return course.href;
  }
  const completed = new Set(record.completed);
  const next = course.keys.findIndex((key) => !completed.has(`${course.id}/${key}`));
  return course.hrefs[next] ?? course.href;
}

function isCourseFinished(record: ProgressRecord, course: ResumeCourse): boolean {
  return courseProgressOf(record, course.id, course.keys).status === "done";
}

/**
 * PathView is the path mode's next step: the remembered course while unfinished, else the first unfinished core course.
 *
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @param {ResumePath} path - The remembered path.
 * @returns {ResumeView} The path’s selected next action or completion view.
 */
function pathView(record: ProgressRecord, path: ResumePath): ResumeView {
  const remembered = path.members.find((course) => course.id === record.lastCourse);
  if (remembered !== undefined && !isCourseFinished(record, remembered)) {
    return {
      kind: "path-next",
      name: path.title,
      href: withPath(courseNextHref(record, remembered), path.id),
      mode: "continue",
      course: remembered.title,
    };
  }

  const next = path.core.find((course) => !isCourseFinished(record, course));
  if (next === undefined) {
    return { kind: "path-finished", name: path.title, href: path.href };
  }
  const started = path.members.some((course) => courseProgressOf(record, course.id, course.keys).done > 0);
  return {
    kind: "path-next",
    name: path.title,
    href: withPath(courseNextHref(record, next), path.id),
    mode: started ? "continue" : "start",
    course: next.title,
  };
}

/**
 * ResumeView picks the Continue card's view (tech-docs/003 Learn Home Card, in order): a remembered path that is loaded is
 * path mode; otherwise a remembered course with pages is course mode; otherwise the start card. Pure — no IO.
 *
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @param {readonly ResumePath[]} paths - The available path catalog.
 * @param {readonly ResumeCourse[]} courses - The available course catalog.
 * @returns {ResumeView} The Continue card’s selected view.
 */
export function resumeView(
  record: ProgressRecord,
  paths: readonly ResumePath[],
  courses: readonly ResumeCourse[],
): ResumeView {
  const path = paths.find((candidate) => candidate.id === record.lastPath);
  if (path !== undefined) {
    return pathView(record, path);
  }

  const course = courses.find((candidate) => candidate.id === record.lastCourse);
  if (course !== undefined && course.keys.length > 0) {
    return { kind: "course", name: course.title, href: courseNextHref(record, course) };
  }
  return { kind: "start" };
}

/**
 * CourseStartAction is the course landing's start control. A reader with no page of the course done keeps the Start link
 * (`null`); a finished course reviews from its first page; any other reader continues at the next unfinished page. Pure.
 *
 * @param {ProgressRecord} record - The reader’s stored progress.
 * @param {string} courseID - The course identity.
 * @param {readonly CoursePage[]} pages - The course’s ordered page catalog.
 * @returns {StartAction | null} The continue or review action, or null when unstarted.
 */
export function courseStartAction(
  record: ProgressRecord,
  courseID: string,
  pages: readonly CoursePage[],
): StartAction | null {
  const first = pages.at(0);
  if (first === undefined) {
    return null;
  }
  const progress = courseProgressOf(
    record,
    courseID,
    pages.map((page) => page.key),
  );
  if (progress.done === 0) {
    return null;
  }
  const completed = new Set(record.completed);
  const next = pages.find((page) => !completed.has(`${courseID}/${page.key}`));
  if (next === undefined) {
    return { kind: "review", href: first.href };
  }
  return { kind: "continue", href: next.href, title: next.title };
}

/**
 * WithTitle puts a title into a label that carries the `{title}` placeholder.
 *
 * @param {string} template - The localized label with its title placeholder.
 * @param {string} title - The replacement title.
 * @returns {string} The rendered label.
 */
function withTitle(template: string, title: string): string {
  return template.split("{title}").join(title);
}

/**
 * ReadResumeCatalog reads the Continue card's catalog hooks: every course, then every path with its courses resolved.
 *
 * @param {QueryScope} card - The Continue card’s query scope.
 * @returns {{ courses: ResumeCourse[]; paths: ResumePath[] }} The courses and resolved paths in the card.
 */
function readResumeCatalog(card: QueryScope): { courses: ResumeCourse[]; paths: ResumePath[] } {
  const courses: ResumeCourse[] = [...card.querySelectorAll<HTMLElement>("[data-continue-course]")].map(
    (item: Readonly<{ dataset: Readonly<DOMStringMap> }>) => ({
      id: String(item.dataset.continueCourse),
      title: String(item.dataset.continueTitle),
      href: String(item.dataset.continueHref),
      keys: listOf(item.dataset.continueKeys),
      hrefs: listOf(item.dataset.continueHrefs),
    }),
  );
  const resolve = (ids: readonly string[]): ResumeCourse[] =>
    ids
      .map((id) => courses.find((course) => course.id === id))
      .filter((course): course is ResumeCourse => course !== undefined);
  const paths = [...card.querySelectorAll<HTMLElement>("[data-continue-path]")].map(
    (item: Readonly<{ dataset: Readonly<DOMStringMap> }>) => ({
      id: String(item.dataset.continuePath),
      title: String(item.dataset.continueTitle),
      href: String(item.dataset.continueHref),
      members: resolve(listOf(item.dataset.continueMembers)),
      core: resolve(listOf(item.dataset.continueCore)),
    }),
  );
  return { courses, paths };
}

/**
 * RenderContinueCard fills the Learn home's Continue card from the stored record: the start card, a path's next step, a
 * finished path's core, or a remembered course. Only the card's text and primary link change, so its fixed box never moves
 * (CLS). A page without the card is left as it is.
 *
 * @param {QueryScope} root - The page query scope.
 * @param {ProgressRecord} record - The reader’s stored progress.
 */
export function renderContinueCard(root: QueryScope, record: ProgressRecord): void {
  const card = root.querySelector("[data-continue-card]");
  if (!(card instanceof HTMLElement)) {
    return;
  }
  const start = card.querySelector("[data-continue-view='start']");
  const resume = card.querySelector("[data-continue-view='resume']");
  const name = card.querySelector("[data-continue-name]");
  const note = card.querySelector("[data-continue-note]");
  const primary = card.querySelector("[data-progress-control='continue-primary']");
  if (
    !(start instanceof HTMLElement) ||
    !(resume instanceof HTMLElement) ||
    !(name instanceof HTMLElement) ||
    !(note instanceof HTMLElement) ||
    !(primary instanceof HTMLAnchorElement)
  ) {
    return;
  }
  const { courses, paths } = readResumeCatalog(card);
  const view = resumeView(record, paths, courses);
  const labels = card.dataset;

  start.hidden = view.kind !== "start";
  resume.hidden = view.kind === "start";
  if (view.kind === "start") {
    primary.setAttribute("href", String(labels.continueStartHref));
    primary.textContent = String(labels.continueChooseLabel);
    return;
  }

  name.textContent = view.name;
  primary.setAttribute("href", view.href);
  note.hidden = view.kind !== "path-finished";
  if (view.kind === "path-finished") {
    note.textContent = withTitle(String(labels.continueFinishedLabel), view.name);
    primary.textContent = String(labels.continueViewLabel);
    return;
  }
  const target = view.kind === "path-next" ? view.course : view.name;
  const template =
    view.kind === "path-next" && view.mode === "start" ? labels.continueStartLabel : labels.continueNextLabel;
  primary.textContent = withTitle(String(template), target);
}

/**
 * RenderCourseStart points a course landing's start control at the reader's next unfinished page, labelled Continue with that
 * page's title, or at the first page of a finished course, labelled Review. A course with no page done keeps its Start link,
 * and a page without the control is left as it is. The path the course was opened with stays in the link.
 *
 * @param {QueryScope} root - The page query scope.
 * @param {ProgressRecord} record - The reader’s stored progress.
 */
export function renderCourseStart(root: QueryScope, record: ProgressRecord): void {
  const control = root.querySelector("[data-course-start]");
  if (!(control instanceof HTMLElement)) {
    return;
  }
  const link = control.querySelector("a.course-start-link");
  if (!(link instanceof HTMLAnchorElement)) {
    return;
  }
  const pages = [...root.querySelectorAll<HTMLElement>("[data-course-pages] li[data-key]")].map(
    (item: Readonly<{ dataset: Readonly<DOMStringMap>; textContent: string }>) => ({
      key: String(item.dataset.key),
      href: String(item.dataset.href),
      title: item.textContent.trim(),
    }),
  );
  const action = courseStartAction(record, String(control.dataset.course), pages);
  if (action === null) {
    return;
  }
  link.setAttribute("href", withPath(action.href, String(control.dataset.path)));
  link.textContent =
    action.kind === "continue"
      ? `${String(control.dataset.continueLabel)}: ${action.title}`
      : String(control.dataset.reviewLabel);
}

/*
 * Browser bootstrap: bind progress controls once per document. The progress
 * island lives outside htmx-swapped regions, so one DOMContentLoaded binding
 * survives partial swaps. Guarded so unit tests (node, no DOM) only exercise
 * the pure helpers above. Browser-only by construction: localStorage and DOM
 * reads/writes only, no fetch or htmx request ever carries the record.
 */
function pathCourseRows(scope: QueryScope): HTMLElement[] {
  return [...scope.querySelectorAll<HTMLElement>("li[data-course][data-lessons]")];
}

// AYB-064: the path landing reads the same record. Each syllabus row shows its course state, each core phase line
// counts its finished courses, and the start card counts the finished core courses. An extension counts its own
// rows in its summary line, and no start-card count includes it.
const renderPathDisplay = (record: ProgressRecord): void => {
  const finishedIn = (rows: readonly DataHooks[]): number =>
    rows.filter((row) => rowStatus(row, record) === "done").length;
  for (const row of pathCourseRows(document)) {
    const label = row.querySelector<HTMLElement>("[data-course-status]");
    if (label !== null) {
      label.textContent = pathStatusLabel(row, rowStatus(row, record));
    }
  }
  for (const phase of document.querySelectorAll<HTMLElement>("section[data-phase], details[data-extension]")) {
    const count = phase.querySelector<HTMLElement>("[data-phase-progress]");
    if (count === null) {
      continue;
    }
    const rows = pathCourseRows(phase);
    const done = finishedIn(rows);
    count.textContent = formatProgressCount(done, rows.length, count.dataset.countPattern ?? "");
    renderPhaseLine(phase, phaseStatusOf(done, rows.length), done, rows.length);
  }
  const start = document.querySelector<HTMLElement>("[data-path-progress]");
  if (start !== null) {
    const core = pathCourseRows(document).filter(
      (row: Readonly<Pick<Element, "closest">>) => row.closest("[data-phase]") !== null,
    );
    start.textContent = formatProgressCount(finishedIn(core), core.length, start.dataset.countPattern ?? "");
  }
};

function wireTabsSection(): void {
  // E5: tabbed content gains tablist semantics with keyboard travel.
  // Panels stay usable stacked content when scripts are off; the tablist
  // layers on top without changing the authored copy.
  for (const [regionIndex, region] of document.querySelectorAll<HTMLElement>(TABS_SELECTOR).entries()) {
    const panelElements = [...region.querySelectorAll<HTMLElement>(":scope [data-tab], :scope .tab-panel")];
    if (panelElements.length === 0) {
      continue;
    }
    const items = region.dataset.tabs ?? "";
    const labels = tabLabels(items, panelElements.length);
    const list = document.createElement("div");
    list.setAttribute("role", "tablist");
    const tabButtons: HTMLButtonElement[] = [];
    for (const [index, panel] of panelElements.entries()) {
      const tabId = `content-tab-${regionIndex}-${index}`;
      const panelId = `content-tabpanel-${regionIndex}-${index}`;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("id", panelId);
      panel.setAttribute("aria-labelledby", tabId);
      const tab = document.createElement("button");
      tab.setAttribute("role", "tab");
      tab.setAttribute("id", tabId);
      tab.setAttribute("aria-controls", panelId);
      tab.setAttribute("tabindex", index === 0 ? "0" : "-1");
      tab.textContent = tabLabel(items, index);
      tab.type = "button";
      tabButtons.push(tab);
      list.append(tab);
    }
    region.prepend(list);
    const group: TabGroup = {
      labels,
      panels: panelElements.map((panel: Readonly<Pick<Element, "removeAttribute" | "setAttribute">>) => ({
        setSelected: (selected) => {
          if (selected) {
            panel.removeAttribute("hidden");
          } else {
            panel.setAttribute("hidden", "");
          }
        },
      })),
      setActive: (index) => {
        for (const [position, tab] of tabButtons.entries()) {
          tab.setAttribute("aria-selected", position === index ? "true" : "false");
          tab.setAttribute("tabindex", position === index ? "0" : "-1");
        }
      },
      onSelect: (handler) => {
        for (const [index, tab] of tabButtons.entries()) {
          tab.addEventListener("click", () => {
            handler(index);
          });
        }
        list.addEventListener("keydown", (event: Readonly<Pick<KeyboardEvent, "key" | "preventDefault">>) => {
          const current =
            document.activeElement instanceof HTMLButtonElement ? tabButtons.indexOf(document.activeElement) : -1;
          if (current === -1) {
            return;
          }
          let next: number;
          if (event.key === "ArrowRight") {
            next = nextTabIndex(current, tabButtons.length, 1);
          } else if (event.key === "ArrowLeft") {
            next = nextTabIndex(current, tabButtons.length, -1);
          } else if (event.key === "Home") {
            next = 0;
          } else if (event.key === "End") {
            next = tabButtons.length - 1;
          } else {
            return;
          }
          event.preventDefault();
          tabButtons[next]?.focus();
          handler(next);
        });
      },
    };
    wireTabGroup(group);
  }
}

function wireCopySection(): void {
  // E4: code copy buttons with confirmation feedback. The copied
  // payload is the sibling code block's own text; clipboard access is a
  // browser-only effect with no request involved.
  for (const button of document.querySelectorAll<HTMLElement>(COPY_SELECTOR)) {
    const code = button.previousElementSibling;
    const source = code?.textContent ?? "";
    const labels: CopyLabels = {
      copy: button.dataset.copyLabel ?? "Copy",
      copied: button.dataset.copiedLabel ?? "Copied",
      failed: button.dataset.failedLabel ?? "Copy failed",
    };
    const control: CopyControl = {
      source,
      setState: (state, label) => {
        button.textContent = label;
        button.dataset.copied = state;
      },
      onActivate: (handler) => {
        button.addEventListener("click", handler);
      },
    };
    wireCopyControl(control, {
      copyText: async (text) => navigator.clipboard.writeText(text),
      labels,
    });
  }
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    const visitOnly = createBlockedStore();
    const blocked = detectBlockedStorage(() => {
      globalThis.localStorage.setItem("__ayokoding_probe__", "1");
      globalThis.localStorage.removeItem("__ayokoding_probe__");
    });
    const reader: Reader = blocked ? visitOnly.read : (key) => globalThis.localStorage.getItem(key);
    const writer: Writer = blocked
      ? visitOnly.write
      : (key, value) => {
          globalThis.localStorage.setItem(key, value);
        };
    const remover = blocked
      ? visitOnly.remove
      : (key: string) => {
          globalThis.localStorage.removeItem(key);
        };
    if (blocked) {
      // E6: the shell renders the notice hidden; it surfaces only when
      // storage refuses reads and writes, and the page stays usable.
      for (const notice of document.querySelectorAll<HTMLElement>(BLOCKED_NOTICE_SELECTOR)) {
        notice.removeAttribute("hidden");
      }
    }

    // E1: course completed state (badges plus the completed-count line).
    const renderCourseDisplay = (record: ProgressRecord): void => {
      const markers: CourseMarker[] = [];
      for (const badge of document.querySelectorAll<HTMLElement>(LESSON_MARKER_SELECTOR)) {
        const course = badge.dataset.course ?? "";
        const lesson = badge.dataset.lesson ?? "";
        markers.push({
          pageID: `${course}/${lesson}`,
          setCompleted: (completed) => {
            if (completed) {
              badge.removeAttribute("hidden");
            } else {
              badge.setAttribute("hidden", "");
            }
          },
        });
      }
      const done = refreshCourseDisplay(markers, record);
      for (const section of document.querySelectorAll<HTMLElement>(COURSE_COUNT_SELECTOR)) {
        const { course } = section.dataset;
        // A section that names its course counts the pages that course lists, the same list the course landing, the path
        // rows, and the lesson bar read (AYB-076). A section with no course counts its own markers against its total.
        const keys = listOf(section.dataset.lessons);
        const progress = course === undefined ? null : courseProgressOf(record, course, keys);
        const total = progress === null ? Number(section.dataset.total ?? "0") : progress.total;
        const count = progress === null ? done : progress.done;
        const line = section.querySelector<HTMLElement>("[data-course-count]");
        if (line !== null) {
          line.textContent = formatProgressCount(count, total, section.dataset.countPattern ?? "");
        }
        const fill = section.querySelector<HTMLElement>("[data-course-fill]");
        if (fill !== null) {
          fill.style.width = `${total > 0 ? Math.min(FULL_PERCENT, (count / total) * FULL_PERCENT) : 0}%`;
        }
        // The old progress summary's status word: not started, in progress, or done, from the same stored pages.
        const status = section.querySelector<HTMLElement>("[data-course-status]");
        if (status !== null && progress !== null) {
          status.textContent = courseStateLabel(progress.status, status.dataset);
        }
        // The old status label's icon follows the same state as the word (DWT-013).
        if (progress !== null) {
          renderCourseStatusIcon(section, progress.status);
        }
        // The storage line says the progress is saved in this browser, so it stays hidden while storage is blocked.
        const saved = section.querySelector<HTMLElement>("[data-course-saved]");
        if (saved !== null) {
          saved.hidden = blocked;
        }
      }
      renderPathDisplay(record);
      renderLearnCardDisplay(document, record);
      renderContinueCard(document, record);
      renderCourseStart(document, record);
    };
    const wireResetSection = (): void => {
      const resetButton = document.querySelector<HTMLElement>(RESET_TRIGGER_SELECTOR);
      if (resetButton !== null) {
        const notice = resetButton.parentElement?.querySelector<HTMLElement>("[role='status']") ?? null;
        const status =
          notice === null
            ? null
            : {
                setText: (message: string) => {
                  notice.textContent = message;
                },
              };
        // The shell renders the localized wording on the button; English is the fallback when an attribute is absent.
        const resetLabels: ResetLabels = {
          confirm: resetButton.dataset.confirmText ?? "Reset all learning progress in this browser?",
          done: resetButton.dataset.doneText ?? "Progress reset.",
        };
        const dialogElement =
          resetButton.parentElement?.querySelector<HTMLDialogElement>("dialog[data-progress-reset-dialog]") ?? null;
        const questionElement = dialogElement?.querySelector<HTMLElement>("[data-reset-question]") ?? null;
        const resetDialog: ResetDialog | null =
          dialogElement === null || questionElement === null
            ? null
            : {
                open: (question: string) => {
                  questionElement.textContent = question;
                  dialogElement.returnValue = "";
                  dialogElement.showModal();
                },
                onClose: (listener: () => void) => {
                  dialogElement.addEventListener("close", listener);
                },
                choice: () => dialogElement.returnValue,
              };
        const askReset = resetDialogAsker(resetDialog);
        resetButton.addEventListener("click", () => {
          wireResetControl(resetButton, status, {
            confirmDialog: askReset,
            remove: (key: string) => {
              remover(key);
              // The reset clears the record, so the counts and the Continue card return to their start state at once.
              renderCourseDisplay(loadRecord(reader));
            },
            labels: resetLabels,
          });
        });
      }
    };
    wireResetSection();
    const wireThemeSection = (): void => {
      // E7: persisted theme toggle. Browser-only: a document attribute plus
      // the persisted theme key, no request involved.
      const themeGroup = document.querySelector<HTMLElement>(THEME_TOGGLE_SELECTOR);
      if (themeGroup !== null) {
        const options = [...themeGroup.querySelectorAll<HTMLElement>("[data-theme-option]")];
        const systemQuery =
          typeof globalThis.matchMedia === "function" ? globalThis.matchMedia("(prefers-color-scheme: dark)") : null;
        let current: ThemePreference = "light";
        const control: ThemeControl = {
          setPreference: (preference) => {
            current = preference;
            const dark = resolveTheme(preference, systemQuery?.matches === true);
            document.documentElement.dataset.theme = dark;
            document.documentElement.dataset.themePreference = preference;
            for (const option of options) {
              option.setAttribute("aria-pressed", option.dataset.themeOption === preference ? "true" : "false");
            }
          },
          onSelect: (handler) => {
            for (const option of options) {
              option.addEventListener("click", () => {
                handler(parseTheme(String(option.dataset.themeOption)));
              });
            }
          },
        };
        wireThemeToggle(control, { read: reader, write: writer });
        // A system preference follows the operating system while the page is open.
        systemQuery?.addEventListener("change", () => {
          if (current === "system") {
            control.setPreference("system");
          }
        });
      }
    };
    wireThemeSection();
    const wireSidebarSection = (): void => {
      // E7: persisted sidebar resize. Drag and arrow-key travel resize the
      // sidebar custom property; the persisted pixel width restores on load.
      const resizeHandle = document.querySelector<HTMLElement>(SIDEBAR_RESIZE_SELECTOR);
      if (resizeHandle !== null) {
        const readWidth = (): number => {
          const raw = document.documentElement.style.getPropertyValue("--sidebar-width");
          return parseSidebarWidth(raw.replace("px", "").trim()) ?? DEFAULT_SIDEBAR_WIDTH_PX;
        };
        const applyWidth = (px: number): void => {
          document.documentElement.style.setProperty("--sidebar-width", `${px}px`);
          resizeHandle.setAttribute("aria-valuenow", String(px));
        };
        const resizeHandlers: ((next: number) => void)[] = [];
        const fireResize = (next: number): void => {
          for (const handler of resizeHandlers) {
            handler(next);
          }
        };
        const control: SidebarControl = {
          getWidth: readWidth,
          setWidth: applyWidth,
          onResize: (handler) => {
            resizeHandlers.push(handler);
          },
        };
        resizeHandle.addEventListener("keydown", (event: Readonly<Pick<KeyboardEvent, "key" | "preventDefault">>) => {
          const step = 20;
          const current = readWidth();
          if (event.key === "ArrowRight" || event.key === "ArrowUp") {
            event.preventDefault();
            fireResize(current + step);
          } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
            event.preventDefault();
            fireResize(current - step);
          } else if (event.key === "Home") {
            event.preventDefault();
            fireResize(0);
          } else if (event.key === "End") {
            event.preventDefault();
            fireResize(Number.MAX_SAFE_INTEGER);
          }
        });
        resizeHandle.addEventListener("pointerdown", (event: Readonly<Pick<PointerEvent, "clientX" | "pointerId">>) => {
          try {
            resizeHandle.setPointerCapture(event.pointerId);
          } catch {
            // Pointer capture is best-effort; dragging still works.
          }
          const startX = event.clientX;
          const startWidth = readWidth();
          const move = (moveEvent: Readonly<Pick<PointerEvent, "clientX">>): void => {
            fireResize(startWidth + (moveEvent.clientX - startX));
          };
          const up = (): void => {
            resizeHandle.removeEventListener("pointermove", move);
            resizeHandle.removeEventListener("pointerup", up);
          };
          resizeHandle.addEventListener("pointermove", move);
          resizeHandle.addEventListener("pointerup", up);
        });
        wireSidebarResize(control, () => window.innerWidth, { read: reader, write: writer });
      }
    };
    wireSidebarSection();
    const wireVisitSection = (): void => {
      // AYB-099: a course landing or a lesson records its course, and the path it was opened with, so the Continue card can
      // resume there. The visit hook is hidden; the record stays in this browser.
      const visit = document.querySelector<HTMLElement>("[data-progress-visit]");
      if (visit !== null) {
        saveRecord(writer, recordVisit(loadRecord(reader), String(visit.dataset.course), String(visit.dataset.path)));
      }
    };
    wireVisitSection();
    decorateContentsLessons(document);
    renderCourseDisplay(loadRecord(reader));

    const completionBindings: { readonly toggle: CompletionToggle; readonly labels: CompletionLabels }[] = [];
    const wireCompletionSection = (): void => {
      // E1: lesson completion toggles bound to the progress island. Each change re-renders the course counts in place.
      for (const button of document.querySelectorAll<HTMLElement>(COMPLETE_TRIGGER_SELECTOR)) {
        const pageID = button.dataset.page ?? "";
        if (!isValidPageID(pageID)) {
          continue;
        }
        const labels: CompletionLabels = {
          mark: button.dataset.markLabel ?? "Mark as complete",
          unmark: button.dataset.unmarkLabel ?? "Mark as not complete",
        };
        const region = button.closest("[data-progress-region]");
        const live = region?.querySelector<HTMLElement>("[data-progress-status]") ?? null;
        const status =
          live === null
            ? null
            : {
                setText: (message: string) => {
                  live.textContent = message;
                },
              };
        const toggle: CompletionToggle = {
          pageID,
          setPressed: (pressed, label) => {
            button.setAttribute("aria-pressed", pressed ? "true" : "false");
            button.textContent = label;
          },
          onToggle: (handler) => {
            button.addEventListener("click", handler);
          },
        };
        if (
          wireCompletionToggle(toggle, status, { read: reader, write: writer, labels, onChange: renderCourseDisplay })
        ) {
          completionBindings.push({ toggle, labels });
        }
      }
    };
    wireCompletionSection();
    const wireLessonPrimarySection = (): void => {
      // E1: the lesson's primary action completes the lesson when it is not yet complete, then follows its link.
      for (const link of document.querySelectorAll<HTMLElement>("[data-progress-control='lesson-primary']")) {
        const pageID = link.dataset.page ?? "";
        if (!isValidPageID(pageID)) {
          continue;
        }
        link.addEventListener("click", () => {
          const record = markComplete(loadRecord(reader), pageID);
          saveRecord(writer, record);
          for (const { toggle, labels } of completionBindings) {
            syncCompletionToggle(toggle, record, labels);
          }
          renderCourseDisplay(record);
        });
      }
    };
    wireLessonPrimarySection();
    wireTabsSection();
    wireCopySection();
    const wireCrossTabSection = (): void => {
      // Cross-tab sync: another tab's write re-renders this tab without reload.
      subscribeCrossTab(
        (listener) => {
          globalThis.addEventListener("storage", (event: Readonly<Pick<StorageEvent, "key">>) => {
            listener(event.key);
          });
        },
        () => loadRecord(reader),
        (record) => {
          for (const { toggle, labels } of completionBindings) {
            syncCompletionToggle(toggle, record, labels);
          }
          renderCourseDisplay(record);
        },
      );
    };
    wireCrossTabSection();
  });
}
