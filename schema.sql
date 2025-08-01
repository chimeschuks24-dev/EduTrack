PRAGMA foreign_keys = ON; -- Enforce foreign key constraints

-- Drop tables in reverse order of dependency to avoid foreign key errors
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS enrollments;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS users;

-- Users table remains the same, provides the central user identity
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,          -- Email must be globally unique for login
    password_hash TEXT NOT NULL,
    department TEXT,
    school_level TEXT,                   -- Renamed from schoolLevel in JS to be consistent SQL style
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Courses table now linked to a user
CREATE TABLE courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,            -- Added: Foreign key linking to the user who owns this course
    course_name TEXT NOT NULL,
    course_code TEXT NOT NULL,
    semester TEXT,
    schedule TEXT,
    -- Constraint: Course code must be unique *per user*
    UNIQUE (user_id, course_code),
    -- Ensure the referenced user exists and delete courses if the user is deleted
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Students table now linked to a user
CREATE TABLE students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,            -- Added: Foreign key linking to the user who owns this student record
    student_id TEXT NOT NULL,            -- User-facing ID (e.g., matric number)
    full_name TEXT NOT NULL,
    email TEXT,                          -- Email is optional
    phone_number TEXT,
    -- Constraint: Student ID must be unique *per user*
    UNIQUE (user_id, student_id),
    -- Constraint: Student Email must be unique *per user* (if not NULL)
    UNIQUE (user_id, email),
    -- Ensure the referenced user exists and delete student records if the user is deleted
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Enrollments link students and courses.
-- Assumption: The API layer will ensure that only students and courses belonging
-- to the SAME user can be linked via enrollment. No explicit user_id needed here
-- if that API logic is strictly enforced.
CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER,         -- Refers to students.id (which is user-specific)
    course_id INTEGER NOT NULL,          -- Refers to courses.id (which is user-specific)
    enrollment_date DATE DEFAULT CURRENT_TIMESTAMP, -- Optional: Track when enrolled
    FOREIGN KEY (student_id) REFERENCES students (id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
    -- Prevent duplicate enrollments for the same student in the same course
    UNIQUE (student_id, course_id)
);

-- Attendance table now linked to a user (the one who recorded it)
CREATE TABLE attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,            -- Added: Foreign key linking to the user who recorded attendance
    course_id INTEGER NOT NULL,          -- Refers to courses.id (which is user-specific)
    attendance_date TEXT NOT NULL,       -- Storing as TEXT (YYYY-MM-DD recommended)
    present_students TEXT,               -- Comma-separated list of student DB IDs (students.id)
    absent_students TEXT,                -- Comma-separated list of student DB IDs (students.id)
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
    -- Constraint: Prevent duplicate attendance records for the same user, course, and date
    UNIQUE (user_id, course_id, attendance_date)
);

-- --- Indexes for Performance ---

-- Users indexes (email is already unique, primary key is indexed)
-- No additional common lookup indexes strictly needed based on current API

-- Courses indexes
CREATE INDEX idx_courses_user_id ON courses (user_id); -- Faster lookup of courses by user

-- Students indexes
CREATE INDEX idx_students_user_id ON students (user_id); -- Faster lookup of students by user
-- Optional: Index on user_id and email if lookups by user+email are common (UNIQUE constraint helps)
-- CREATE INDEX idx_students_user_email ON students (user_id, email);
-- Optional: Index on user_id and student_id (UNIQUE constraint helps)
-- CREATE INDEX idx_students_user_student_id ON students (user_id, student_id);

-- Enrollments indexes
CREATE INDEX idx_enrollments_student_course ON enrollments (student_id, course_id); -- Already exists via UNIQUE
CREATE INDEX idx_enrollments_course_id ON enrollments (course_id); -- Useful for finding all students in a course

-- Attendance indexes
-- Index for efficient lookup by user, course, and date (UNIQUE constraint helps)
CREATE INDEX idx_attendance_user_course_date ON attendance (user_id, course_id, attendance_date);
-- Optional: Index for finding all records for a user
-- CREATE INDEX idx_attendance_user_id ON attendance (user_id);