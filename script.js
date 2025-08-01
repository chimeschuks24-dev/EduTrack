// --- START OF FILE script.js ---
// --- Key for storing dark mode preference ---
const DARK_MODE_KEY = 'eduTrackDarkMode';

// --- Data Storage ---
let courses = [];
let students = [];
let attendanceRecords = [];
let currentUser = null; // Logged-in user state
let previouslyFocusedElement = null; // For modal focus management

// --- Sidebar Navigation Items ---
const navItems = [
    { tab: 'dashboard', icon: 'fa-tachometer-alt', text: 'Dashboard', active: true },
    { tab: 'courses', icon: 'fa-book', text: 'Courses' },
    { tab: 'students', icon: 'fa-users', text: 'Students' },
    { tab: 'attendance', icon: 'fa-clipboard-check', text: 'Attendance' },
    { tab: 'reports', icon: 'fa-chart-bar', text: 'Reports' },
    { tab: 'archives', icon: 'fa-archive', text: 'Archives' },
    { tab: 'profile', icon: 'fa-user-cog', text: 'Profile' }
];

// --- DOM Elements ---
const notificationArea = document.getElementById('notification-area');
const authContainer = document.getElementById('auth-container');
const appContainer = document.getElementById('app-container');
const signinPage = document.getElementById('signin-page');
const signupPage = document.getElementById('signup-page');
const signinForm = document.getElementById('signin-form');
const signupForm = document.getElementById('signup-form');
const signinError = document.getElementById('signin-error');
const signinErrorText = document.getElementById('signin-error-text');
const signupError = document.getElementById('signup-error');
const signupErrorText = document.getElementById('signup-error-text');
const signupEmailError = document.getElementById('signup-email-error');
const signupPasswordError = document.getElementById('signup-password-error');
const signupConfirmPasswordError = document.getElementById('signup-confirm-password-error');

const userDisplayName = document.getElementById('user-display-name');
const userAvatar = document.getElementById('user-avatar');
const userEmailDropdown = document.getElementById('user-email-dropdown');
const mobileUserAvatar = document.getElementById('mobile-user-avatar');
const mobileUserName = document.getElementById('mobile-user-name');
const mobileUserEmail = document.getElementById('mobile-user-email');
const welcomeName = document.getElementById('welcome-name');
const currentDateEl = document.getElementById('current-date');


const userMenuButton = document.getElementById('user-menu-button');
const userMenuDropdown = document.getElementById('user-menu-dropdown');
const profileMenuBtn = document.getElementById('profile-menu-btn');
const logoutBtn = document.getElementById('logout-btn');

const profilePageAvatar = document.getElementById('profile-page-avatar');
const profileName = document.getElementById('profile-name');
const profileEmail = document.getElementById('profile-email');
const profileDepartment = document.getElementById('profile-department');
const profileSchoolLevel = document.getElementById('profile-school-level');
const profileLogoutBtn = document.getElementById('profile-logout-btn');

const mainContentAreas = document.querySelectorAll('.content-area');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileSidebar = document.getElementById('mobile-sidebar');
const mobileSidebarOverlay = document.getElementById('mobile-sidebar-overlay');
const closeMobileMenuBtn = document.getElementById('close-mobile-menu');
const mobileProfileBtn = document.getElementById('mobile-profile-btn');
const mobileLogoutBtn = document.getElementById('mobile-logout-btn');

const darkModeToggle = document.getElementById('dark-mode-toggle');

const addCourseModal = document.getElementById('add-course-modal');
const addCourseForm = document.getElementById('add-course-form');
const courseModalTitle = document.getElementById('course-modal-title');
const courseEditIdInput = document.getElementById('course-edit-id');

const addStudentModal = document.getElementById('add-student-modal');
const addStudentForm = document.getElementById('add-student-form');
const studentModalTitle = document.getElementById('student-modal-title');
const studentEditIdInput = document.getElementById('student-edit-id');

const importStudentsModal = document.getElementById('import-students-modal');
const importStudentsForm = document.getElementById('import-students-form');
const dropzone = document.getElementById('dropzone');
const csvFileInput = document.getElementById('csv-file');
const fileInfoDiv = document.getElementById('file-info');
const fileNameSpan = document.getElementById('file-name');
const fileSizeSpan = document.getElementById('file-size');
const removeFileBtn = document.getElementById('remove-file');
const submitImportBtn = document.getElementById('submit-import-students');
let selectedCsvFile = null;

const takeAttendanceModal = document.getElementById('take-attendance-modal');
const takeAttendanceForm = document.getElementById('take-attendance-form');
const attendanceCourseSelect = document.getElementById('attendance-course');
const attendanceDateInput = document.getElementById('attendance-date');
const attendanceStudentsList = document.getElementById('attendance-students-list');
const selectAllBtn = document.getElementById('select-all');
const deselectAllBtn = document.getElementById('deselect-all');
const saveAttendanceBtn = document.getElementById('save-attendance-btn');
const studentCountSpan = document.getElementById('student-count');

const semesterReportForm = document.getElementById('semester-report-form');
const studentReportForm = document.getElementById('student-report-form');
const reportResultsDiv = document.getElementById('report-results');
const reportTitle = document.getElementById('report-title');
const reportTableHead = document.getElementById('report-table-head');
const reportTableBody = document.getElementById('report-table-body');
const reportNoResults = document.getElementById('report-no-results');
const exportReportBtn = document.getElementById('export-report');
let currentReportData = [];

const archiveFilterForm = document.getElementById('archive-filter-form');
const resetArchiveFilterBtn = document.getElementById('reset-archive-filter');

const viewModal = document.getElementById('view-modal');
const viewModalTitle = document.getElementById('view-modal-title');
const viewModalContent = document.getElementById('view-modal-content');

const enrollModal = document.getElementById('enrollModal');
const enrollForm = document.getElementById('enroll-form');
const enrollCourseIdInput = document.getElementById('enroll-course-id');
const enrollStudentListDiv = document.getElementById('enroll-student-list');
const enrollErrorDiv = document.getElementById('enroll-error');
const enrollModalCourseNameSpan = document.getElementById('enroll-modal-course-name');
const enrollSelectAllBtn = document.getElementById('enroll-select-all-btn');
const enrollDeselectAllBtn = document.getElementById('enroll-deselect-all-btn');

const totalCoursesEl = document.getElementById('total-courses');
const totalStudentsEl = document.getElementById('total-students');
const todayAttendanceCountEl = document.getElementById('today-attendance-count');
const totalAttendanceRecordsEl = document.getElementById('total-attendance-records');

// EARLY DIAGNOSTIC FOR ENROLL MODAL ELEMENTS
console.log("SCRIPT LOAD: enrollModal:", document.getElementById('enrollModal'));
console.log("SCRIPT LOAD: enrollForm:", document.getElementById('enroll-form'));
console.log("SCRIPT LOAD: enrollCourseIdInput:", document.getElementById('enroll-course-id'));
console.log("SCRIPT LOAD: enrollStudentListDiv:", document.getElementById('enroll-student-list'));
console.log("SCRIPT LOAD: enrollErrorDiv:", document.getElementById('enroll-error'));
console.log("SCRIPT LOAD: enrollModalCourseNameSpan:", document.getElementById('enroll-modal-course-name'));


// --- API Helper ---
const API_BASE_URL = '/api';

async function apiRequest(endpoint, method = 'GET', data = null) {
    const url = `${API_BASE_URL}${endpoint}`;
    const options = {
        method: method,
        headers: {}, // Initialize headers
        credentials: 'include'
    };

    if (data) {
        if (data instanceof FormData) {
            options.body = data;
            // DO NOT set Content-Type for FormData, browser will do it with boundary
        } else {
            options.headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(data);
        }
    }

    try {
        const response = await fetch(url, options);
        let responseData = {};
        let errorText = '';

        try {
            // Try to clone and parse as JSON. If it fails, it might not be JSON.
            responseData = await response.clone().json();
        } catch (jsonError) {
            // If not JSON, and response is not OK, try to get text for error message
            if (!response.ok) {
                try { errorText = await response.text(); } catch (textError) { errorText = 'Could not read error response body.'; }
            }
            // If it's a successful response but not JSON (e.g. 204 No Content), responseData remains empty.
        }


        if (!response.ok) {
            const errorMessage = responseData?.error || responseData?.message || errorText || `Request failed with status ${response.status}`;
            const errorDetails = responseData?.details ? ` Details: ${responseData.details}` : '';
            console.error(`API Error (${response.status}): ${errorMessage}${errorDetails} for ${method} ${url}`);
            showNotification(`Error: ${errorMessage}`, 'error', 7000);
            if (response.status === 401 && endpoint !== '/auth/login' && endpoint !== '/auth/status') {
                console.log("API returned 401, forcing logout via checkLoginState.");
                // No direct call to checkLoginState here, let the calling function handle the error.
            }
            // Construct an error object that includes potential structured details from JSON response
            const err = new Error(errorMessage);
            err.status = response.status;
            if (responseData) { // Attach full responseData if available for more context
                for (const key in responseData) {
                    if (Object.hasOwnProperty.call(responseData, key)) {
                         if(key !== "error" && key !== "message") err[key] = responseData[key];
                    }
                }
            }
            throw err;
        }
        return responseData;
    } catch (error) {
        console.error('Network or API processing error:', error, ` Details: ${method} ${url}`);
        // Avoid double notification if already shown or if it's a custom error with status
        if (!error.message?.startsWith('Error:') && !error.status) {
            showNotification(`Error: ${error.message || 'Could not connect to server.'}`, 'error', 7000);
        }
        throw error; // Re-throw the original error or the constructed one
    }
}


// --- Authentication Logic ---
async function checkLoginState() {
    console.log("checkLoginState: Running...");
    if (!authContainer || !appContainer || !signinPage || !signupPage) {
        console.error("checkLoginState: Critical Auth/App containers not found!");
        document.body.innerHTML = '<p class="text-red-500 p-4">Error: Core UI components missing. Cannot initialize application.</p>';
        return;
    }

    try {
        showLoadingIndicator('Checking login status...');
        const authStatus = await apiRequest('/auth/status');

        if (authStatus && authStatus.isLoggedIn && authStatus.user) {
            currentUser = authStatus.user;
            console.log("checkLoginState: User is logged in:", currentUser.email);
            updateUserUI(currentUser);

            authContainer.classList.add('hidden');
            appContainer.classList.remove('hidden');
            authContainer.setAttribute('aria-hidden', 'true');
            appContainer.setAttribute('aria-hidden', 'false');

            await loadAllData();
            const activeTab = document.querySelector('.tab-button[aria-current="page"]')?.getAttribute('data-tab') || 'dashboard';
            switchTab(activeTab);

        } else {
            // This case handles a valid response saying isLoggedIn: false or missing user object
            throw new Error("User not logged in or status check failed (no user object).");
        }
    } catch (error) {
        // Handles failed API call (e.g., 401, 500, network error) OR explicit non-logged-in status
        console.log("checkLoginState: User is logged out or status check failed.", error.message);
        currentUser = null;
        authContainer.classList.remove('hidden');
        appContainer.classList.add('hidden');
        authContainer.setAttribute('aria-hidden', 'false');
        appContainer.setAttribute('aria-hidden', 'true');
        showSignInPage();
        // Clear potentially stale data
        courses = []; students = []; attendanceRecords = [];
        renderEmptyStates(); // Clear out data from UI
        updateDashboardStats(); // Reset dashboard stats
        closeAllModals();
    } finally {
        hideLoadingIndicator();
        console.log("checkLoginState: Finished.");
    }
}

function updateUserUI(user) {
    if (!user) return;
    const firstName = user.name ? user.name.split(' ')[0] : 'User';
    const initial = user.name ? user.name.charAt(0).toUpperCase() : 'U';

    if (userDisplayName) userDisplayName.textContent = firstName;
    if (userAvatar) userAvatar.textContent = initial;
    if (userEmailDropdown) userEmailDropdown.textContent = user.email;

    if (mobileUserAvatar) mobileUserAvatar.textContent = initial;
    if (mobileUserName) mobileUserName.textContent = user.name;
    if (mobileUserEmail) mobileUserEmail.textContent = user.email;

    if (welcomeName) welcomeName.textContent = firstName;

    // For Profile Page
    if (profilePageAvatar) profilePageAvatar.textContent = initial;
    if (profileName) profileName.textContent = user.name;
    if (profileEmail) profileEmail.textContent = user.email;
    if (profileDepartment) profileDepartment.textContent = user.department || 'N/A';
    if (profileSchoolLevel) profileSchoolLevel.textContent = user.schoolLevel || 'N/A';
}


async function handleSignIn(e) {
    e.preventDefault();
    if (!signinForm || !signinError || !signinErrorText) return;
    clearErrorMessages(signinForm);
    const emailInput = document.getElementById('signin-email');
    const passwordInput = document.getElementById('signin-password');
    const email = emailInput?.value.trim().toLowerCase();
    const password = passwordInput?.value;

    let isValid = true;
    if (!email) { markInputError(emailInput, "Email is required."); isValid = false; }
    if (!password) { markInputError(passwordInput, "Password is required."); isValid = false; }
    if (!isValid) { displayFormError(signinError, signinErrorText, "Please enter both email and password."); return; }

    try {
        showLoadingIndicator('Signing in...');
        const loginResponse = await apiRequest('/auth/login', 'POST', { email, password });
        currentUser = loginResponse.user; // Store user from response
        showNotification(`Welcome back, ${currentUser?.name || 'User'}!`, 'success');
        signinForm.reset();
        await checkLoginState(); // Trigger app load and data fetch

    } catch (error) {
        // apiRequest handles showing notification. error.message contains backend error.
        displayFormError(signinError, signinErrorText, error.message || "Invalid email or password."); // Display in form too
        if(emailInput) markInputError(emailInput);
        if(passwordInput) markInputError(passwordInput);
    } finally {
        hideLoadingIndicator();
    }
}

