# Requirements Document

## Introduction

The To Do List Life Dashboard is a standalone web application that serves as a personal productivity hub. It provides users with a greeting panel, a Pomodoro-style focus timer, a full-featured to-do list, a quick links manager, and a theme toggle — all in a single-page, zero-dependency HTML/CSS/Vanilla JavaScript application. All data is persisted client-side using the browser's Local Storage API. No backend server or build step is required.

## Glossary

- **Dashboard**: The single-page web application described in this document.
- **LocalStorage_Manager**: The module responsible for reading from and writing to the browser's Local Storage API.
- **Greeting_Panel**: The UI section that displays the current date, current time, a time-sensitive greeting, and the user's name.
- **Focus_Timer**: The UI section that implements a 25-minute countdown (Pomodoro) timer.
- **Task_Manager**: The UI section and associated logic that manages the to-do list.
- **Task**: A single to-do item with a title, a completion status, and a unique identifier.
- **Quick_Links_Manager**: The UI section and associated logic that manages a list of user-defined hyperlinks.
- **Quick_Link**: A user-defined URL with an associated label.
- **Theme_Controller**: The module responsible for applying and persisting the visual theme.
- **Light_Mode**: A visual theme using light background colors and dark text.
- **Dark_Mode**: A visual theme using dark background colors and light text.
- **Session**: The period from when the Dashboard loads in the browser until the page is closed or reloaded.

---

## Requirements

### Requirement 1: Greeting and Personalization

**User Story:** As a user, I want to see my name, the current date and time, and a greeting that matches the time of day, so that the Dashboard feels personal and contextually relevant when I open it.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Greeting_Panel SHALL display the current date in a human-readable format (e.g., "Monday, June 26, 2025").
2. WHILE the Dashboard is open, THE Greeting_Panel SHALL update the displayed time every second to reflect the current local time in HH:MM:SS format.
3. WHEN the current local hour is between 05:00 and 11:59 inclusive, THE Greeting_Panel SHALL display exactly one greeting: "Good Morning".
4. WHEN the current local hour is between 12:00 and 17:59 inclusive, THE Greeting_Panel SHALL display exactly one greeting: "Good Afternoon".
5. WHEN the current local hour is between 18:00 and 21:59 inclusive, THE Greeting_Panel SHALL display exactly one greeting: "Good Evening".
6. WHEN the current local hour is between 22:00 and 23:59 or between 00:00 and 04:59 inclusive, THE Greeting_Panel SHALL display exactly one greeting: "Good Night".
7. THE Greeting_Panel SHALL ensure that at any given time exactly one greeting is displayed, with all 24 hours covered by the four mutually exclusive time ranges defined in criteria 3–6.
8. THE Greeting_Panel SHALL provide an input field that allows the user to enter or update their name; the user SHALL be able to submit the name by pressing the Enter key or activating a confirm button; the name SHALL be limited to a maximum of 50 characters.
9. WHEN the user submits a name, THE LocalStorage_Manager SHALL persist the name to Local Storage under a defined key.
10. WHEN the Dashboard loads and a saved name exists in Local Storage, THE Greeting_Panel SHALL display the saved name without requiring the user to re-enter it.
11. WHEN no saved name exists in Local Storage, THE Greeting_Panel SHALL display the placeholder text "Enter your name" in the name input field.
12. IF the user attempts to submit a name that is empty or contains only whitespace, THEN THE Greeting_Panel SHALL not persist the name and SHALL retain any previously saved name in Local Storage unchanged.

---

### Requirement 2: Focus Timer