async function handleSignUp(e) {
    e.preventDefault();
    if (!signupForm || !signupError || !signupErrorText) return;
    clearErrorMessages(signupForm);
    let isValid = true;

    const nameInput = document.getElementById('signup-name');
    const departmentInput = document.getElementById('signup-department');
    const schoolLevelInput = document.getElementById('signup-school-level');
    const emailInput = document.getElementById('signup-email');
    const passwordInput = document.getElementById('signup-password');
    const confirmPasswordInput = document.getElementById('signup-confirm-password');
    const termsCheckbox = document.getElementById('terms-checkbox');


    const name = nameInput?.value.trim();
    const department = departmentInput?.value.trim();
    const schoolLevel = schoolLevelInput?.value.trim();
    const email = emailInput?.value.trim().toLowerCase();
    const password = passwordInput?.value;
    const confirmPassword = confirmPasswordInput?.value;

    // --- Frontend Validation ---
    if (!name) { isValid = false; markInputError(nameInput, "Full Name is required."); }
    if (!department) { isValid = false; markInputError(departmentInput, "Department is required."); }
    if (!schoolLevel) { isValid = false; markInputError(schoolLevelInput, "School Level/Year is required."); }
    if (!email) { isValid = false; markInputError(emailInput, "Email is required.", signupEmailError); }
    if (!password) { isValid = false; markInputError(passwordInput, "Password is required.", signupPasswordError); }
    if (!confirmPassword) { isValid = false; markInputError(confirmPasswordInput, "Please confirm password.", signupConfirmPasswordError); }
    if (!termsCheckbox?.checked) { isValid = false; showNotification("You must agree to the Terms of Service and Privacy Policy.", "warning"); }
    
    if (!isValid) { displayFormError(signupError, signupErrorText, "Please fill in all required fields and agree to terms."); return; }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) { markInputError(emailInput, "Invalid email format.", signupEmailError); isValid = false; }
    if (password.length < 6) { markInputError(passwordInput, "Password must be at least 6 characters.", signupPasswordError); isValid = false; }
    if (password !== confirmPassword) { markInputError(confirmPasswordInput, "Passwords do not match.", signupConfirmPasswordError); markInputError(passwordInput, null, signupPasswordError); isValid = false; }

    if (!isValid) { displayFormError(signupError, signupErrorText, "Please correct the errors above."); return; }

    const signupData = { name, department, schoolLevel, email, password };

    try {
        showLoadingIndicator('Creating account...');
        await apiRequest('/auth/signup', 'POST', signupData); // Backend handles hashing etc.

        showNotification('Account created successfully! Please sign in.', 'success', 7000);
        signupForm.reset();
        showSignInPage(); // Go to sign in page

    } catch (error) {
        // apiRequest shows notification. Display specific error in form.
        displayFormError(signupError, signupErrorText, error.message || "Signup failed. Please try again.");
        if (error.message && error.message.toLowerCase().includes('email')) {
            markInputError(emailInput, error.message, signupEmailError); // Mark email field if error relates to it
        }
    } finally {
        hideLoadingIndicator();
    }
}

async function handleLogout() {
    console.log("handleLogout: Logging out");
    try {
        showLoadingIndicator('Logging out...');
        await apiRequest('/auth/logout', 'POST'); // Tell backend to clear session
    } catch (error) {
        console.error("handleLogout: Error calling logout API, proceeding with frontend logout.", error);
        // apiRequest already showed notification
    } finally {
        // Always clear frontend state regardless of API call success
        currentUser = null;
        showNotification('You have been logged out.', 'info');
        checkLoginState(); // This will clear data and show the login page
        hideLoadingIndicator(); // Ensure indicator is hidden
    }
}

function showSignInPage() {
    if(signinPage) signinPage.classList.remove('hidden');
    if(signupPage) signupPage.classList.add('hidden');
    if(signinForm) { // Also reset the form
        resetForm(signinForm); // Clears inputs
        clearErrorMessages(signinForm); // Clears error messages
    }
    // Optionally set focus to the email field
    document.getElementById('signin-email')?.focus();
}
function showSignUpPage() {
    if(signinPage) signinPage.classList.add('hidden');
    if(signupPage) signupPage.classList.remove('hidden');
    if(signupForm) { // Also reset the form
        resetForm(signupForm); // Clears inputs
        clearErrorMessages(signupForm); // Clears error messages
    }
    // Optionally set focus to the name field
    document.getElementById('signup-name')?.focus();
}

// --- Initial Data Loading ---
async function loadAllData() {
    console.log("loadAllData: Starting data fetch...");
    showLoadingIndicator('Loading application data...');
    try {
        // Fetch in parallel
        const [coursesData, studentsData, attendanceData] = await Promise.all([
            apiRequest('/courses'),
            apiRequest('/students'),
            apiRequest('/attendance') // Fetches all by default
        ]);

        courses = coursesData || [];
        students = studentsData || [];
        // Ensure attendance arrays exist and IDs are integers
        attendanceRecords = (attendanceData || []).map(record => ({
            ...record,
            present_students: Array.isArray(record.present_students) ? record.present_students.map(id => parseInt(id)).filter(Number.isFinite) : [],
            absent_students: Array.isArray(record.absent_students) ? record.absent_students.map(id => parseInt(id)).filter(Number.isFinite) : []
        }));

        console.log(`Data fetched: Courses: ${courses.length}, Students: ${students.length}, Attendance: ${attendanceRecords.length}`);
        
        // Update UI based on the current active tab
        const activeTab = document.querySelector('.tab-button[aria-current="page"]')?.getAttribute('data-tab') || 'dashboard';
        loadTabData(activeTab); // This will render tables for the current tab

        // Always update dashboard widgets & shared dropdowns after data load
        updateDashboardStats();
        populateSharedDropdowns(); // Populates reports/archives/etc.

    } catch (error) {
        console.error("loadAllData: Failed to fetch data from API", error);
        // Notification already shown by apiRequest
        // Reset local data and UI to empty/error state
        courses = []; students = []; attendanceRecords = [];
        renderEmptyStates(); // Render tables/lists as empty
        updateDashboardStats(); // Show zeros
        populateSharedDropdowns(); // Clear dropdowns
        // If a 401 caused this error during data load, force logout UI
        if (error.message === "Authentication required" || error.status === 401) { // Check specific error message if apiRequest throws it for 401
            checkLoginState(); // Re-run to show login page
        }
    } finally {
        hideLoadingIndicator();
        console.log("loadAllData: Finished.");
    }
}

function renderEmptyStates() {
    // Add functions or update existing render functions to handle empty data gracefully
    if (document.getElementById('courses-table-body')) renderCoursesTable();
    if (document.getElementById('students-table-body')) renderStudentsTable();
    if (document.getElementById('attendance-table-body')) renderAttendanceTable();
    if (document.getElementById('archive-table-body')) renderArchiveTable();
    if (document.getElementById('recent-attendance')) renderRecentAttendance();
    if (document.getElementById('upcoming-classes')) renderUpcomingClasses();
    // Reset report view if needed
    if (reportResultsDiv) reportResultsDiv.classList.add('hidden');
    if (reportTableBody) reportTableBody.innerHTML = '';
    if (reportTableHead) reportTableHead.innerHTML = '';
}

// --- Utility Functions ---
function showNotification(message, type = 'success', duration = 5000) {
    if (!notificationArea) { console.warn("Notification area (#notification-area) not found!"); return; }
    const validTypes = ['success', 'error', 'info', 'warning'];
    if (!validTypes.includes(type)) type = 'info';

    const colors = { success: 'bg-green-100 border-green-400 text-green-700 dark:bg-green-900 dark:border-green-700 dark:text-green-200', error: 'bg-red-100 border-red-400 text-red-700 dark:bg-red-900 dark:border-red-700 dark:text-red-200', info: 'bg-blue-100 border-blue-400 text-blue-700 dark:bg-blue-900 dark:border-blue-700 dark:text-blue-200', warning: 'bg-yellow-100 border-yellow-400 text-yellow-700 dark:bg-yellow-900 dark:border-yellow-700 dark:text-yellow-200' };
    const icons = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };

    const notification = document.createElement('div');
    notification.className = `notification ${colors[type]} border-l-4 p-4 rounded relative mb-2 shadow-md flex items-start notification-enter`;
    notification.setAttribute('role', 'alert');
    notification.setAttribute('aria-live', 'polite');
    notification.innerHTML = `
        <div class="flex-shrink-0 mr-3 mt-1"><i class="fas ${icons[type]}"></i></div>
        <div class="flex-1 break-words"><span class="block sm:inline">${message}</span></div>
        <button class="ml-4 p-1 close-notification cursor-pointer text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-current rounded" aria-label="Close notification">
            <i class="fas fa-times"></i>
        </button>`;

    notificationArea.appendChild(notification);

    const close = () => {
        if (notification.parentNode) {
            notification.classList.remove('notification-enter');
            notification.classList.add('notification-exit');
            notification.addEventListener('animationend', () => notification.remove(), { once: true });
        }
    };
    const timer = setTimeout(close, duration);
    notification.querySelector('.close-notification').addEventListener('click', () => {
        clearTimeout(timer);
        close();
    }, { once: true });
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    try {
        // Interpret as UTC to avoid timezone shifts from server YYYY-MM-DD
        const date = new Date(dateString + 'T00:00:00Z');
        if (isNaN(date.getTime())) {
            console.warn("formatDate: Invalid date input:", dateString);
            return dateString; // Return original if invalid
        }
        // Use locale-specific format, explicitly setting UTC timezone for consistency
        return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
    } catch (e) {
        console.error("formatDate error:", e);
        return dateString; // Fallback
    }
}

function getFirstFocusableElement(parentElement) {
    if (!parentElement) return null;
    const focusableElements = parentElement.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    return focusableElements.length > 0 ? focusableElements[0] : null;
}

function trapFocus(event) {
    if (event.key !== 'Tab') return;

    const modal = event.currentTarget; // The element where the listener is attached
    const focusableElements = Array.from(modal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )).filter(el => el.offsetParent !== null); // Ensure elements are visible

    if (focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // Special case: If only one focusable element, prevent tabbing away
    if (focusableElements.length === 1) {
        event.preventDefault();
        return;
    }

    if (event.shiftKey) { // Shift + Tab
        if (document.activeElement === firstElement) {
            lastElement.focus();
            event.preventDefault();
        }
    } else { // Tab
        if (document.activeElement === lastElement) {
            firstElement.focus();
            event.preventDefault();
        }
    }
}


function openModal(modalElement) {
    if (modalElement && modalElement.classList.contains('modal')) {
        previouslyFocusedElement = document.activeElement; // Store focus
        modalElement.classList.remove('hidden'); // Make it visible for animation
        document.body.style.overflow = 'hidden'; // Prevent background scrolling

        // Start enter animation
        modalElement.classList.remove('modal-exit', 'modal-exit-active'); // Clean up exit states
        modalElement.classList.add('modal-enter');

        // Force reflow before adding active class for transition to work
        requestAnimationFrame(() => {
            modalElement.classList.add('modal-enter-active');
            modalElement.classList.remove('modal-enter'); // Remove initial state class
        });
        
        // After animation, focus first element
        const transitionEndHandler = () => {
            const firstFocusable = getFirstFocusableElement(modalElement);
            firstFocusable?.focus();
            modalElement.removeEventListener('transitionend', transitionEndHandler);
        };
        modalElement.addEventListener('transitionend', transitionEndHandler, { once: true });


        // Add focus trapping
        modalElement.addEventListener('keydown', trapFocus);

    } else {
        console.warn("Attempted to open an invalid or non-existent modal:", modalElement);
    }
}

function closeModal(modalElement) {
    if (modalElement && modalElement.classList.contains('modal') && !modalElement.classList.contains('hidden')) {
        modalElement.removeEventListener('keydown', trapFocus); // Remove focus trap listener
        
        // Start exit animation
        modalElement.classList.remove('modal-enter-active'); // Clean up enter states
        modalElement.classList.add('modal-exit');

        requestAnimationFrame(() => {
            modalElement.classList.add('modal-exit-active');
            modalElement.classList.remove('modal-exit'); // Remove initial state class
        });
        
        // After animation, hide and restore
        const transitionEndHandler = () => {
            modalElement.classList.add('hidden'); // Fully hide after animation
            modalElement.classList.remove('modal-exit-active'); // Clean up
            
            // Check if any *other* modal is still active before restoring scroll
            const anyModalActive = document.querySelector('.modal:not(.hidden)');
            if (!anyModalActive) {
                document.body.style.overflow = '';
            }

            // Restore focus to the element that opened the modal
            previouslyFocusedElement?.focus();
            previouslyFocusedElement = null;
            modalElement.removeEventListener('transitionend', transitionEndHandler);
        };
        modalElement.addEventListener('transitionend', transitionEndHandler, { once: true });
    }
}


function closeAllModals() {
    document.querySelectorAll('.modal:not(.hidden)').forEach(closeModal);
}


function resetForm(formElement) {
    if (!formElement) return;
    formElement.reset();
    clearErrorMessages(formElement); // This now clears specific error text spans too
    const editIdInput = formElement.querySelector('input[type="hidden"]');
    if (editIdInput) editIdInput.value = '';

    if (formElement.id === 'import-students-form') resetCsvImportUI();
    if (formElement.id === 'take-attendance-form') {
        if (attendanceStudentsList) attendanceStudentsList.innerHTML = '<tr><td colspan="3" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">Select a course to see students.</td></tr>';
        if (studentCountSpan) studentCountSpan.textContent = '0';
        if (selectAllBtn) selectAllBtn.disabled = true;
        if (deselectAllBtn) deselectAllBtn.disabled = true;
        if (saveAttendanceBtn) saveAttendanceBtn.disabled = true;
        if (attendanceDateInput) attendanceDateInput.value = new Date().toISOString().split('T')[0]; // Default to today
    }
    if (formElement.id === 'add-student-form') { /* No specific reset needed now */ }
    if (formElement.id === 'enroll-form') {
        if(enrollStudentListDiv) enrollStudentListDiv.innerHTML = '<p class="text-center text-gray-500 dark:text-gray-400">Loading students...</p>';
        if(enrollErrorDiv) {
            enrollErrorDiv.textContent = '';
            enrollErrorDiv.classList.add('hidden');
        }
    }
}

function clearErrorMessages(form) {
    if (!form) return;
    // Clear inline field errors
    form.querySelectorAll('.error-message').forEach(el => {
        el.textContent = '';
        el.classList.add('hidden');
    });
    // Remove visual error styling from inputs/selects
    form.querySelectorAll('.input-error, .error').forEach(el => { // Check for both classes
        el.classList.remove('input-error', 'error');
        el.removeAttribute('aria-invalid');
    });
    
    // Explicitly clear general form error messages (like signin-error, signup-error)
    const generalErrorDiv = form.querySelector('#signin-error, #signup-error, #enroll-error');
    if (generalErrorDiv) {
        const errorTextSpan = generalErrorDiv.querySelector('span'); // e.g., #signin-error-text
        if (errorTextSpan) errorTextSpan.textContent = '';
        else generalErrorDiv.textContent = ''; // Fallback if no specific span
        generalErrorDiv.classList.add('hidden');
        generalErrorDiv.removeAttribute('aria-live');
    }
}