**User Story:** As a user, I want a 25-minute countdown timer with start, stop, and reset controls, so that I can use the Pomodoro technique to manage focused work sessions.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Focus_Timer SHALL display a countdown initialized to 25 minutes and 00 seconds (25:00).
2. WHEN the user activates the Start control, THE Focus_Timer SHALL begin counting down from the currently displayed time at a rate of one second per second, with the first decrement occurring within one second of activation.
3. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL update the displayed time every second.
4. WHEN the user activates the Stop control, THE Focus_Timer SHALL pause the countdown and retain the current remaining time.
5. WHEN the user activates the Reset control, THE Focus_Timer SHALL stop any active countdown and reset the displayed time to 25:00.
6. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL stop automatically and display 00:00.
7. WHEN the countdown reaches 00:00, THE Focus_Timer SHALL attempt to display a visible on-screen notification to the user that the session is complete.
8. IF the on-screen notification in criterion 7 fails to display, THEN the Focus_Timer having stopped at 00:00 SHALL not be affected; the timer stop is independent of the notification outcome.
9. WHILE the Focus_Timer is counting down, THE Focus_Timer SHALL disable the Start control to prevent duplicate timers.
10. WHILE the Focus_Timer is paused or reset, THE Focus_Timer SHALL disable the Stop control and SHALL enable the Start control.

---

### Requirement 3: To-Do List

**User Story:** As a user, I want to add, edit, complete, delete, and sort my tasks, so that I can track and manage my daily responsibilities in one place.

#### Acceptance Criteria

1. THE Task_Manager SHALL provide an input field and a submit control that allow the user to add a new Task.
2. WHEN the user submits a non-empty task title, THE Task_Manager SHALL add a new Task with the provided title (maximum 500 characters), a unique identifier, and an initial completion status of pending.
3. IF the user attempts to submit an empty task title, THEN THE Task_Manager SHALL not add a Task and SHALL display an inline validation message indicating that the title must not be empty.
4. THE Task_Manager SHALL display each Task with its title, a toggle control for completion status, an edit control, and a delete control.
5. WHEN the user activates the completion toggle on a Task, THE Task_Manager SHALL update that Task's completion status to the opposite of its current status and apply a distinct visual style (e.g., strikethrough) to completed Tasks.
6. WHEN the user activates the edit control on a Task, THE Task_Manager SHALL enter an inline editing state that replaces the Task's title display with an editable input field, and SHALL expose both a save control and a discard control.
7. WHEN the user activates the save control during an inline edit and the edited title is non-empty (maximum 500 characters), THE Task_Manager SHALL update the Task's stored title and exit the editing state.
8. IF the user activates the save control during an inline edit and the edited title is empty, THEN THE Task_Manager SHALL not save the change and SHALL display an inline validation message indicating that the title must not be empty.
9. WHEN the user activates the discard control during an inline edit, THE Task_Manager SHALL exit the editing state without modifying the Task's stored title.
10. WHEN the user activates the delete control on a Task, THE Task_Manager SHALL remove that Task from the list permanently.
11. THE Task_Manager SHALL provide a sort control that offers the following options: A–Z (alphabetical ascending), Z–A (alphabetical descending), Completed (completed tasks first), Pending (pending tasks first).
12. WHEN the user selects a sort option, THE Task_Manager SHALL reorder the displayed Task list according to the selected option without permanently altering the stored order.
13. WHEN any Task is added, edited, toggled, or deleted, THE LocalStorage_Manager SHALL persist the full updated Task list to Local Storage.
14. WHEN the Dashboard loads and saved Tasks exist in Local Storage, THE Task_Manager SHALL restore and display all saved Tasks.
15. IF Local Storage is unavailable or returns an error when restoring Tasks on load, THEN THE Task_Manager SHALL display an empty task list and SHALL show a visible warning to the user that saved tasks could not be loaded.

---

### Requirement 4: Quick Links

**User Story:** As a user, I want to save and open my favorite website links from the Dashboard, so that I can navigate to frequently visited sites without leaving the app.

#### Acceptance Criteria