function displayFormError(errorDivElement, errorTextElement, message) {
    if (errorDivElement && errorTextElement) {
        errorTextElement.textContent = message;
        errorDivElement.classList.remove('hidden');
        errorDivElement.setAttribute('aria-live', 'assertive'); // Announce error
    } else if (errorDivElement) { // Fallback if only the main div is provided (e.g. enroll-error)
        errorDivElement.textContent = message;
        errorDivElement.classList.remove('hidden');
        errorDivElement.setAttribute('aria-live', 'assertive'); 
    }
    else {
        // Fallback to general notification if specific element is missing
        console.warn("displayFormError: Attempted to display error on non-existent element or missing text span:", message, errorDivElement, errorTextElement);
        showNotification(message, 'error');
    }
}

// Updated markInputError to optionally take a specific error display element
function markInputError(inputElement, message = null, errorDisplayElement = null) {
    if (inputElement) {
        inputElement.classList.add('error'); // General error class for border
        inputElement.setAttribute('aria-invalid', 'true'); // Accessibility
        if (message && errorDisplayElement) {
            errorDisplayElement.textContent = message;
            errorDisplayElement.classList.remove('hidden');
        } else if (message) { // If no specific display el, try to find a sibling or show notification
           const siblingError = inputElement.nextElementSibling;
           if (siblingError && siblingError.classList.contains('error-message')) {
               siblingError.textContent = message;
               siblingError.classList.remove('hidden');
           } else {
               // console.warn("No specific error display for input:", inputElement, "Message:", message);
               // showNotification(message, 'warning'); // Could be too noisy for every field
           }
        }
    }
}


// Simple Loading Indicator overlay
function showLoadingIndicator(message = 'Loading...') {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loading-overlay';
        overlay.className = 'fixed inset-0 bg-gray-900 bg-opacity-75 flex items-center justify-center z-[101]'; // High z-index
        overlay.innerHTML = `
            <div class="text-white text-center p-6 rounded-lg bg-gray-800/50 backdrop-blur-sm">
                <i class="fas fa-spinner fa-spin text-4xl mb-3 text-primary-400"></i>
                <p id="loading-message" class="text-lg">${message}</p>
            </div>`;
        document.body.appendChild(overlay);
    } else {
        overlay.querySelector('#loading-message').textContent = message;
        overlay.classList.remove('hidden');
    }
}

function hideLoadingIndicator() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.classList.add('hidden');
    }
}

// --- Tab Switching ---
function switchTab(tabName) {
    console.log("switchTab: Switching to", tabName);
    if (!currentUser) { console.warn("switchTab: Blocked - User not logged in."); checkLoginState(); return; }
    if (!mainContentAreas) { console.error("switchTab: Content areas not found!"); return; }

    // Hide all content areas
    mainContentAreas.forEach(area => area?.classList.add('hidden'));

    // Show the target content area
    const activeArea = document.getElementById(`${tabName}-content`);
    if (activeArea) {
        activeArea.classList.remove('hidden');
        // Update page title maybe? document.title = `EduTrack - ${tabName.charAt(0).toUpperCase() + tabName.slice(1)}`;
    } else {
        console.error(`switchTab: Content area for tab "${tabName}" not found. Falling back to dashboard.`);
        document.getElementById('dashboard-content')?.classList.remove('hidden');
        tabName = 'dashboard'; // Correct tab name for styling
    }

    // Update sidebar button styles (desktop and mobile)
    document.querySelectorAll('.tab-button').forEach(button => {
        if (!button) return;
        const buttonTab = button.getAttribute('data-tab');
        const isActive = buttonTab === tabName;

        // Remove all potential active/inactive states first (Tailwind specific)
        button.classList.remove('bg-primary-100', 'text-primary-700', 'dark:bg-primary-700', 'dark:text-white', 'font-semibold', 'hover:bg-gray-100', 'dark:hover:bg-dark-600', 'text-gray-600', 'dark:text-gray-300');
        // Also remove old blue active classes if they linger from previous logic
        button.classList.remove('bg-blue-100', 'text-blue-700', 'dark:bg-blue-700'); 
        
        // Apply styles based on active state
        if (isActive) {
           // Using primary theme colors for active state now
           button.classList.add('bg-primary-100', 'text-primary-700', 'dark:bg-primary-700', 'dark:text-white', 'font-semibold');
           button.setAttribute('aria-current', 'page'); // Accessibility
        } else {
           button.classList.add('text-gray-600', 'dark:text-gray-300', 'hover:bg-gray-100', 'dark:hover:bg-dark-600');
           button.removeAttribute('aria-current');
        }
    });

    // Load/render data specific to the new tab
    loadTabData(tabName);

    // Close mobile menu if open after switching tabs
    if (window.innerWidth < 768 && mobileSidebar && !mobileSidebar.classList.contains('-translate-x-full')) { // Check for correct class
        closeMobileMenu();
    }
}

// --- Load Tab-Specific Data/Views ---
function loadTabData(tabName) {
    console.log("loadTabData: Rendering data for", tabName);
    if (!currentUser) { console.warn("loadTabData: Cancelled - User not logged in."); return; }

    // Assumes global data (courses, students, attendanceRecords) is populated
    switch (tabName) {
        case 'dashboard': updateDashboardStats(); renderRecentAttendance(); renderUpcomingClasses(); break;
        case 'courses': renderCoursesTable(); break;
        case 'students': renderStudentsTable(); break;
        case 'attendance': renderAttendanceTable(); break;
        case 'reports': if(reportResultsDiv) reportResultsDiv.classList.add('hidden'); break; // Reset report view, dropdowns populated by populateSharedDropdowns
        case 'archives': renderArchiveTable(); break; // Render initial view, dropdowns populated by populateSharedDropdowns
        case 'profile': renderProfilePage(); break;
        default:
            console.warn("loadTabData: Unknown tab name:", tabName);
            // Fallback to rendering dashboard data
            updateDashboardStats(); renderRecentAttendance(); renderUpcomingClasses();
    }
    console.log("loadTabData: Finished rendering for", tabName);
}

// --- Sidebar Rendering ---
function renderSidebarNav(targetContainerId, items) { // Changed param name to reflect it's a container (nav or ul)
    const container = document.getElementById(targetContainerId);
    if (!container) {
        console.error(`renderSidebarNav: Target container #${targetContainerId} not found.`);
        return;
    }
    container.innerHTML = ''; // Clear existing items

    items.forEach(item => {
        const isActive = item.active || false; // Check for initial active state marker
        // Use primary theme colors for active state
        const activeClasses = isActive ? 'bg-primary-100 text-primary-700 dark:bg-primary-700 dark:text-white font-semibold' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-dark-600';
        const ariaCurrent = isActive ? 'aria-current="page"' : '';
        
        // Determine if it's for desktop (inline buttons inside <nav>) or mobile (list items inside <ul>)
        if (targetContainerId === 'desktop-sidebar-nav') {
            // Desktop nav items are buttons directly inside the <nav>
            container.innerHTML += `
                <button data-tab="${item.tab}" class="tab-button px-3 py-2 rounded-md text-sm font-medium flex items-center transition ${activeClasses}" ${ariaCurrent}>
                    <i class="fas ${item.icon} mr-2"></i>
                    <span>${item.text}</span>
                </button>
            `;
        } else { // mobile-sidebar-nav assumes it's a <ul>
            container.innerHTML += `
                <li>
                    <button data-tab="${item.tab}" class="tab-button w-full flex items-center space-x-3 p-3 rounded-lg transition ${activeClasses}" ${ariaCurrent}>
                        <i class="fas ${item.icon} w-5 text-center"></i>
                        <span>${item.text}</span>
                    </button>
                </li>
            `;
        }
    });
}


// --- Render Profile Page ---
function renderProfilePage() {
    console.log("renderProfilePage: Rendering");
    if (!currentUser) {
        console.warn("renderProfilePage: No current user. Cannot display profile.");
        document.getElementById('profile-content').innerHTML = '<p class="text-center text-red-500 dark:text-red-400 p-4">User data not available.</p>';
        return;
    }
    updateUserUI(currentUser); // This function now handles all profile page elements
}

// --- Mobile Menu ---
function openMobileMenu() {
    if (mobileSidebarOverlay && mobileSidebar && mobileMenuToggle) {
        mobileSidebarOverlay.classList.remove('hidden');
        mobileSidebar.classList.remove('-translate-x-full'); // Correct class to remove
        mobileSidebar.classList.add('translate-x-0'); // Correct class to add
        document.body.style.overflow = 'hidden';
        mobileSidebar.setAttribute('aria-hidden', 'false');
        mobileMenuToggle.setAttribute('aria-expanded', 'true');
        closeMobileMenuBtn?.focus(); // Focus the close button inside
        mobileSidebar.addEventListener('keydown', trapFocus);
    }
}
function closeMobileMenu() {
    if (mobileSidebarOverlay && mobileSidebar && mobileMenuToggle) {
        mobileSidebarOverlay.classList.add('hidden');
        mobileSidebar.classList.add('-translate-x-full'); // Correct class to add
        mobileSidebar.classList.remove('translate-x-0'); // Correct class to remove
        document.body.style.overflow = '';
        mobileSidebar.setAttribute('aria-hidden', 'true');
        mobileMenuToggle.setAttribute('aria-expanded', 'false');
        mobileMenuToggle?.focus(); // Return focus to the toggle button
        mobileSidebar.removeEventListener('keydown', trapFocus);
    }
}

// --- Dark Mode ---
function setDarkMode(isDark) {
    const htmlElement = document.documentElement;
    if (!darkModeToggle || !htmlElement) return;
    const sunIcon = darkModeToggle.querySelector('.fa-sun');
    const moonIcon = darkModeToggle.querySelector('.fa-moon');
    if (!sunIcon || !moonIcon) return;

    if (isDark) {
        htmlElement.classList.add('dark');
        moonIcon.classList.add('hidden'); // Hide moon
        sunIcon.classList.remove('hidden'); // Show sun
        darkModeToggle.setAttribute('title', 'Switch to Light Mode');
        localStorage.setItem(DARK_MODE_KEY, 'true');
    } else {
        htmlElement.classList.remove('dark');
        sunIcon.classList.add('hidden'); // Hide sun
        moonIcon.classList.remove('hidden'); // Show moon
        darkModeToggle.setAttribute('title', 'Switch to Dark Mode');
        localStorage.setItem(DARK_MODE_KEY, 'false');
    }
}

// --- Helper for Attaching Delegated Table Listeners ---
function attachTableButtonListeners(tableBodySelector, buttonSelector, callback) {
    const tableBody = document.querySelector(tableBodySelector);
    if (!tableBody) {
        // console.warn(`attachTableButtonListeners: Table body not found for selector "${tableBodySelector}"`);
        return;
    }
    // Note: For simplicity, not removing previous listeners. Be mindful if re-renders become very frequent.
    tableBody.addEventListener('click', (e) => {
        const button = e.target.closest(`${tableBodySelector} ${buttonSelector}`);
        if (button) {
            const idString = button.getAttribute('data-id') || button.getAttribute('data-course-id'); // Handle both common data attributes
            if (idString) {
                const id = parseInt(idString);
                if (!isNaN(id)) {
                    callback(id, button); // Pass ID and the button element itself
                } else {
                    // console.warn(`attachTableButtonListeners: Invalid non-numeric ID ('${idString}') on button matched by "${buttonSelector}"`);
                }
            } else {
                // console.warn(`attachTableButtonListeners: Missing data-id or data-course-id on button matched by "${buttonSelector}"`);
            }
        }
    });
}


// --- Core Rendering Functions ---