1. THE Quick_Links_Manager SHALL provide an input field for a link label (maximum 100 characters) and a URL input field (maximum 2048 characters), and a submit control to add a new Quick_Link.
2. WHEN the user submits a Quick_Link with a non-empty label and a URL that begins with "http://" or "https://", THE Quick_Links_Manager SHALL add the Quick_Link to the list.
3. IF the user attempts to submit a Quick_Link with an empty label, THEN THE Quick_Links_Manager SHALL not add the Quick_Link and SHALL display an inline validation message indicating that the label is required.
4. IF the user attempts to submit a Quick_Link with an empty URL or a URL that does not begin with "http://" or "https://", THEN THE Quick_Links_Manager SHALL not add the Quick_Link and SHALL display an inline validation message indicating that the URL must be a valid http or https address.
5. WHERE the Quick_Links_Manager has at least one saved Quick_Link, THE Quick_Links_Manager SHALL display each Quick_Link as a clickable element showing the link's label.
6. WHERE the Quick_Links_Manager has no saved Quick_Links, THE Quick_Links_Manager SHALL display an empty-state message (e.g., "No links saved yet").
7. WHEN the user activates a Quick_Link element, THE Dashboard SHALL open the associated URL in a new browser tab.
8. WHEN the user activates the delete control on a Quick_Link, THE Quick_Links_Manager SHALL remove that Quick_Link from the list permanently.
9. WHEN any Quick_Link is added or deleted, THE LocalStorage_Manager SHALL persist the full updated Quick_Link list to Local Storage; IF the Local Storage write fails (e.g., due to quota limits or browser restrictions), THEN THE Quick_Links_Manager SHALL reject the operation and notify the user that the change could not be saved.
10. WHEN the Dashboard loads and saved Quick_Links exist in Local Storage, THE Quick_Links_Manager SHALL restore and display all saved Quick_Links.
11. THE Quick_Links_Manager SHALL enforce a maximum of 20 Quick_Links; IF the user attempts to add a Quick_Link when the list already contains 20 entries, THEN THE Quick_Links_Manager SHALL not add the Quick_Link and SHALL display an inline message indicating that the maximum number of links has been reached.

---

### Requirement 5: Theme Settings

**User Story:** As a user, I want to switch between a light and dark theme and have my preference remembered, so that I can use the Dashboard comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE Theme_Controller SHALL provide a toggle control that switches the Dashboard between Light_Mode and Dark_Mode, and the toggle SHALL visually reflect the currently active theme at all times.
2. WHEN the user activates the theme toggle, THE Theme_Controller SHALL apply the selected theme to the entire Dashboard within 100 milliseconds without requiring a page reload.
3. WHEN the user activates the theme toggle, THE LocalStorage_Manager SHALL persist the selected theme preference to Local Storage.
4. WHEN the Dashboard loads and a saved theme preference exists in Local Storage with a value of either "light" or "dark", THE Theme_Controller SHALL apply exactly that theme before the Dashboard becomes visible to prevent a flash of the wrong theme; IF the stored value is unrecognized or corrupted, THE Theme_Controller SHALL fall back to Light_Mode.
5. WHEN no saved theme preference exists in Local Storage, THE Theme_Controller SHALL apply Light_Mode as the default theme.

---

### Requirement 6: Data Persistence and File Structure

**User Story:** As a developer, I want the application to follow strict file structure and storage rules, so that the codebase remains clean, maintainable, and free of server-side dependencies.

#### Acceptance Criteria

1. THE Dashboard SHALL be implemented using exactly one HTML file, one CSS file located inside a `css/` directory, and one JavaScript file located inside a `js/` directory; this file structure constraint is mandatory regardless of whether alternative structures would still produce a functional application.
2. THE Dashboard SHALL not require any backend server, build tool, or external JavaScript framework to run.
3. THE LocalStorage_Manager SHALL use distinct Local Storage keys prefixed with `dashboard_` followed by a data-type identifier (e.g., `dashboard_username`, `dashboard_tasks`, `dashboard_links`, `dashboard_theme`) to avoid key collisions.
4. WHEN the Dashboard is opened as a standalone HTML file in a modern browser (Chrome, Firefox, Edge, Safari), THE Dashboard SHALL load and function correctly, where "correctly" means no uncaught JavaScript exceptions and no failed resource loads are reported in the browser console.
5. IF Local Storage is unavailable (e.g., private browsing mode, storage quota exceeded, or browser security restrictions), THEN THE Dashboard SHALL fall back to in-memory storage for the current session and SHALL display a visible persistent warning to the user that data will not be saved between sessions.
6. THE Dashboard SHALL render and operate correctly on viewport widths from 320px to 2560px, where "correctly" means no content is clipped, overlapping, or hidden outside the scrollable area at any viewport width within that range.