function renderCoursesTable() {
    const tbody = document.getElementById('courses-table-body');
    if (!tbody) { console.error("renderCoursesTable: tbody not found"); return; }
    tbody.innerHTML = ''; // Clear existing rows

    if (!courses || courses.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" data-label="Status" class="text-center py-6 text-gray-500 dark:text-gray-400">No courses found. <button id="add-course-empty-btn-inner" class="ml-2 text-primary-600 dark:text-primary-400 hover:underline">Add Your First Course</button></td></tr>';
        // Add event listener for the dynamically added button
        const emptyBtn = document.getElementById('add-course-empty-btn-inner');
        if (emptyBtn) {
            emptyBtn.addEventListener('click', () => {
                const mainAddBtn = document.getElementById('courses-add-course-btn'); // Or the dashboard one if preferred
                mainAddBtn?.click();
            });
        }
        return;
    }

    courses.sort((a, b) => (a.course_code || '').localeCompare(b.course_code || '')).forEach(course => {
        const row = document.createElement('tr');
        row.className = 'hover:bg-gray-50 dark:hover:bg-dark-600';
        row.innerHTML = `
            <td data-label="Code" class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">${course.course_code || 'N/A'}</td>
            <td data-label="Name" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${course.course_name || 'N/A'}</td>
            <td data-label="Semester" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${course.semester || '-'}</td>
            <td data-label="Students" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300 text-center">${course.student_count ?? 0}</td>
            <td data-label="Schedule" class="px-4 py-3 text-sm text-gray-500 dark:text-gray-300 min-w-[150px]">${course.schedule || 'Not Set'}</td>
            <td data-label="Actions" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 space-x-1">
                 <button class="p-1 text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 view-course focus:outline-none focus:ring-2 focus:ring-blue-500 rounded" data-id="${course.id}" title="View Details"><i class="fas fa-eye"></i><span class="sr-only">View ${course.course_code}</span></button>
                 <button class="p-1 text-yellow-600 hover:text-yellow-900 dark:text-yellow-400 dark:hover:text-yellow-300 edit-course focus:outline-none focus:ring-2 focus:ring-yellow-500 rounded" data-id="${course.id}" title="Edit Course"><i class="fas fa-edit"></i><span class="sr-only">Edit ${course.course_code}</span></button>
                 <button class="p-1 text-green-600 hover:text-green-900 dark:text-green-400 dark:hover:text-green-300 enroll-students focus:outline-none focus:ring-2 focus:ring-green-500 rounded" data-course-id="${course.id}" title="Mass Enroll Students"><i class="fas fa-user-friends"></i><span class="sr-only">Enroll Students in ${course.course_code}</span></button>
                 <button class="p-1 text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 delete-course focus:outline-none focus:ring-2 focus:ring-red-500 rounded" data-id="${course.id}" title="Delete Course"><i class="fas fa-trash"></i><span class="sr-only">Delete ${course.course_code}</span></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}


function renderStudentsTable() {
    const tbody = document.getElementById('students-table-body');
    if (!tbody) { console.error("renderStudentsTable: tbody not found"); return; }
    tbody.innerHTML = '';
    if (!students || students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" data-label="Status" class="text-center py-6 text-gray-500 dark:text-gray-400">No students found. <button id="add-student-empty-btn-inner" class="ml-2 text-primary-600 dark:text-primary-400 hover:underline">Add Student</button> or <button id="import-students-empty-btn-inner" class="ml-2 text-green-600 dark:text-green-400 hover:underline">Import CSV</button>.</td></tr>`;
        const addBtn = document.getElementById('add-student-empty-btn-inner');
        if(addBtn) addBtn.addEventListener('click', () => document.getElementById('students-add-student-btn')?.click());
        const importBtn = document.getElementById('import-students-empty-btn-inner');
        if(importBtn) importBtn.addEventListener('click', () => document.getElementById('students-import-students-btn')?.click());
        return;
    }

    students.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '')).forEach(student => {
        const row = document.createElement('tr');
        row.className = "hover:bg-gray-50 dark:hover:bg-gray-600";
        const enrolledCoursesText = student.enrolled_course_codes && student.enrolled_course_codes.length > 0 ? student.enrolled_course_codes.join(', ') : 'None';
        row.innerHTML = `
            <td data-label="Student ID" class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">${student.student_id || 'N/A'}</td>
            <td data-label="Name" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${student.full_name || 'N/A'}</td>
            <td data-label="Email" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${student.email || 'N/A'}</td>
            <td data-label="Courses Enrolled" class="px-4 py-3 text-sm text-gray-500 dark:text-gray-300 min-w-[150px]">${enrolledCoursesText}</td>
            <td data-label="Actions" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 space-x-1">
                <button class="p-1 text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 view-student focus:outline-none focus:ring-2 focus:ring-blue-500 rounded" data-id="${student.id}" title="View Details"><i class="fas fa-eye"></i><span class="sr-only">View ${student.full_name}</span></button>
                <button class="p-1 text-yellow-600 hover:text-yellow-900 dark:text-yellow-400 dark:hover:text-yellow-300 edit-student focus:outline-none focus:ring-2 focus:ring-yellow-500 rounded" data-id="${student.id}" title="Edit Student"><i class="fas fa-edit"></i><span class="sr-only">Edit ${student.full_name}</span></button>
                <button class="p-1 text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 delete-student focus:outline-none focus:ring-2 focus:ring-red-500 rounded" data-id="${student.id}" title="Delete Student"><i class="fas fa-trash"></i><span class="sr-only">Delete ${student.full_name}</span></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function renderAttendanceTable() {
    const tbody = document.getElementById('attendance-table-body');
    if (!tbody) { console.error("renderAttendanceTable: tbody not found"); return; }
    tbody.innerHTML = '';

    const courseMap = courses.reduce((map, course) => { map[course.id] = course; return map; }, {});
    const recordsToDisplay = [...attendanceRecords]
        .sort((a, b) => new Date(b.attendance_date) - new Date(a.attendance_date)); // Display all, sorted

    if (recordsToDisplay.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">No attendance records found. Use "Take Attendance".</td></tr>`;
        return;
    }

    recordsToDisplay.forEach(record => {
        const course = courseMap[record.course_id];
        const presentCount = record.present_students.length;
        const absentCount = record.absent_students.length;
        const courseDisplay = course ? `${course.course_code} - ${course.course_name}` : 'Unknown Course';
        const dateDisplay = formatDate(record.attendance_date);

        const row = document.createElement('tr');
        row.className = "hover:bg-gray-50 dark:hover:bg-gray-600";
        row.innerHTML = `
            <td data-label="Date" class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">${dateDisplay}</td>
            <td data-label="Course" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${courseDisplay}</td>
            <td data-label="Present" class="px-4 py-3 whitespace-nowrap text-sm text-green-600 dark:text-green-400 text-center">${presentCount}</td>
            <td data-label="Absent" class="px-4 py-3 whitespace-nowrap text-sm text-red-600 dark:text-red-400 text-center">${absentCount}</td>
            <td data-label="Actions" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 space-x-1">
                <button class="p-1 text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 view-attendance focus:outline-none focus:ring-2 focus:ring-blue-500 rounded" data-id="${record.id}" title="View Details"><i class="fas fa-eye"></i><span class="sr-only">View Record for ${courseDisplay} on ${dateDisplay}</span></button>
                <button class="p-1 text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300 delete-attendance focus:outline-none focus:ring-2 focus:ring-red-500 rounded" data-id="${record.id}" title="Delete Record"><i class="fas fa-trash"></i><span class="sr-only">Delete Record for ${courseDisplay} on ${dateDisplay}</span></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function renderArchiveTable(filter = {}) {
    const tbody = document.getElementById('archive-table-body');
    if (!tbody) { console.error("renderArchiveTable: tbody not found"); return; }
    tbody.innerHTML = '';

    const courseMap = courses.reduce((map, course) => { map[course.id] = course; return map; }, {});
    let filteredRecords = [...attendanceRecords];

    // Apply filters
    if (filter.year) filteredRecords = filteredRecords.filter(r => r.attendance_date?.startsWith(filter.year));
    if (filter.semester) filteredRecords = filteredRecords.filter(r => courseMap[r.course_id]?.semester == filter.semester); // Use == for potential string/number mix
    if (filter.course) filteredRecords = filteredRecords.filter(r => r.course_id == filter.course);

    filteredRecords.sort((a,b) => new Date(b.attendance_date) - new Date(a.attendance_date));

    if (filteredRecords.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">No archived records found matching the filter.</td></tr>`;
        return;
    }

    filteredRecords.forEach(record => {
        const course = courseMap[record.course_id];
        const presentCount = record.present_students.length;
        const absentCount = record.absent_students.length;
        const courseDisplay = course ? `${course.course_code} - ${course.course_name}` : 'Unknown Course';
        const semesterDisplay = course ? course.semester : '-';
        const dateDisplay = formatDate(record.attendance_date);

        const row = document.createElement('tr');
        row.className = "hover:bg-gray-50 dark:hover:bg-gray-600";
        row.innerHTML = `
            <td data-label="Date" class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">${dateDisplay}</td>
            <td data-label="Course" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${courseDisplay}</td>
            <td data-label="Semester" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${semesterDisplay}</td>
            <td data-label="Present" class="px-4 py-3 whitespace-nowrap text-sm text-green-600 dark:text-green-400 text-center">${presentCount}</td>
            <td data-label="Absent" class="px-4 py-3 whitespace-nowrap text-sm text-red-600 dark:text-red-400 text-center">${absentCount}</td>
            <td data-label="Actions" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                <button class="p-1 text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 view-archive focus:outline-none focus:ring-2 focus:ring-blue-500 rounded" data-id="${record.id}" title="View Details"><i class="fas fa-eye"></i><span class="sr-only">View Archive Record for ${courseDisplay} on ${dateDisplay}</span></button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// --- Dropdown Population ---
function populateCourseDropdown(selectElement, includeAllOption = true, defaultText = "All Courses", required = false) {
    if (!selectElement) return;
    const previousSelectedValue = selectElement.value; // Store what was selected before clearing
    selectElement.innerHTML = ''; // Clear existing options

    let hasPrompt = false;
    if (includeAllOption) {
        const option = document.createElement('option');
        option.value = "";
        option.textContent = defaultText;
        selectElement.appendChild(option);
        hasPrompt = true;
    } else if (required) {
        const option = document.createElement('option');
        option.value = "";
        option.textContent = "Select a course...";
        option.disabled = true;
        option.selected = true; // Explicitly select the prompt
        selectElement.appendChild(option);
        hasPrompt = true;
    }

    courses.sort((a, b) => (a.course_code || '').localeCompare(b.course_code || '')).forEach(course => {
        const option = document.createElement('option');
        option.value = course.id;
        option.textContent = `${course.course_code} - ${course.course_name}`;
        selectElement.appendChild(option);
    });

    // Attempt to restore previous selection ONLY if it's a valid course ID among the options
    // Otherwise, default to the prompt (value="") if one was added, or the first actual course.
    if (selectElement.querySelector(`option[value="${previousSelectedValue}"]`)) {
        selectElement.value = previousSelectedValue;
    } else if (!hasPrompt && courses.length > 0) {
        // If no prompt was added (e.g., not required, not includeAll) and there are courses, select the first one.
        // This case is less likely for the "Take Attendance" modal which is 'required'.
        selectElement.value = courses[0].id;
    } else {
        // If previous value is not valid or no courses, and a prompt was added,
        // it will default to the prompt (value=""). If no prompt and no courses, it's empty.
        // The 'selected=true' on the prompt already handles this if 'required' is true.
        selectElement.value = ""; // Explicitly set to prompt if can't restore or no courses
    }
}

function populateStudentDropdown(selectElement, required = false, defaultText = "Select Student") {
    if (!selectElement) return;
    const currentValue = selectElement.value;
    selectElement.innerHTML = ''; // Clear

    const promptOption = document.createElement('option');
    promptOption.value = "";
    promptOption.textContent = defaultText;
    if (required) {
        promptOption.disabled = true; // Cannot select the prompt if field is required
        promptOption.selected = true; // Ensure it's selected initially if required
    }
    selectElement.appendChild(promptOption);


    students.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || '')).forEach(student => {
        const option = document.createElement('option');
        option.value = student.id; // Use DB ID
        option.textContent = `${student.full_name} (${student.student_id || 'No ID'})`;
        selectElement.appendChild(option);
    });

    // Restore selection or default to prompt
    selectElement.value = currentValue || "";
}

function populateSemesterDropdown(selectElement, includeAllOption = true, defaultText = "All Semesters", required = false) {
   if (!selectElement) return;
   const currentValue = selectElement.value; // Preserve current selection if possible
   selectElement.innerHTML = ''; // Clear existing options

   // Define the fixed semester options
   const fixedSemesters = ["First Semester", "Second Semester"];
   
   if (includeAllOption) {
       const option = document.createElement('option');
       option.value = ""; // Value for "All" or default prompt
       option.textContent = defaultText;
       selectElement.appendChild(option);
   } else if (required) {
        // If required and no "All", add a "Select..." prompt as the first, disabled option
        const option = document.createElement('option');
        option.value = ""; // Empty value for the prompt
        option.textContent = "Select Semester...";
        option.disabled = true;
        option.selected = true; // Show it initially
        selectElement.appendChild(option);
   }

   // Add the fixed semester options
   fixedSemesters.forEach(sem => {
        const option = document.createElement('option');
        option.value = sem; // The value will be "First Semester" or "Second Semester"
        option.textContent = sem; // The display text will also be "First Semester" or "Second Semester"
        selectElement.appendChild(option);
   });
    
   // Restore the previously selected value if it's valid, otherwise it defaults
   // to the prompt (if required) or the "All Semesters" option.
   selectElement.value = currentValue || "";
}


function populateYearDropdown(selectElement) {
   if (!selectElement) return;
   const currentYearValue = selectElement.value;
   selectElement.innerHTML = '<option value="">All Years</option>'; // Default

   const years = [...new Set(attendanceRecords.map(record => record.attendance_date?.substring(0, 4)))]
                 .filter(year => year && /^\d{4}$/.test(year)) // Ensure it's a 4-digit year
                 .sort((a, b) => b.localeCompare(a)); // Sort numerically descending (as strings is fine for YYYY)

   years.forEach(year => {
       const option = document.createElement('option');
       option.value = year;
       option.textContent = year;
       selectElement.appendChild(option);
   });
   selectElement.value = currentYearValue || ""; // Restore or default
}

// Helper to populate dropdowns used in multiple places (Reports, Archives)
function populateSharedDropdowns() {
    // Report Dropdowns
    populateSemesterDropdown(document.getElementById('report-semester'), true, "All Semesters");
    populateCourseDropdown(document.getElementById('report-course'), false, '', true); // Course is Required for Course Report
    populateStudentDropdown(document.getElementById('report-student'), false, "Select Student", true); // Student is Required for Student Report
    populateCourseDropdown(document.getElementById('report-student-course'), true, "All Courses");

    // Archive Dropdowns
    populateYearDropdown(document.getElementById('archive-year'));
    populateSemesterDropdown(document.getElementById('archive-semester'), true, "All Semesters");
    populateCourseDropdown(document.getElementById('archive-course'), true, "All Courses");

    // Populate Take Attendance Course Dropdown (Required)
    populateCourseDropdown(document.getElementById('attendance-course'), false, '', true);
}


// --- Renders Student List for Attendance Modal ---
async function renderAttendanceStudentsList(courseId) {
   if (!attendanceStudentsList || !selectAllBtn || !deselectAllBtn || !saveAttendanceBtn || !studentCountSpan) {
       console.error("renderAttendanceStudentsList: Required elements missing"); return;
   }
   attendanceStudentsList.innerHTML = '<tr><td colspan="3" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">Loading enrolled students...</td></tr>'; // Loading state
   selectAllBtn.disabled = true;
   deselectAllBtn.disabled = true;
   saveAttendanceBtn.disabled = true;
   studentCountSpan.textContent = '0';

   try {
       const enrolledStudents = await apiRequest(`/courses/${courseId}/students`);

       studentCountSpan.textContent = enrolledStudents.length;

       if (enrolledStudents.length === 0) {
           attendanceStudentsList.innerHTML = `<tr><td colspan="3" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">No students enrolled in this course. Use the 'Enroll' button on the Courses page.</td></tr>`;
           return; // Buttons remain disabled
       }

       selectAllBtn.disabled = false;
       deselectAllBtn.disabled = false;
       saveAttendanceBtn.disabled = false;
       attendanceStudentsList.innerHTML = ''; // Clear loading/empty message

       enrolledStudents.sort((a,b) => (a.full_name || '').localeCompare(b.full_name || ''));

       enrolledStudents.forEach(student => {
           const row = document.createElement('tr');
           row.className = 'hover:bg-gray-50 dark:hover:bg-dark-600';
           // Checkbox checked by default
           row.innerHTML = `
               <td data-label="Present" class="px-4 py-2 text-center"><input type="checkbox" class="custom-checkbox student-checkbox" data-id="${student.id}" checked aria-label="Mark ${student.full_name} as present"></td>
               <td data-label="ID" class="px-4 py-2 text-sm text-gray-500 dark:text-gray-300">${student.student_id || 'N/A'}</td>
               <td data-label="Name" class="px-4 py-2 text-sm font-medium text-gray-900 dark:text-gray-100">${student.full_name || 'N/A'}</td>
           `;
           attendanceStudentsList.appendChild(row);
       });

   } catch (error) {
        console.error(`Error fetching enrolled students for course ${courseId}:`, error);
        attendanceStudentsList.innerHTML = `<tr><td colspan="3" data-label="Status" class="text-center py-4 text-red-500 dark:text-red-400">Error loading students for this course.</td></tr>`;
        // Buttons remain disabled
   }
}

// --- Dashboard Rendering ---
function updateDashboardStats() {
   if (totalCoursesEl) totalCoursesEl.textContent = courses.length;
   if (totalStudentsEl) totalStudentsEl.textContent = students.length;
   if (totalAttendanceRecordsEl) totalAttendanceRecordsEl.textContent = attendanceRecords.length; // Show total records

   const today = new Date().toISOString().split('T')[0];
   const todayAttendanceCount = attendanceRecords.filter(record => record.attendance_date === today).length;
   if (todayAttendanceCountEl) todayAttendanceCountEl.textContent = todayAttendanceCount;

   if (currentDateEl) {
       currentDateEl.textContent = new Date().toLocaleDateString(undefined, {
           weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
       });
   }
}
function renderRecentAttendance() {
   const container = document.getElementById('recent-attendance');
   if (!container) return;
   container.innerHTML = ''; // Clear

   const courseMap = courses.reduce((map, course) => { map[course.id] = course; return map; }, {});
   const recentRecords = [...attendanceRecords]
       .sort((a,b) => new Date(b.attendance_date) - new Date(a.attendance_date))
       .slice(0, 5); // Get top 5

   if (recentRecords.length === 0) {
       container.innerHTML = `<tr><td colspan="3" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">No recent attendance data.</td></tr>`;
       return;
   }

   recentRecords.forEach(record => {
       const course = courseMap[record.course_id];
       const presentCount = record.present_students.length;
       const row = document.createElement('tr');
       row.className = "hover:bg-gray-50 dark:hover:bg-gray-600";
       row.innerHTML = `
           <td data-label="Course" class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100">${course ? course.course_name : 'Unknown Course'} (${course ? course.course_code : 'N/A'})</td>
           <td data-label="Date" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${formatDate(record.attendance_date)}</td>
           <td data-label="Present" class="px-4 py-3 whitespace-nowrap text-sm text-green-600 dark:text-green-400 text-center">${presentCount}</td>
       `;
       container.appendChild(row);
   });
}
function renderUpcomingClasses() {
    const container = document.getElementById('upcoming-classes');
    if (!container) return;
    container.innerHTML = ''; // Clear
    const upcomingClassesList = [];
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();

    for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        // const dateString = date.toISOString().split('T')[0]; // YYYY-MM-DD
        const dayName = days[date.getDay()]; // e.g., 'Mon'

        courses.forEach(course => {
            if (course.schedule && course.schedule.toLowerCase().includes(dayName.toLowerCase())) {
                // Try to extract time for sorting, be robust
                const timeMatch = course.schedule.match(/(\d{1,2}:\d{2}\s*(?:AM|PM)?)/i); // Adjusted regex
                const sortTime = timeMatch ? timeMatch[1] : '99:99'; // Fallback for sorting

                upcomingClassesList.push({
                    date: date.toISOString().split('T')[0], // Keep YYYY-MM-DD for sorting
                    sortTime: sortTime,
                    name: course.course_name,
                    code: course.course_code,
                    schedule: course.schedule,
                    displayDate: date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })
                });
            }
        });
    }

    upcomingClassesList.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        if (a.sortTime !== b.sortTime) return a.sortTime.localeCompare(b.sortTime); // This might need a more robust time comparison if AM/PM is present
        return (a.name || '').localeCompare(b.name || '');
    });

    if (upcomingClassesList.length === 0) {
        container.innerHTML = '<div class="empty-state"><div class="empty-state-icon"><i class="fas fa-calendar-times text-3xl text-gray-400"></i></div><p class="text-gray-500 dark:text-gray-400">No upcoming classes found in the next 7 days based on schedule.</p></div>';
    } else {
        upcomingClassesList.slice(0, 5).forEach(item => { // Display top 5
            const div = document.createElement('div');
            div.className = 'p-3 border border-gray-200 dark:border-dark-600 rounded-lg flex flex-col sm:flex-row justify-between sm:items-start gap-1 sm:gap-2 card-hover'; // Changed to flex-col on mobile
            div.innerHTML = `
                <div class="flex-grow">
                    <h4 class="font-medium text-gray-900 dark:text-gray-100">${item.name} <span class="text-xs text-gray-500 dark:text-gray-400">(${item.code})</span></h4>
                    <p class="text-sm text-gray-500 dark:text-gray-400">${item.schedule || 'No schedule set'}</p>
                </div>
                <span class="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap flex-shrink-0 self-start sm:self-auto pt-1 sm:pt-0">${item.displayDate}</span> <!-- Align date nicely on mobile -->
            `;
            container.appendChild(div);
        });
    }
}

// --- View Modal ---
function openViewModal(title, contentHtml) {
    if (!viewModal || !viewModalTitle || !viewModalContent) {
        console.error("openViewModal: View modal elements not found");
        showNotification("Cannot display details.", "error");
        return;
    }
    viewModalTitle.textContent = title;
    viewModalContent.innerHTML = contentHtml;
    openModal(viewModal); // Use the helper to show modal and manage focus
}

function viewCourseDetails(courseId) {
   const course = courses.find(c => c.id === courseId);
   if (!course) { showNotification("Could not find course details.", "error"); return; }

    let studentsListHtml = '<li class="py-2 text-sm text-gray-500 dark:text-gray-400">Loading enrolled students...</li>';
    let enrolledStudentCount = course.student_count ?? 0; // Use count from course data if available

   // The actual content that will be set once the API call completes
   const dynamicContentHtml = `
       <div class="space-y-4">
           <div>
               <h4 class="font-medium text-gray-700 dark:text-gray-200">Course Details</h4>
               <div class="mt-2 space-y-1 text-sm dark:text-gray-300 break-words">
                   <p><span class="font-semibold">Code:</span> ${course.course_code}</p>
                   <p><span class="font-semibold">Name:</span> ${course.course_name}</p>
                   <p><span class="font-semibold">Semester:</span> ${course.semester || '-'}</p>
                   <p><span class="font-semibold">Schedule:</span> ${course.schedule || 'Not set'}</p>
                   <p><span class="font-semibold">Enrolled Students:</span> <span id="view-course-student-count">${enrolledStudentCount}</span></p>
               </div>
           </div>
           <div>
               <h4 class="font-medium text-gray-700 dark:text-gray-200">Enrolled Students List</h4>
               <ul id="view-course-students-list" class="mt-2 divide-y divide-gray-100 dark:divide-gray-600 max-h-60 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded p-2">${studentsListHtml}</ul>
           </div>
       </div>`;
   
   openViewModal(`${course.course_code} - ${course.course_name}`, dynamicContentHtml);


   apiRequest(`/courses/${courseId}/students`)
       .then(enrolledStudents => {
           enrolledStudentCount = enrolledStudents.length; // Update count based on actual fetch
            const countElement = document.getElementById('view-course-student-count'); // Re-fetch element as modal is now open
            const listElement = document.getElementById('view-course-students-list');
            if (countElement) countElement.textContent = enrolledStudentCount;

            if (enrolledStudents.length > 0) {
                studentsListHtml = enrolledStudents
                    .sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''))
                    .map(student => `<li class="py-1 text-sm dark:text-gray-300">${student.full_name} (${student.student_id || 'No ID'})</li>`)
                    .join('');
            } else {
                studentsListHtml = '<li class="py-2 text-sm text-gray-500 dark:text-gray-400">No students are currently enrolled.</li>';
            }
            if (listElement) listElement.innerHTML = studentsListHtml; // Update list in DOM
        })
       .catch(error => {
            console.error(`Failed to fetch enrolled students for course ${courseId}:`, error);
            studentsListHtml = '<li class="py-2 text-sm text-red-500 dark:text-red-400">Could not load enrolled students.</li>';
             const listElement = document.getElementById('view-course-students-list');
            if (listElement) listElement.innerHTML = studentsListHtml; // Update list in DOM with error
        });
}

function viewStudentDetails(studentId) {
    const student = students.find(s => s.id === studentId);
    if (!student) { showNotification("Could not find student details.", "error"); return; }
    const enrolledCoursesText = student.enrolled_course_codes && student.enrolled_course_codes.length > 0 ? student.enrolled_course_codes.join(', ') : 'None';

    const contentHtml = `
       <div class="space-y-4">
           <div>
               <h4 class="font-medium text-gray-700 dark:text-gray-200">Student Details</h4>
               <div class="mt-2 space-y-1 text-sm dark:text-gray-300 break-words">
                   <p><span class="font-semibold">ID:</span> ${student.student_id || 'N/A'}</p>
                   <p><span class="font-semibold">Name:</span> ${student.full_name || 'N/A'}</p>
                   <p><span class="font-semibold">Email:</span> ${student.email || 'N/A'}</p>
                   <p><span class="font-semibold">Phone:</span> ${student.phone_number || 'Not provided'}</p>
               </div>
           </div>
           <div>
              <h4 class="font-medium text-gray-700 dark:text-gray-200">Enrolled Courses</h4>
              <p class="text-sm dark:text-gray-300 mt-1">${enrolledCoursesText}</p>
              <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">Run reports to see specific attendance statistics for this student.</p>
           </div>
       </div>`;
    openViewModal(`${student.full_name} (${student.student_id || 'N/A'})`, contentHtml);
}

function viewAttendanceDetails(recordId) {
   const record = attendanceRecords.find(r => r.id === recordId);
   if (!record) { showNotification("Could not find attendance record.", "error"); return; }

   const course = courses.find(c => c.id === record.course_id);
   const studentMap = students.reduce((map, s) => { map[s.id] = s; return map; }, {});

   let presentListHtml = '', absentListHtml = '';
   let presentCount = 0, absentCount = 0;

   record.present_students.sort((a,b) => (studentMap[a]?.full_name || '').localeCompare(studentMap[b]?.full_name || '')).forEach(studentId => {
       const student = studentMap[studentId];
       presentListHtml += `<li class="py-1 text-sm dark:text-gray-300">${student ? `${student.full_name} (${student.student_id || 'No ID'})` : `Unknown Student (ID: ${studentId})`}</li>`;
       presentCount++;
   });

   record.absent_students.sort((a,b) => (studentMap[a]?.full_name || '').localeCompare(studentMap[b]?.full_name || '')).forEach(studentId => {
       const student = studentMap[studentId];
       absentListHtml += `<li class="py-1 text-sm dark:text-gray-300">${student ? `${student.full_name} (${student.student_id || 'No ID'})` : `Unknown Student (ID: ${studentId})`}</li>`;
       absentCount++;
   });

   if (presentCount === 0) presentListHtml = '<li class="py-2 text-sm text-gray-500 dark:text-gray-400">None</li>';
   if (absentCount === 0) absentListHtml = '<li class="py-2 text-sm text-gray-500 dark:text-gray-400">None</li>';

    const totalStudentsInRecord = presentCount + absentCount;
    const courseDisplay = course ? `${course.course_code} - ${course.course_name}` : 'Unknown Course';
    const dateDisplay = formatDate(record.attendance_date);

   const contentHtml = `
       <div class="space-y-4">
           <div>
               <h4 class="font-medium text-gray-700 dark:text-gray-200">Record Details</h4>
               <div class="mt-2 space-y-1 text-sm dark:text-gray-300 break-words">
                   <p><span class="font-semibold">Course:</span> ${courseDisplay}</p>
                   <p><span class="font-semibold">Date:</span> ${dateDisplay}</p>
                   <p><span class="font-semibold">Total Students Recorded:</span> ${totalStudentsInRecord}</p>
               </div>
           </div>
           <div class="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
               <div>
                   <h4 class="font-medium text-gray-700 dark:text-gray-200">Present (${presentCount})</h4>
                   <ul class="mt-2 divide-y divide-gray-100 dark:divide-gray-600 max-h-40 sm:max-h-60 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded p-2">
                       ${presentListHtml}
                   </ul>
               </div>
               <div>
                   <h4 class="font-medium text-gray-700 dark:text-gray-200">Absent (${absentCount})</h4>
                   <ul class="mt-2 divide-y divide-gray-100 dark:divide-gray-600 max-h-40 sm:max-h-60 overflow-y-auto border border-gray-200 dark:border-gray-600 rounded p-2">
                       ${absentListHtml}
                   </ul>
               </div>
           </div>
       </div>`;
   openViewModal(`Attendance Details - ${dateDisplay}`, contentHtml);
}


// --- Mass Enrollment ---
async function openEnrollModal(courseId) {
    // More detailed check
    if (!enrollModal) { console.error("EnrollModal Error: enrollModal is null"); showNotification("Cannot open enrollment window (err:EM1).", "error"); return; }
    if (!enrollForm) { console.error("EnrollModal Error: enrollForm is null"); showNotification("Cannot open enrollment window (err:EM2).", "error"); return; }
    if (!enrollCourseIdInput) { console.error("EnrollModal Error: enrollCourseIdInput is null"); showNotification("Cannot open enrollment window (err:EM3).", "error"); return; }
    if (!enrollStudentListDiv) { console.error("EnrollModal Error: enrollStudentListDiv is null"); showNotification("Cannot open enrollment window (err:EM4).", "error"); return; }
    if (!enrollErrorDiv) { console.error("EnrollModal Error: enrollErrorDiv is null"); showNotification("Cannot open enrollment window (err:EM5).", "error"); return; }
    if (!enrollModalCourseNameSpan) { console.error("EnrollModal Error: enrollModalCourseNameSpan is null"); showNotification("Cannot open enrollment window (err:EM6).", "error"); return; } 
    

    resetForm(enrollForm); 
    enrollStudentListDiv.innerHTML = '<p class="text-center text-gray-500 dark:text-gray-400">Loading students...</p>';
    enrollCourseIdInput.value = courseId;
    enrollModalCourseNameSpan.textContent = 'Course'; 

    // Disable select/deselect buttons initially
    enrollSelectAllBtn.disabled = true;
    enrollDeselectAllBtn.disabled = true;

    openModal(enrollModal); 
    showLoadingIndicator('Loading enrollment data...');

    try {
        const course = courses.find(c => c.id == courseId);
        if (course) {
            enrollModalCourseNameSpan.textContent = `${course.course_code} - ${course.course_name}`;
        } else {
            const courseData = await apiRequest(`/courses/${courseId}`);
            enrollModalCourseNameSpan.textContent = `${courseData.course_code} - ${courseData.course_name}`;
        }

        const allStudentsList = students.length > 0 ? students : await apiRequest('/students');
        const enrolledStudentsForCourse = await apiRequest(`/courses/${courseId}/students`);
        const enrolledStudentIds = new Set(enrolledStudentsForCourse.map(s => s.id));

        if (!allStudentsList || allStudentsList.length === 0) {
            enrollStudentListDiv.innerHTML = '<p class="text-center text-gray-500 dark:text-gray-400">No students found in the system.</p>';
            // Keep select/deselect buttons disabled
        } else {
            allStudentsList.sort((a,b) => (a.full_name || '').localeCompare(b.full_name || ''));
            let hasSelectableStudents = false;
            enrollStudentListDiv.innerHTML = allStudentsList.map(s => {
                const isEnrolled = enrolledStudentIds.has(s.id);
                if (!isEnrolled) hasSelectableStudents = true; // Check if there's at least one student that can be selected
                return `
                <label class="block mb-1 p-2 rounded hover:bg-gray-100 dark:hover:bg-dark-600 ${isEnrolled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}">
                    <input type="checkbox"
                           name="studentIds"
                           value="${s.id}"
                           class="custom-checkbox mr-2 align-middle student-enroll-checkbox" 
                           ${isEnrolled ? 'checked disabled title="Already enrolled"' : ''}>
                    <span class="align-middle dark:text-gray-200">${s.full_name} (${s.student_id || 'No ID'})</span>
                    ${isEnrolled ? '<span class="text-xs text-gray-500 dark:text-gray-400 italic ml-2">(Enrolled)</span>' : ''}
                </label>`;
            }).join('');

            // Enable buttons only if there are students that can actually be selected
            enrollSelectAllBtn.disabled = !hasSelectableStudents;
            enrollDeselectAllBtn.disabled = !hasSelectableStudents;
        }

    } catch (err) {
        console.error("Error opening/populating enroll modal:", err);
        enrollStudentListDiv.innerHTML = '<p class="text-center text-red-500 dark:text-red-400">Error loading student data.</p>';
        displayFormError(enrollErrorDiv, enrollErrorDiv, `Error: ${err.message}`);
    } finally {
        hideLoadingIndicator();
    }
}

async function handleEnrollFormSubmit(e) {
   e.preventDefault();
   if (!enrollForm || !enrollErrorDiv || !enrollCourseIdInput) return;

   const courseId = enrollCourseIdInput.value;
   const submitButton = enrollForm.querySelector('button[type="submit"]');
   if (!courseId || !submitButton) return;

   const selectedIds = Array.from(enrollForm.querySelectorAll('input[name="studentIds"]:checked:not(:disabled)'))
                            .map(cb => parseInt(cb.value)); // Ensure they are numbers

   if (selectedIds.length === 0) {
       displayFormError(enrollErrorDiv, enrollErrorDiv, 'Please select at least one student (not already enrolled) to enroll.');
       return;
   }

   clearErrorMessages(enrollForm); // Clear previous errors
   submitButton.disabled = true;
   submitButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Enrolling...';
   showLoadingIndicator('Processing enrollment...');

   try {
       const result = await apiRequest(`/courses/${courseId}/students`, 'POST', { student_ids: selectedIds });

        showNotification(`Enrollment process complete. Added: ${result.added ?? 0}. Skipped/Existing: ${result.skipped ?? 0}.`, 'success', 7000);
        if (result.errors && result.errors.length > 0) {
            showNotification(`Some errors occurred during enrollment: ${result.errors.join('; ')}`, 'warning', 10000);
        }

        closeModal(enrollModal);
        await loadAllData(); // Refresh all data, especially course student counts and student enrollments

   } catch (error) {
       console.error("Enrollment Error:", error);
        displayFormError(enrollErrorDiv, enrollErrorDiv, `Error: ${error.message}`);
   } finally {
       submitButton.disabled = false;
       submitButton.innerHTML = 'Enroll Selected';
       hideLoadingIndicator();
   }
}


// --- CRUD Operations ---

// Courses
async function handleCourseFormSubmit(e) {
   e.preventDefault();
   if (!addCourseForm || !courseEditIdInput || !addCourseModal) return;
   clearErrorMessages(addCourseForm); // Clear previous validation errors

   const courseIdVal = courseEditIdInput.value;
   const courseId = courseIdVal ? parseInt(courseIdVal) : null;

   const codeInput = document.getElementById('course-code');
   const nameInput = document.getElementById('course-name');
   const semesterInput = document.getElementById('course-semester');
   const scheduleInput = document.getElementById('course-schedule');

   let isValid = true;
  const courseData = {
   course_code: codeInput?.value.trim().toUpperCase() || '', // Ensure uppercase
   course_name: nameInput?.value.trim() || '',
   semester: semesterInput?.value || '',
   schedule: scheduleInput?.value.trim() || null // Send null if empty
   };

   if (!courseData.course_code) { markInputError(codeInput, "Course code is required."); isValid = false; }
   if (!courseData.course_name) { markInputError(nameInput, "Course name is required."); isValid = false; }
   if (!courseData.semester) { markInputError(semesterInput, "Semester is required."); isValid = false; } // Semester is now required
   if (!isValid) { showNotification("Please fill in required fields (Code, Name, Semester).", "warning"); return; }

   try {
       showLoadingIndicator(courseId ? 'Updating course...' : 'Adding course...');
       let savedCourse;
       if (courseId) {
           savedCourse = await apiRequest(`/courses/${courseId}`, 'PUT', courseData);
           showNotification('Course updated successfully.', 'success');
       } else {
           savedCourse = await apiRequest('/courses', 'POST', courseData);
           showNotification('Course added successfully.', 'success');
       }
       closeModal(addCourseModal);
       resetForm(addCourseForm);
       // Update local cache and re-render is handled by loadAllData now for consistency
       await loadAllData(); // Full refresh for consistency
   } catch (error) {
       // API request already shows notification
       // If specific field errors (e.g., unique constraint), backend might return those.
       // Consider parsing error.message or a structured error response to mark specific fields.
   } finally {
       hideLoadingIndicator();
   }
}
function editCourse(courseId) {
   const course = courses.find(c => c.id === courseId);
    if (!course || !addCourseModal || !courseEditIdInput || !courseModalTitle || !addCourseForm) {
        showNotification("Error preparing course for editing.", "error"); return;
    }
    resetForm(addCourseForm); // Reset form fields and errors

    courseEditIdInput.value = course.id;
    document.getElementById('course-code').value = course.course_code || '';
    document.getElementById('course-name').value = course.course_name || '';
    const semesterSelect = document.getElementById('course-semester');
    if (semesterSelect) {
       populateSemesterDropdown(semesterSelect, false, '', true); // Populate standard semesters, required, no "All"
       semesterSelect.value = course.semester || ''; // Set value after population
    }
    document.getElementById('course-schedule').value = course.schedule || '';

    courseModalTitle.textContent = 'Edit Course';
    openModal(addCourseModal);
}
async function deleteCourse(courseId) {
   const course = courses.find(c => c.id === courseId);
   if (!course) { showNotification("Course not found.", "error"); return; }

    let studentCount = course.student_count ?? 0; // Use count from data if available
    // Optionally, re-fetch student count for utmost accuracy, but might be slow
    // try { const enrolled = await apiRequest(`/courses/${courseId}/students`); studentCount = enrolled.length; } catch(e){}

    let confirmMessage = `Delete Course: "${course.course_code} - ${course.course_name}"? This action cannot be undone.`;
    if (studentCount > 0) {
        confirmMessage += `\n\nWARNING: This course has ${studentCount} student(s) enrolled. Deleting the course might fail if enrollments or attendance records exist (depending on backend setup).`;
    }

    if (!confirm(confirmMessage)) {
        return;
    }

   try {
       showLoadingIndicator('Deleting course...');
       await apiRequest(`/courses/${courseId}`, 'DELETE');
       showNotification(`Course "${course.course_code}" deleted.`, 'success');
        // Update local cache and re-render is handled by loadAllData
        await loadAllData(); // Full refresh
   } catch (error) {
       // API request shows notification. Error message might indicate FK constraint.
       // e.g., showNotification(`Error deleting course: ${error.message}. Ensure no students are enrolled and no attendance records exist.`, 'error', 8000);
   } finally {
       hideLoadingIndicator();
   }
}

// Students
async function handleStudentFormSubmit(e) {
    e.preventDefault();
    if (!addStudentForm || !studentEditIdInput || !addStudentModal) return;
    clearErrorMessages(addStudentForm);

    const studentDbIdVal = studentEditIdInput.value;
    const studentDbId = studentDbIdVal ? parseInt(studentDbIdVal) : null;

    const studentNumIdInput = document.getElementById('student-id');
    const nameInput = document.getElementById('student-name');
    const emailInput = document.getElementById('student-email');
    const phoneInput = document.getElementById('student-phone');

    let isValid = true;
    const studentData = {
        student_id: studentNumIdInput?.value.trim().toUpperCase() || '', // Ensure uppercase
        full_name: nameInput?.value.trim() || '',
        email: emailInput?.value.trim().toLowerCase() || '',
        phone_number: phoneInput?.value.trim() || null
    };

    if (!studentData.student_id) { markInputError(studentNumIdInput, "Student ID is required."); isValid = false; }
    if (!studentData.full_name) { markInputError(nameInput, "Full name is required."); isValid = false; }
    // Email is optional for manual add/edit, but if provided, should be valid.
    // if (!studentData.email) { markInputError(emailInput, "Email is required."); isValid = false; }

    if (!isValid) { showNotification("Please fill in required fields (Student ID, Name).", "warning"); return; }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (studentData.email && !emailRegex.test(studentData.email)) { showNotification("Invalid email format.", "warning"); markInputError(emailInput, "Invalid email format."); return; }

    try {
        showLoadingIndicator(studentDbId ? 'Updating student...' : 'Adding student...');
        let savedStudent;
        if (studentDbId) {
            savedStudent = await apiRequest(`/students/${studentDbId}`, 'PUT', studentData);
            showNotification('Student updated successfully.', 'success');
        } else {
            savedStudent = await apiRequest('/students', 'POST', studentData);
            showNotification('Student added successfully.', 'success');
        }
        closeModal(addStudentModal);
        resetForm(addStudentForm);
        await loadAllData(); // Full refresh
    } catch (error) {
        // API request already shows notification
    } finally {
        hideLoadingIndicator();
    }
}
function editStudent(studentDbId) {
    const student = students.find(s => s.id === studentDbId);
     if (!student || !addStudentModal || !studentEditIdInput || !studentModalTitle || !addStudentForm) {
         showNotification("Error preparing student for editing.", "error"); return;
     }
     resetForm(addStudentForm);

     studentEditIdInput.value = student.id;
     document.getElementById('student-id').value = student.student_id || '';
     document.getElementById('student-name').value = student.full_name || '';
     document.getElementById('student-email').value = student.email || '';
     document.getElementById('student-phone').value = student.phone_number || '';

     studentModalTitle.textContent = 'Edit Student';
     openModal(addStudentModal);
}
async function deleteStudent(studentDbId) {
   const student = students.find(s => s.id === studentDbId);
   if (!student) { showNotification("Student not found.", "error"); return; }

    // Check for enrollments or attendance records locally (can be a bit intensive if many records)
    const isEnrolled = courses.some(course => student.enrolled_course_ids?.includes(course.id)); // Check from student's own data
    const hasAttendance = attendanceRecords.some(rec => rec.present_students.includes(student.id) || rec.absent_students.includes(student.id));

    let confirmMessage = `Delete Student: "${student.full_name} (${student.student_id})"? This action cannot be undone.`;
    if (isEnrolled) {
        confirmMessage += `\n\nWARNING: This student is enrolled in course(s).`;
    }
    if (hasAttendance) {
        confirmMessage += `\n\nWARNING: This student has attendance records.`;
    }
    if(isEnrolled || hasAttendance){
        confirmMessage += ` Deleting might fail if related records exist (depending on backend setup).`;
    }


   if (!confirm(confirmMessage)) {
       return;
   }

   try {
       showLoadingIndicator('Deleting student...');
       await apiRequest(`/students/${studentDbId}`, 'DELETE');
       showNotification(`Student "${student.full_name}" deleted.`, 'success');
        await loadAllData(); // Full refresh
   } catch (error) {
       // API request shows notification
   } finally {
       hideLoadingIndicator();
   }
}

// Attendance
async function handleTakeAttendanceFormSubmit(e) {
   e.preventDefault();
    if (!takeAttendanceForm || !attendanceCourseSelect || !attendanceDateInput || !attendanceStudentsList) return;

   const courseId = parseInt(attendanceCourseSelect.value);
   const date = attendanceDateInput.value;

   if (!courseId || !date) { showNotification("Please select a course and date.", "warning"); return; }

    const allStudentCheckboxes = attendanceStudentsList.querySelectorAll('.student-checkbox');
    if (allStudentCheckboxes.length === 0) { showNotification("No students listed for this course. Ensure students are enrolled.", "warning"); return; }

    const presentStudentIds = Array.from(attendanceStudentsList.querySelectorAll('.student-checkbox:checked')).map(cb => parseInt(cb.getAttribute('data-id')));
    const allEnrolledStudentIds = Array.from(allStudentCheckboxes).map(cb => parseInt(cb.getAttribute('data-id')));
    const absentStudentIds = allEnrolledStudentIds.filter(id => !presentStudentIds.includes(id));

    const attendanceData = { course_id: courseId, attendance_date: date, present_students: presentStudentIds, absent_students: absentStudentIds };

    try {
        showLoadingIndicator('Saving attendance...');
        const savedRecord = await apiRequest('/attendance', 'POST', attendanceData); // POST handles create or update

        const message = savedRecord.message || (savedRecord.id ? 'Attendance saved successfully.' : 'Attendance processed.'); // Use message from backend if available
        showNotification(message, 'success');

        closeModal(takeAttendanceModal);
        resetForm(takeAttendanceForm); // This also resets date input, course select etc.
        await loadAllData(); // Full refresh
    } catch (error) {
        console.error("Failed to save attendance:", error);
        if (error.issues) { // Check if backend returned specific issues
            displayFormError(document.getElementById('take-attendance-form'), document.getElementById('take-attendance-form'), `Error: ${error.message}\n${error.issues.join('\n')}`);
        }
        // General error already shown by apiRequest
    } finally {
        hideLoadingIndicator();
    }
}
async function deleteAttendanceRecord(recordId) {
    const record = attendanceRecords.find(r => r.id === recordId);
    if (!record) { showNotification("Attendance record not found.", "error"); return; }

    const course = courses.find(c => c.id === record.course_id);
    const courseName = course ? `${course.course_code} - ${course.course_name}` : 'Unknown Course';
    const dateDisplay = formatDate(record.attendance_date);

    if (!confirm(`Delete attendance record for "${courseName}" on ${dateDisplay}? This cannot be undone.`)) {
        return;
    }

    try {
        showLoadingIndicator('Deleting record...');
        await apiRequest(`/attendance/${recordId}`, 'DELETE');
        showNotification('Attendance record deleted.', 'success');
        await loadAllData(); // Full refresh
    } catch (error) {
        // API request shows notification
    } finally {
        hideLoadingIndicator();
    }
}

// --- CSV Import ---
function resetCsvImportUI() {
    selectedCsvFile = null;
    if(csvFileInput) csvFileInput.value = ''; // Clear file input
    if(fileInfoDiv) fileInfoDiv.classList.add('hidden');
    if(fileNameSpan) fileNameSpan.textContent = '';
    if(fileSizeSpan) fileSizeSpan.textContent = '';
    if(dropzone) dropzone.classList.remove('active');
    if(submitImportBtn) submitImportBtn.disabled = true;
}
function handleFileSelect(file) {
   console.log("handleFileSelect called with file:", file); // DIAGNOSTIC
   if (!file) { 
       console.log("No file provided to handleFileSelect, resetting UI."); // DIAGNOSTIC
       resetCsvImportUI(); 
       return; 
   }
   // Relaxed check, backend will do more validation
   if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv' && file.type !== 'application/vnd.ms-excel') { // Allow common CSV MIME types
        showNotification("Warning: File might not be a CSV. Please ensure it's a valid CSV file.", "warning", 7000);
   }
    selectedCsvFile = file;
    if (fileNameSpan) fileNameSpan.textContent = file.name;
    if (fileSizeSpan) fileSizeSpan.textContent = `(${(file.size / 1024).toFixed(1)} KB)`;
    if (fileInfoDiv) fileInfoDiv.classList.remove('hidden');
    if (submitImportBtn) submitImportBtn.disabled = false;
    if (dropzone) dropzone.classList.add('active'); // Visual cue
    console.log("handleFileSelect: UI updated for file", file.name); // DIAGNOSTIC
}
async function handleCsvImport(e) {
   e.preventDefault();
   if (!selectedCsvFile || !importStudentsForm) {
       showNotification('Please select a CSV file.', 'warning');
       return;
   }

   const formData = new FormData();
   formData.append('file', selectedCsvFile);

   showLoadingIndicator('Uploading and processing CSV file...');
   try {
       const result = await apiRequest('/students/import', 'POST', formData); // apiRequest now handles FormData

       showNotification(result.message || `Import finished. Added: ${result.inserted || 0}, Skipped: ${result.skipped || 0}.`, 'success', 8000);
       
       if (result.errors && result.errors.length > 0) {
            const errorSummary = result.errors.slice(0, 5).join('\n'); // Show first 5 errors
            showNotification(`Some errors occurred during import:\n${errorSummary}\n(Check console for more details if available)`, 'warning', 15000);
            console.warn("CSV Import detailed errors:", result.errors);
       }

       closeModal(importStudentsModal);
       resetForm(importStudentsForm);
       await loadAllData(); // Reload all data

   } catch (error) {
       console.error("CSV Import Error:", error);
       // apiRequest should have shown a general notification.
       // If error object has more details (e.g., from backend JSON response), show them.
       let detailedMessage = error.message || "CSV import failed.";
       if (error.details) detailedMessage += ` Details: ${error.details}`;
       else if (error.error) detailedMessage = error.error; // Backend might send { "error": "message" }

       showNotification(detailedMessage, 'error', 10000); // Show a more specific error if possible
   } finally {
       hideLoadingIndicator();
   }
}

// --- Generate Semester Report ---
async function generateSemesterReport(e) { // Now fetches from backend
    e.preventDefault();
    if (!reportResultsDiv || !reportNoResults || !reportTableHead || !reportTableBody || !reportTitle || !exportReportBtn) {
        console.error("generateSemesterReport: Report display elements missing.");
        showNotification("Error initializing report view.", "error");
        return;
    }

    reportResultsDiv.classList.add('hidden'); // Hide initially
    reportNoResults.classList.add('hidden');
    reportTableHead.innerHTML = '';
    reportTableBody.innerHTML = '';
    exportReportBtn.classList.add('hidden');
    currentReportData = []; // Reset export data

    const semesterSelect = document.getElementById('report-semester');
    const courseSelect = document.getElementById('report-course');
    const semester = semesterSelect?.value || '';
    const courseId = courseSelect?.value || ''; // This is course DB ID

    if (!courseId) {
         reportTitle.textContent = "Course Attendance Report"; // Reset title
         reportNoResults.textContent = "Please select a specific course to generate this report.";
         reportNoResults.classList.remove('hidden');
         reportResultsDiv.classList.remove('hidden'); // Show the container to display the message
         return; // Stop execution
    }

    const selectedCourse = courses.find(c => c.id == courseId); // Use == for robust comparison
    if (!selectedCourse) {
        showNotification("Selected course not found in local data.", "error");
        reportTitle.textContent = "Course Report - Error";
        reportNoResults.textContent = "Error: Selected course data not found.";
        reportNoResults.classList.remove('hidden');
        reportResultsDiv.classList.remove('hidden');
        return;
    }

    let reportName = `Course Report: ${selectedCourse.course_code} - ${selectedCourse.course_name}`;
    if (semester) reportName += ` (Semester ${semester} Filter Applied)`;
    reportTitle.textContent = reportName;
    reportResultsDiv.classList.remove('hidden'); // Show the results area

    showLoadingIndicator('Generating course report...');

    try {
       const queryParams = new URLSearchParams();
       queryParams.append('course_id', courseId);
       if (semester) queryParams.append('semester', semester); // Backend will use this if provided for filtering attendance records

       const apiResponse = await apiRequest(`/reports/semester?${queryParams.toString()}`);
       const reportRowsFromApi = apiResponse.report_data; // Expecting 'report_data' key from backend

       if (!reportRowsFromApi || reportRowsFromApi.length === 0) {
           reportNoResults.textContent = `No attendance data found for this course ${semester ? `in semester ${semester}` : ''}.`;
           reportNoResults.classList.remove('hidden');
           hideLoadingIndicator();
           return; // Nothing to report
       }
       
       const reportHeaders = ['Student ID', 'Name', 'Present', 'Absent', 'Recorded Sessions', 'Attendance %'];
       reportTableHead.innerHTML = `<tr>${reportHeaders.map(h => `<th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">${h}</th>`).join('')}</tr>`;

       reportTableBody.innerHTML = ''; // Clear any previous rows
       const csvExportRows = [];

       reportRowsFromApi.forEach(studentData => {
            const row = document.createElement('tr');
            row.className = "hover:bg-gray-50 dark:hover:bg-gray-600";
            // Backend should calculate attendance_percentage. Handle N/A display.
            const attendancePercentageDisplay = studentData.attendance_percentage !== 'N/A' && studentData.attendance_percentage !== 0 ? `${studentData.attendance_percentage}%` : (studentData.total_sessions > 0 ? '0%' : 'N/A');

            row.innerHTML = `
                 <td data-label="Student ID" class="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">${studentData.student_id}</td>
                 <td data-label="Name" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${studentData.full_name}</td>
                 <td data-label="Present" class="px-4 py-3 whitespace-nowrap text-sm text-green-600 dark:text-green-400 text-center">${studentData.present_count}</td>
                 <td data-label="Absent" class="px-4 py-3 whitespace-nowrap text-sm text-red-600 dark:text-red-400 text-center">${studentData.absent_count}</td>
                 <td data-label="Recorded Sessions" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300 text-center">${studentData.total_sessions}</td>
                 <td data-label="Attendance %" class="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-gray-100 text-center">${attendancePercentageDisplay}</td>
            `;
            reportTableBody.appendChild(row);
            csvExportRows.push([
               studentData.student_id, studentData.full_name, studentData.present_count,
               studentData.absent_count, studentData.total_sessions, attendancePercentageDisplay
            ]);
        });

        exportReportBtn.classList.remove('hidden');
        currentReportData = { headers: reportHeaders, rows: csvExportRows };

    } catch (error) {
        console.error("Error generating course report:", error);
        reportNoResults.textContent = `An error occurred while generating the report: ${error.message}`;
        reportNoResults.classList.remove('hidden');
        exportReportBtn.classList.add('hidden');
    } finally {
        hideLoadingIndicator();
    }
}


function generateStudentReport(e) { // Stays client-side for now as it's simpler with local data
   e.preventDefault();
   if (!reportResultsDiv || !reportNoResults || !reportTableHead || !reportTableBody || !reportTitle || !exportReportBtn) return;
   reportResultsDiv.classList.remove('hidden'); reportNoResults.classList.add('hidden');
   reportTableHead.innerHTML = ''; reportTableBody.innerHTML = ''; currentReportData = [];

   const studentIdSelect = document.getElementById('report-student');
   const courseIdSelect = document.getElementById('report-student-course');
   const studentDbId = parseInt(studentIdSelect?.value); // This is student's internal DB ID
   const courseIdFilter = courseIdSelect?.value; // This is course's internal DB ID

   const student = students.find(s => s.id === studentDbId);
   if (!student) { showNotification('Selected student not found.', 'error'); reportNoResults.textContent = 'Student not found.'; reportNoResults.classList.remove('hidden'); reportTitle.textContent = "Student Report - Error"; exportReportBtn.classList.add('hidden'); return; }

   let reportName = `Student Report - ${student.full_name} (${student.student_id})`; // Use user-facing ID here

   // Filter attendance records for this student
   let studentAttendance = attendanceRecords.filter(rec =>
        rec.present_students.includes(student.id) || rec.absent_students.includes(student.id)
   );

    if (courseIdFilter) {
        const courseIdInt = parseInt(courseIdFilter);
        studentAttendance = studentAttendance.filter(rec => rec.course_id === courseIdInt);
        const selCourse = courses.find(c => c.id === courseIdInt);
        if (selCourse) reportName += ` - ${selCourse.course_code}`;
    }
    reportTitle.textContent = reportName;

    // Sort chronologically
    studentAttendance.sort((a, b) => new Date(a.attendance_date) - new Date(b.attendance_date));


    if (studentAttendance.length === 0) {
        reportNoResults.textContent = `No attendance records found for this student ${courseIdFilter ? 'in the selected course' : ''}.`;
        reportNoResults.classList.remove('hidden');
        exportReportBtn.classList.add('hidden');
        return;
    }

    const reportHeaders = ['Date', 'Course Code', 'Course Name', 'Status'];
    reportTableHead.innerHTML = `<tr>${reportHeaders.map(h => `<th class="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">${h}</th>`).join('')}</tr>`;

    const reportRowsData = [];
    const courseMap = courses.reduce((map, c) => { map[c.id] = c; return map; }, {});

    studentAttendance.forEach(record => {
         const course = courseMap[record.course_id];
         const status = record.present_students.includes(student.id) ? 'Present' : 'Absent';
         const rowData = [
             formatDate(record.attendance_date),
             course?.course_code || 'Unknown',
             course?.course_name || 'Unknown Course',
             status
         ];
         reportRowsData.push(rowData);

         const statusClass = status === 'Present' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
         const row = document.createElement('tr');
         row.className = "hover:bg-gray-50 dark:hover:bg-gray-600";
         row.innerHTML = `
             <td data-label="Date" class="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">${rowData[0]}</td>
             <td data-label="Course Code" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${rowData[1]}</td>
             <td data-label="Course Name" class="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-300">${rowData[2]}</td>
             <td data-label="Status" class="px-4 py-3 whitespace-nowrap text-sm font-medium ${statusClass}">${rowData[3]}</td>
         `;
         reportTableBody.appendChild(row);
    });

    exportReportBtn.classList.remove('hidden');
    currentReportData = { headers: reportHeaders, rows: reportRowsData };
}

function exportReportToCsv() {
    if (!currentReportData || !currentReportData.headers || !currentReportData.rows || currentReportData.rows.length === 0) {
        showNotification('No report data available to export.', 'warning'); return;
    }
    const { headers, rows } = currentReportData;
    const escapeCsvValue = (value) => {
        if (value == null) return '';
        let stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('\n') || stringValue.includes('"')) {
            stringValue = `"${stringValue.replace(/"/g, '""')}"`; // Escape double quotes by doubling them
        }
        return stringValue;
    };
    const headerString = headers.map(escapeCsvValue).join(',');
    const rowStrings = rows.map(row => row.map(escapeCsvValue).join(','));
    const csvContent = "data:text/csv;charset=utf-8," + headerString + "\n" + rowStrings.join("\n");

    const link = document.createElement("a");
    const filenameBase = reportTitle?.textContent || 'EduTrack_Report'; // Use report title for filename
    const filename = filenameBase.replace(/[^a-z0-9 -]/gi, '_').replace(/[ _]+/g, '_') + '.csv'; // Sanitize filename
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", filename);
    document.body.appendChild(link); link.click(); document.body.removeChild(link);

    showNotification('Report exported successfully.', 'success');
}

function handleArchiveFilter(e) {
    e.preventDefault();
    if (!archiveFilterForm) return;
    const filter = {
        year: document.getElementById('archive-year')?.value || '',
        semester: document.getElementById('archive-semester')?.value || '',
        course: document.getElementById('archive-course')?.value || ''
    };
    renderArchiveTable(filter); // Re-render with filters
}


// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
   console.log("DOMContentLoaded: Initializing EduTrack App");

  // DOMCONTENTLOADED DIAGNOSTIC FOR ENROLL MODAL ELEMENTS
   console.log("DOMContentLoaded: enrollModal:", document.getElementById('enrollModal'));
   console.log("DOMContentLoaded: enrollForm:", document.getElementById('enroll-form'));
   console.log("DOMContentLoaded: enrollCourseIdInput:", document.getElementById('enroll-course-id'));
   console.log("DOMContentLoaded: enrollStudentListDiv:", document.getElementById('enroll-student-list'));
   console.log("DOMContentLoaded: enrollErrorDiv:", document.getElementById('enroll-error'));
   console.log("DOMContentLoaded: enrollModalCourseNameSpan:", document.getElementById('enroll-modal-course-name'));
  
    try {
        const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
        const storedDarkMode = localStorage.getItem(DARK_MODE_KEY);
        setDarkMode(storedDarkMode === 'true' || (storedDarkMode === null && prefersDark));
    } catch (e) { console.error("Error setting initial dark mode", e); }

   renderSidebarNav('desktop-sidebar-nav', navItems.filter(item => item.tab !== 'profile')); // Profile is in user menu
   renderSidebarNav('mobile-sidebar-nav', navItems); // Mobile can have all including profile

    checkLoginState(); // This will also load initial data if logged in

    console.log("DOMContentLoaded: Attaching event listeners");

    document.getElementById('goto-signup')?.addEventListener('click', showSignUpPage);
    document.getElementById('goto-signin')?.addEventListener('click', showSignInPage);
    signupPage?.querySelector('#goto-signin')?.addEventListener('click', showSignInPage); // Button on signup page to go to signin


   if (signinForm) signinForm.addEventListener('submit', handleSignIn); else console.warn("#signin-form not found");
   if (signupForm) signupForm.addEventListener('submit', handleSignUp); else console.warn("#signup-form not found");

   if (logoutBtn) logoutBtn.addEventListener('click', handleLogout); else console.warn("#logout-btn (desktop) not found");
   if (profileLogoutBtn) profileLogoutBtn.addEventListener('click', handleLogout); else console.warn("#profile-logout-btn not found");
   if (mobileLogoutBtn) mobileLogoutBtn.addEventListener('click', handleLogout); else console.warn("#mobile-logout-btn not found");


    if (profileMenuBtn && userMenuDropdown && userMenuButton) {
        profileMenuBtn.addEventListener('click', () => {
            switchTab('profile');
            userMenuDropdown.classList.add('hidden'); // Hide dropdown
            userMenuButton.setAttribute('aria-expanded', 'false');
            setTimeout(() => userMenuButton.blur(), 0); // Remove focus from button
        });
    } else { console.warn("Desktop profile menu button/dropdown not found"); }

   if (mobileProfileBtn) { // Specific mobile profile button
       mobileProfileBtn.addEventListener('click', () => {
           switchTab('profile'); // This should also work to show profile content
           closeMobileMenu(); // Close sidebar after navigation
       });
   } else { console.warn("#mobile-profile-btn not found"); }


    if (userMenuButton && userMenuDropdown) {
         userMenuButton.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent body click from closing it immediately
            const isExpanded = userMenuButton.getAttribute('aria-expanded') === 'true';
            userMenuDropdown.classList.toggle('hidden', isExpanded); // Toggle based on current state
            userMenuButton.setAttribute('aria-expanded', String(!isExpanded));
         });

        // Close dropdown if clicked outside
       document.body.addEventListener('click', (e) => {
           if (userMenuButton && userMenuDropdown && !userMenuDropdown.classList.contains('hidden')) {
               if (!userMenuButton.contains(e.target) && !userMenuDropdown.contains(e.target)) {
                   userMenuDropdown.classList.add('hidden');
                   userMenuButton.setAttribute('aria-expanded', 'false');
               }
           }
       });
    } else { console.warn("User menu button or dropdown not found"); }

   // Tab switching delegation
   document.body.addEventListener('click', (e) => {
       const tabButton = e.target.closest('.tab-button');
       if (tabButton?.dataset.tab) { // Check dataset directly
           switchTab(tabButton.dataset.tab);
       }
   });

   if(mobileMenuToggle) mobileMenuToggle.addEventListener('click', openMobileMenu); else console.warn("#mobile-menu-toggle not found");
   if(closeMobileMenuBtn) closeMobileMenuBtn.addEventListener('click', closeMobileMenu); else console.warn("#close-mobile-menu not found");
   if(mobileSidebarOverlay) mobileSidebarOverlay.addEventListener('click', closeMobileMenu); else console.warn("#mobile-sidebar-overlay not found");

   if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            setDarkMode(!document.documentElement.classList.contains('dark'));
        });
    } else console.warn("#dark-mode-toggle not found");

   document.querySelector('.view-all-attendance')?.addEventListener('click', () => switchTab('attendance'));

   // Dashboard Quick Action Buttons (delegate to main section buttons)
   document.getElementById('dashboard-add-course-btn')?.addEventListener('click', () => document.getElementById('courses-add-course-btn')?.click());
   document.getElementById('dashboard-add-student-btn')?.addEventListener('click', () => document.getElementById('students-add-student-btn')?.click());
   document.getElementById('dashboard-take-attendance-btn')?.addEventListener('click', () => document.getElementById('attendance-take-attendance-btn')?.click());


   // Main Add Buttons in their respective sections
   document.getElementById('courses-add-course-btn')?.addEventListener('click', () => {
        if (!addCourseModal || !addCourseForm || !courseModalTitle || !courseEditIdInput) return;
        resetForm(addCourseForm); courseModalTitle.textContent = 'Add New Course'; courseEditIdInput.value = '';
        populateSemesterDropdown(document.getElementById('course-semester'), false, '', true); openModal(addCourseModal);
    });
    document.getElementById('students-add-student-btn')?.addEventListener('click', () => {
        if (!addStudentModal || !addStudentForm || !studentModalTitle || !studentEditIdInput) return;
        resetForm(addStudentForm); studentModalTitle.textContent = 'Add New Student'; studentEditIdInput.value = ''; openModal(addStudentModal);
    });
    document.getElementById('students-import-students-btn')?.addEventListener('click', () => {
        if (!importStudentsModal || !importStudentsForm) return; resetCsvImportUI(); openModal(importStudentsModal);
    });
    document.getElementById('attendance-take-attendance-btn')?.addEventListener('click', () => {
        if (!takeAttendanceModal || !takeAttendanceForm || !attendanceCourseSelect) {
        console.error("Take Attendance button clicked, but essential modal elements are missing.");
        return;
      }
        resetForm(takeAttendanceForm); // This will also set date to today and clear student list
        populateCourseDropdown(attendanceCourseSelect, false, '', true);
        openModal(takeAttendanceModal);
    });

    // Modal close delegation (for buttons with data-close-modal attribute)
    document.addEventListener('click', (e) => {
        const closeButton = e.target.closest('[data-close-modal]');
        if (closeButton) {
            const modalId = closeButton.getAttribute('data-close-modal');
            const modalToClose = document.getElementById(modalId);
            if (modalToClose) {
                closeModal(modalToClose);
            } else {
                console.warn(`Modal referenced by data-close-modal="${modalId}" not found.`);
            }
        }
    });

   if (addCourseForm) addCourseForm.addEventListener('submit', handleCourseFormSubmit);
   if (addStudentForm) addStudentForm.addEventListener('submit', handleStudentFormSubmit);
   if (importStudentsForm) importStudentsForm.addEventListener('submit', handleCsvImport);
   if (takeAttendanceForm) takeAttendanceForm.addEventListener('submit', handleTakeAttendanceFormSubmit);
   if (enrollForm) enrollForm.addEventListener('submit', handleEnrollFormSubmit); // Enroll form submit

    if (attendanceCourseSelect) {
        attendanceCourseSelect.addEventListener('change', (e) => {
            const courseId = parseInt(e.target.value);
            if (courseId) { renderAttendanceStudentsList(courseId); } // Use Async version now
            else { // Clear list if no course selected ("Select..." is chosen)
                 if(attendanceStudentsList) attendanceStudentsList.innerHTML = '<tr><td colspan="3" data-label="Status" class="text-center py-4 text-gray-500 dark:text-gray-400">Select a course first.</td></tr>';
                 if(studentCountSpan) studentCountSpan.textContent = '0';
                 if(selectAllBtn) selectAllBtn.disabled = true; if(deselectAllBtn) deselectAllBtn.disabled = true; if(saveAttendanceBtn) saveAttendanceBtn.disabled = true;
            }
        });
    }
    if (selectAllBtn) selectAllBtn.addEventListener('click', () => attendanceStudentsList?.querySelectorAll('.student-checkbox:not(:disabled)').forEach(cb => cb.checked = true));
    if (deselectAllBtn) deselectAllBtn.addEventListener('click', () => attendanceStudentsList?.querySelectorAll('.student-checkbox:not(:disabled)').forEach(cb => cb.checked = false));

    if (dropzone) {
        // Prevent default drag behaviors
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evName => {
            dropzone.addEventListener(evName, e => {
                e.preventDefault();
                e.stopPropagation();
            });
        });

        // Highlight drop zone when item is dragged over it
        ['dragenter', 'dragover'].forEach(evName => {
            dropzone.addEventListener(evName, () => dropzone.classList.add('active'));
        });
        ['dragleave', 'drop'].forEach(evName => {
            dropzone.addEventListener(evName, () => dropzone.classList.remove('active'));
        });

        // Handle dropped files
        dropzone.addEventListener('drop', (e) => {
            console.log("Dropzone: File dropped"); // DIAGNOSTIC
            handleFileSelect(e.dataTransfer?.files[0]);
        });
        
        // Handle click on dropzone to trigger file input
        dropzone.addEventListener('click', () => {
            console.log("Dropzone: Clicked!"); // DIAGNOSTIC
            if (csvFileInput) {
                console.log("Dropzone: csvFileInput found, attempting .click()"); // DIAGNOSTIC
                csvFileInput.click(); 
            } else {
                console.warn("Dropzone: #csv-file input not found when dropzone was clicked.");
            }
        });
    } else {
        console.warn("#dropzone not found in the DOM.");
    }

    if (csvFileInput) {
        csvFileInput.addEventListener('change', (e) => {
            console.log("csvFileInput: Change event triggered"); // DIAGNOSTIC
            handleFileSelect(e.target?.files[0]);
        });
    } else {
        console.warn("#csv-file input not found in the DOM.");
    }

    if (removeFileBtn) {
        removeFileBtn.addEventListener('click', resetCsvImportUI);
    } else {
        console.warn("#remove-file button not found in the DOM.");
    }


    if (semesterReportForm) semesterReportForm.addEventListener('submit', generateSemesterReport); else console.warn("#semester-report-form not found");
    if (studentReportForm) studentReportForm.addEventListener('submit', generateStudentReport); else console.warn("#student-report-form not found");
    if (exportReportBtn) exportReportBtn.addEventListener('click', exportReportToCsv); else console.warn("#export-report button not found");

    if (archiveFilterForm) archiveFilterForm.addEventListener('submit', handleArchiveFilter); else console.warn("#archive-filter-form not found");
    if (resetArchiveFilterBtn) {
        resetArchiveFilterBtn.addEventListener('click', () => {
            if (archiveFilterForm) archiveFilterForm.reset();
            renderArchiveTable(); // Re-render with no filters
        });
    } else console.warn("#reset-archive-filter button not found");

    if (enrollSelectAllBtn) {
       enrollSelectAllBtn.addEventListener('click', () => {
           enrollStudentListDiv.querySelectorAll('.student-enroll-checkbox:not(:disabled)').forEach(cb => cb.checked = true);
       });
   } else {
       console.warn("#enroll-select-all-btn not found");
   }

   if (enrollDeselectAllBtn) {
       enrollDeselectAllBtn.addEventListener('click', () => {
           enrollStudentListDiv.querySelectorAll('.student-enroll-checkbox:not(:disabled)').forEach(cb => cb.checked = false);
       });
   } else {
       console.warn("#enroll-deselect-all-btn not found");
   }

    // Attach delegated event listeners for table action buttons
    attachTableButtonListeners('#courses-table-body', '.view-course', viewCourseDetails);
    attachTableButtonListeners('#courses-table-body', '.edit-course', editCourse);
    attachTableButtonListeners('#courses-table-body', '.delete-course', deleteCourse);
    attachTableButtonListeners('#courses-table-body', '.enroll-students', openEnrollModal); // Enroll button

    attachTableButtonListeners('#students-table-body', '.view-student', viewStudentDetails);
    attachTableButtonListeners('#students-table-body', '.edit-student', editStudent);
    attachTableButtonListeners('#students-table-body', '.delete-student', deleteStudent);

    attachTableButtonListeners('#attendance-table-body', '.view-attendance', viewAttendanceDetails);
    attachTableButtonListeners('#attendance-table-body', '.delete-attendance', deleteAttendanceRecord);

    attachTableButtonListeners('#archive-table-body', '.view-archive', viewAttendanceDetails); // Archives also view attendance details

    // Global Escape key listener for modals and dropdowns
    document.addEventListener('keydown', (e) => {
        if (e.key === "Escape") {
            const activeModal = document.querySelector('.modal:not(.hidden)'); // Check for visible modals
            if (activeModal) {
                 closeModal(activeModal);
            } else if (mobileSidebar && !mobileSidebar.classList.contains('-translate-x-full')) { // Mobile sidebar check
                closeMobileMenu();
            } else if (userMenuDropdown && !userMenuDropdown.classList.contains('hidden')) { // User dropdown check
                userMenuDropdown.classList.add('hidden');
                userMenuButton?.setAttribute('aria-expanded', 'false');
            }
        }
    });

    console.log("DOMContentLoaded: Initialization finished.");
}); // End DOMContentLoaded